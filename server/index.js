import { faqItems } from "../shared/faq-content.js";
import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { z, ZodError } from "zod";
import { db, DEMO_MODE, dataDir, audit } from "./db.js";
import { hash, base32Encode, verifyTotp } from "./security.js";
import { categories } from "./content.js";
import { encryptSecret, decryptSecret } from "./encryption.js";
import { renderHtml, siteOrigin, sitemap } from "./seo.js";
import { clearRetiredCookies } from "./migrations/002-core-membership.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy:
      process.env.NODE_ENV === "production"
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              fontSrc: ["'self'"],
              imgSrc: ["'self'", "data:", "blob:"],
              connectSrc: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              frameAncestors: ["https:"],
              upgradeInsecureRequests: null,
            },
          }
        : false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: false,
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(clearRetiredCookies);
app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    limit: 240,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "A little pause. Please try again in a minute." },
  }),
);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.get("X-Vault-Request") !== "1"
  )
    return res.status(403).json({
      error: "Request verification failed. Refresh the page and try again.",
    });
  const origin = req.get("origin");
  if (origin && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    try {
      if (
        new URL(origin).host !== req.get("host") &&
        (!process.env.PUBLIC_URL ||
          new URL(origin).origin !== new URL(process.env.PUBLIC_URL).origin)
      )
        return res
          .status(403)
          .json({ error: "This request origin is not allowed." });
    } catch {
      return res.status(403).json({ error: "Invalid origin." });
    }
  }
  const token = req.cookies.vault_session;
  if (token && /^[a-f0-9]{64}$/.test(token))
    req.user = db
      .prepare(
        "SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?",
      )
      .get(hash(token), Date.now());
  if (!DEMO_MODE && req.user?.email.endsWith("@demo.nfynyty.local"))
    req.user = undefined;
  if (req.user) {
    req.user.totp_secret = decryptSecret(req.user.totp_secret);
    req.user.pending_totp = decryptSecret(req.user.pending_totp);
  }
  next();
});
const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 35,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many attempts. Please wait 15 minutes before trying again.",
  },
});
const formLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many submissions. Please try again later." },
});
function requireAuth(req, res, next) {
  if (!req.user)
    return res
      .status(401)
      .json({ error: "Sign in to keep this in your vault." });
  next();
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ error: "Administrator access required." });
  next();
}
function cookieOptions(req, maxAge) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure,
    maxAge,
    path: "/",
  };
}
function session(req, res, user) {
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires_at<?").run(Date.now());
  db.prepare(
    "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)",
  ).run(hash(token), user.id, Date.now() + 7 * 86400000);
  res.cookie("vault_session", token, cookieOptions(req, 7 * 86400000));
}
function safeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    created_at: u.created_at,
    twoFactorEnabled: !!u.totp_secret,
    isDemo: u.email.endsWith("@demo.nfynyty.local"),
  };
}
function savedFor(id) {
  const saved = { article: [], quote: [] };
  if (id)
    db.prepare("SELECT item_type,item_id FROM saved_items WHERE user_id=?")
      .all(id)
      .forEach((s) => saved[s.item_type].push(s.item_id));
  return saved;
}
const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254)
  .transform((v) => v.toLowerCase());
const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters for your password.")
  .max(128);
function productDto(p) {
  if (!p) return null;
  const { filename, ...rest } = p;
  return { ...rest, features: JSON.parse(p.features) };
}
const summaryColumns =
  "id,slug,title,excerpt,category,duration,image,featured,status,published_at";
function fail(res, message, status = 400) {
  return res.status(status).json({ error: message });
}

app.get("/api/health", (req, res) =>
  res.json({
    ok: true,
    database: !!db.prepare("SELECT 1 as ok").get().ok,
    mode: DEMO_MODE ? "demo" : "production",
  }),
);
app.get("/api/auth/me", (req, res) =>
  res.json({
    user: safeUser(req.user),
    saved: savedFor(req.user?.id),
    demoMode: DEMO_MODE,
  }),
);
app.post("/api/auth/register", authLimiter, async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2, "Please enter your name.").max(70),
      email: emailSchema,
      password: passwordSchema,
    })
    .parse(req.body);
  if (db.prepare("SELECT id FROM users WHERE email=?").get(body.email))
    return fail(
      res,
      "There’s already an account with this email. Try signing in.",
      409,
    );
  const password = await bcrypt.hash(body.password, 12);
  const info = db
    .prepare("INSERT INTO users(name,email,password_hash) VALUES (?,?,?)")
    .run(body.name, body.email, password);
  const user = db
    .prepare("SELECT * FROM users WHERE id=?")
    .get(info.lastInsertRowid);
  session(req, res, user);
  audit(user.id, "account.created");
  res.status(201).json({ user: safeUser(user), saved: savedFor(user.id) });
});
app.post("/api/auth/login", authLimiter, async (req, res) => {
  const body = z
    .object({
      email: emailSchema,
      password: z.string().min(1).max(128),
      code: z.string().optional(),
    })
    .parse(req.body);
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(body.email);
  const fallback =
    "$2b$12$gJY5wbXRHWXVQPsOvFK8POrAlQczAJs5X0TlQqbZlCeq8WIgOLJVq";
  const matches = await bcrypt.compare(
    body.password,
    user?.password_hash || fallback,
  );
  if (
    !user ||
    !matches ||
    (!DEMO_MODE && user.email.endsWith("@demo.nfynyty.local"))
  )
    return fail(
      res,
      "That email and password don’t match. Please try again.",
      401,
    );
  if (user.totp_secret && !body.code)
    return res.status(200).json({ requiresTwoFactor: true });
  if (
    user.totp_secret &&
    !verifyTotp(decryptSecret(user.totp_secret), body.code)
  )
    return fail(
      res,
      "That authenticator code isn’t valid. Try the current six-digit code.",
      401,
    );
  session(req, res, user);
  audit(user.id, "account.signed_in");
  res.json({ user: safeUser(user), saved: savedFor(user.id) });
});
app.post("/api/auth/demo", authLimiter, (req, res) => {
  if (!DEMO_MODE) return fail(res, "Demo accounts are disabled.", 404);
  const { role } = z
    .object({ role: z.enum(["member", "admin"]) })
    .parse(req.body);
  const user = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get(`${role}@demo.nfynyty.local`);
  session(req, res, user);
  res.json({ user: safeUser(user), saved: savedFor(user.id) });
});
app.post("/api/auth/logout", (req, res) => {
  if (req.cookies.vault_session)
    db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
      hash(req.cookies.vault_session),
    );
  res.clearCookie("vault_session", { path: "/" });
  res.json({ ok: true });
});
app.patch("/api/account", requireAuth, (req, res) => {
  const { name } = z
    .object({ name: z.string().trim().min(2).max(70) })
    .parse(req.body);
  db.prepare("UPDATE users SET name=? WHERE id=?").run(name, req.user.id);
  audit(req.user.id, "account.profile_updated");
  res.json({ user: safeUser({ ...req.user, name }) });
});
app.post(
  "/api/account/password",
  requireAuth,
  authLimiter,
  async (req, res) => {
    if (req.user.email.endsWith("@demo.nfynyty.local"))
      return fail(
        res,
        "Create your own account to manage a password. Shared demo accounts cannot be changed.",
      );
    const body = z
      .object({
        currentPassword: z.string().max(128),
        password: passwordSchema,
      })
      .parse(req.body);
    if (!(await bcrypt.compare(body.currentPassword, req.user.password_hash)))
      return fail(res, "Your current password isn’t correct.", 401);
    db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(
      await bcrypt.hash(body.password, 12),
      req.user.id,
    );
    db.prepare("DELETE FROM sessions WHERE user_id=?").run(req.user.id);
    session(req, res, req.user);
    audit(req.user.id, "account.password_changed");
    res.json({ ok: true });
  },
);
app.post(
  "/api/account/2fa/setup",
  requireAuth,
  authLimiter,
  async (req, res) => {
    if (req.user.email.endsWith("@demo.nfynyty.local"))
      return fail(
        res,
        "Create a personal account to enable two-factor authentication.",
      );
    if (req.user.totp_secret)
      return fail(res, "Two-factor authentication is already enabled.");
    const { password } = z
      .object({ password: z.string().min(1).max(128) })
      .parse(req.body);
    if (!(await bcrypt.compare(password, req.user.password_hash)))
      return fail(res, "Your password isn’t correct.", 401);
    const secret = base32Encode(crypto.randomBytes(20));
    db.prepare("UPDATE users SET pending_totp=? WHERE id=?").run(
      encryptSecret(secret),
      req.user.id,
    );
    res.json({
      secret,
      uri: `otpauth://totp/NFYNYTY%20VAULT:${encodeURIComponent(req.user.email)}?secret=${secret}&issuer=NFYNYTY%20VAULT`,
    });
  },
);
app.post("/api/account/2fa/confirm", requireAuth, authLimiter, (req, res) => {
  const { code } = z.object({ code: z.string().length(6) }).parse(req.body);
  if (!req.user.pending_totp || !verifyTotp(req.user.pending_totp, code))
    return fail(res, "Enter the current code from your authenticator.");
  db.prepare(
    "UPDATE users SET totp_secret=pending_totp,pending_totp=NULL WHERE id=?",
  ).run(req.user.id);
  audit(req.user.id, "account.2fa_enabled");
  res.json({ ok: true });
});
app.post(
  "/api/account/2fa/disable",
  requireAuth,
  authLimiter,
  async (req, res) => {
    const body = z
      .object({ password: z.string().max(128), code: z.string().length(6) })
      .parse(req.body);
    if (
      !(await bcrypt.compare(body.password, req.user.password_hash)) ||
      !req.user.totp_secret ||
      !verifyTotp(req.user.totp_secret, body.code)
    )
      return fail(res, "Check your password and authenticator code.", 401);
    db.prepare(
      "UPDATE users SET totp_secret=NULL,pending_totp=NULL WHERE id=?",
    ).run(req.user.id);
    audit(req.user.id, "account.2fa_disabled");
    res.json({ ok: true });
  },
);

app.get("/api/home", (req, res) =>
  res.json({
    featuredProduct: productDto(
      db
        .prepare(
          "SELECT * FROM products WHERE active=1 ORDER BY CASE WHEN tier='Standard' THEN 0 ELSE 1 END,id LIMIT 1",
        )
        .get(),
    ),
    articles: db
      .prepare(
        `SELECT ${summaryColumns} FROM articles WHERE status='published' ORDER BY featured DESC,published_at DESC LIMIT 3`,
      )
      .all(),
    quote: db
      .prepare("SELECT * FROM quotes WHERE author='Marcus Aurelius' LIMIT 1")
      .get(),
    products: db
      .prepare("SELECT * FROM products WHERE active=1")
      .all()
      .map(productDto),
    articleCount: db
      .prepare(
        "SELECT count(*) as count FROM articles WHERE status='published'",
      )
      .get().count,
    categories,
  }),
);
app.get("/api/articles", (req, res) => {
  const category = String(req.query.category || "");
  const q = String(req.query.q || "").slice(0, 100);
  const sort = req.query.sort === "oldest" ? "ASC" : "DESC";
  const result = db
    .prepare(
      `SELECT ${summaryColumns} FROM articles WHERE status='published' AND (?='' OR category=?) AND (?='' OR title LIKE ? OR excerpt LIKE ? OR content LIKE ?) ORDER BY published_at ${sort}`,
    )
    .all(category, category, q, `%${q}%`, `%${q}%`, `%${q}%`);
  res.json({ articles: result, categories, total: result.length });
});
app.get("/api/articles/:slug", (req, res) => {
  const article = db
    .prepare("SELECT * FROM articles WHERE slug=? AND status='published'")
    .get(req.params.slug);
  if (!article) return fail(res, "This article isn’t in the vault yet.", 404);
  const related = db
    .prepare(
      `SELECT ${summaryColumns} FROM articles WHERE status='published' AND id<>? ORDER BY (category=?) DESC,published_at DESC LIMIT 3`,
    )
    .all(article.id, article.category);
  res.json({
    article,
    related,
    completed: req.user
      ? !!db
          .prepare(
            "SELECT 1 FROM reading_history WHERE user_id=? AND article_id=?",
          )
          .get(req.user.id, article.id)
      : false,
  });
});
app.post("/api/articles/:id/complete", requireAuth, (req, res) => {
  if (
    !db
      .prepare("SELECT id FROM articles WHERE id=? AND status='published'")
      .get(req.params.id)
  )
    return fail(res, "Article not found.", 404);
  db.prepare(
    "INSERT OR IGNORE INTO reading_history(user_id,article_id) VALUES (?,?)",
  ).run(req.user.id, req.params.id);
  res.json({ ok: true });
});
app.get("/api/quotes", (req, res) => {
  const category = String(req.query.category || "");
  const q = String(req.query.q || "").slice(0, 100);
  res.json({
    quotes: db
      .prepare(
        "SELECT * FROM quotes WHERE (?='' OR category=?) AND (?='' OR text LIKE ? OR author LIKE ?) ORDER BY id",
      )
      .all(category, category, q, `%${q}%`, `%${q}%`),
    categories,
  });
});
app.get("/api/search", (req, res) => {
  const q = String(req.query.q || "")
    .trim()
    .slice(0, 100);
  if (q.length < 2)
    return res.json({ articles: [], quotes: [], products: [], faqs: [] });
  const term = `%${q}%`;
  res.json({
    faqs: faqItems
      .filter((item) =>
        `${item.question} ${item.answer} ${item.category}`
          .toLowerCase()
          .includes(q.toLowerCase()),
      )
      .sort(
        (a, b) =>
          Number(b.question.toLowerCase().includes(q.toLowerCase())) -
          Number(a.question.toLowerCase().includes(q.toLowerCase())),
      )
      .slice(0, 6)
      .map(({ id, number, category, question }) => ({
        id,
        number,
        category,
        question,
      })),
    articles: db
      .prepare(
        `SELECT ${summaryColumns} FROM articles WHERE status='published' AND (title LIKE ? OR excerpt LIKE ? OR category LIKE ?) LIMIT 6`,
      )
      .all(term, term, term),
    quotes: db
      .prepare(
        "SELECT * FROM quotes WHERE text LIKE ? OR author LIKE ? LIMIT 4",
      )
      .all(term, term),
    products: db
      .prepare(
        "SELECT * FROM products WHERE active=1 AND (name LIKE ? OR description LIKE ?) LIMIT 2",
      )
      .all(term, term)
      .map(productDto),
  });
});
app.post("/api/saved", requireAuth, (req, res) => {
  const { type, id } = z
    .object({
      type: z.enum(["article", "quote"]),
      id: z.number().int().positive(),
    })
    .parse(req.body);
  const exists =
    type === "article"
      ? db
          .prepare("SELECT id FROM articles WHERE id=? AND status='published'")
          .get(id)
      : db.prepare("SELECT id FROM quotes WHERE id=?").get(id);
  if (!exists) return fail(res, "This resource could not be found.", 404);
  const old = db
    .prepare(
      "SELECT 1 FROM saved_items WHERE user_id=? AND item_type=? AND item_id=?",
    )
    .get(req.user.id, type, id);
  if (old)
    db.prepare(
      "DELETE FROM saved_items WHERE user_id=? AND item_type=? AND item_id=?",
    ).run(req.user.id, type, id);
  else
    db.prepare(
      "INSERT INTO saved_items(user_id,item_type,item_id) VALUES (?,?,?)",
    ).run(req.user.id, type, id);
  res.json({ saved: savedFor(req.user.id), isSaved: !old });
});
app.get("/api/vault", requireAuth, (req, res) => {
  res.json({
    articles: db
      .prepare(
        "SELECT a.* FROM articles a JOIN saved_items s ON s.item_id=a.id AND s.item_type='article' WHERE s.user_id=? AND a.status='published' ORDER BY s.created_at DESC",
      )
      .all(req.user.id),
    quotes: db
      .prepare(
        "SELECT q.* FROM quotes q JOIN saved_items s ON s.item_id=q.id AND s.item_type='quote' WHERE s.user_id=? ORDER BY s.created_at DESC",
      )
      .all(req.user.id),
    completed: db
      .prepare(
        "SELECT a.id,a.title,a.slug,r.completed_at FROM reading_history r JOIN articles a ON a.id=r.article_id WHERE r.user_id=? AND a.status='published' ORDER BY r.completed_at DESC",
      )
      .all(req.user.id),
    orders: db
      .prepare(
        "SELECT o.*,p.name,p.tier,p.slug FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.created_at DESC",
      )
      .all(req.user.id),
  });
});
app.get("/api/products", (req, res) =>
  res.json({
    products: db
      .prepare("SELECT * FROM products WHERE active=1")
      .all()
      .map(productDto),
  }),
);
app.get("/api/products/:slug", (req, res) => {
  const aliases = {
    "daily-discipline-planner": "the-hard-thing-first",
    "daily-discipline-planner-premium": "the-hard-thing-first-premium",
  };
  const slug = aliases[req.params.slug] || req.params.slug;
  const product = productDto(
    db.prepare("SELECT * FROM products WHERE slug=? AND active=1").get(slug),
  );
  if (!product) return fail(res, "Tool not found.", 404);
  res.json({ product, demoMode: DEMO_MODE });
});
const cartIdsSchema = z
  .array(z.number().int().positive())
  .min(1)
  .max(10)
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Each digital product can be added once.",
  );
app.post("/api/cart/quote", (req, res) => {
  const { productIds } = z
    .object({ productIds: cartIdsSchema })
    .parse(req.body);
  const products = productIds
    .map((id) =>
      db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(id),
    )
    .filter(Boolean)
    .map(productDto);
  res.json({
    products,
    unavailableIds: productIds.filter(
      (id) => !products.some((p) => p.id === id),
    ),
    totals: {
      USD: products.reduce((sum, p) => sum + p.price_usd, 0),
      PKR: products.reduce((sum, p) => sum + p.price_pkr, 0),
    },
    demoMode: DEMO_MODE,
  });
});
const checkoutMethodSchema = z.enum([
  "card",
  "payoneer",
  "jazzcash",
  "easypaisa",
  "bank",
  "crypto",
]);
const chosenPriceSchema = z.number().int().min(15).max(55).optional();
function resolveCheckoutTotal(product, currency, chosenPriceUsd) {
  if (typeof chosenPriceUsd === "number") {
    const netUsd = Math.max(10, chosenPriceUsd - 5);
    return currency === "USD" ? netUsd * 100 : netUsd * 280 * 100;
  }
  return currency === "USD" ? product.price_usd : product.price_pkr;
}
app.post("/api/cart/checkout", requireAuth, formLimiter, (req, res) => {
  const body = z
    .object({
      productIds: cartIdsSchema,
      method: checkoutMethodSchema,
      currency: z.enum(["USD", "PKR"]),
      chosenPriceUsd: chosenPriceSchema,
      idempotencyKey: z.string().uuid(),
    })
    .parse(req.body);
  if (!DEMO_MODE)
    return fail(
      res,
      "Payments are not connected yet. Please check back when the store launches.",
      503,
    );
  if (
    ["jazzcash", "easypaisa"].includes(body.method) &&
    body.currency !== "PKR"
  )
    return fail(res, "Select PKR for JazzCash or Easypaisa.");
  const result = db.transaction(() => {
    const prefix = "cart:" + body.idempotencyKey + ":";
    const existing = db
      .prepare(
        "SELECT * FROM orders WHERE idempotency_key LIKE ? ORDER BY rowid",
      )
      .all(prefix + "%");
    const products = body.productIds.map((id) =>
      db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(id),
    );
    if (existing.length) {
      if (existing.some((o) => o.user_id !== req.user.id))
        return { error: "Invalid checkout reference.", status: 409 };
      const sameItems =
        existing
          .map((order) => order.product_id)
          .sort((a, b) => a - b)
          .join(",") === [...body.productIds].sort((a, b) => a - b).join(",");
      const expectedByProduct = new Map(
        products
          .filter(Boolean)
          .map((p, index) => [
            p.id,
            resolveCheckoutTotal(
              p,
              body.currency,
              index === 0 ? body.chosenPriceUsd : undefined,
            ),
          ]),
      );
      if (
        !sameItems ||
        existing.some(
          (order) =>
            order.currency !== body.currency ||
            order.method !== body.method ||
            (expectedByProduct.has(order.product_id) &&
              order.total !== expectedByProduct.get(order.product_id)),
        )
      )
        return {
          error:
            "This checkout reference was already used for a different selection.",
          status: 409,
        };
      return { orders: existing, replayed: true };
    }
    if (products.some((p) => !p))
      return {
        error:
          "One of these products is no longer available. Review your cart before continuing.",
        status: 409,
      };
    const orders = products.map((p, index) => {
      const id = "NV-" + crypto.randomBytes(5).toString("hex").toUpperCase();
      const total = resolveCheckoutTotal(
        p,
        body.currency,
        index === 0 ? body.chosenPriceUsd : undefined,
      );
      db.prepare(
        "INSERT INTO orders(id,user_id,product_id,total,currency,status,method,idempotency_key) VALUES(?,?,?,?,?,?,?,?)",
      ).run(
        id,
        req.user.id,
        p.id,
        total,
        body.currency,
        "paid_demo",
        body.method,
        prefix + p.id,
      );
      audit(req.user.id, "order.demo_completed", id);
      return db.prepare("SELECT * FROM orders WHERE id=?").get(id);
    });
    return { orders, replayed: false };
  })();
  if (result.error) return fail(res, result.error, result.status);
  res.status(result.replayed ? 200 : 201).json({
    orders: result.orders,
    total: result.orders.reduce((sum, o) => sum + o.total, 0),
    currency: result.orders[0].currency,
    demoMode: DEMO_MODE,
  });
});

app.post("/api/checkout", requireAuth, formLimiter, (req, res) => {
  const body = z
    .object({
      productId: z.number().int().positive(),
      method: checkoutMethodSchema,
      currency: z.enum(["USD", "PKR"]),
      chosenPriceUsd: chosenPriceSchema,
      idempotencyKey: z.string().uuid(),
    })
    .parse(req.body);
  if (!DEMO_MODE)
    return fail(
      res,
      "Payments are not connected yet. Please check back when the store launches.",
      503,
    );
  const p = db
    .prepare("SELECT * FROM products WHERE id=? AND active=1")
    .get(body.productId);
  if (!p) return fail(res, "This tool is not available.", 404);
  if (
    ["jazzcash", "easypaisa"].includes(body.method) &&
    body.currency !== "PKR"
  )
    return fail(res, "Select PKR for JazzCash or Easypaisa.");
  const existing = db
    .prepare("SELECT * FROM orders WHERE idempotency_key=?")
    .get(body.idempotencyKey);
  if (existing) {
    if (existing.user_id !== req.user.id)
      return fail(res, "Invalid checkout reference.", 409);
    return res.json({ order: existing });
  }
  const order = db.transaction(() => {
    const total = resolveCheckoutTotal(p, body.currency, body.chosenPriceUsd);
    const id = "NV-" + crypto.randomBytes(5).toString("hex").toUpperCase();
    db.prepare(
      "INSERT INTO orders(id,user_id,product_id,total,currency,status,method,idempotency_key) VALUES (?,?,?,?,?,?,?,?)",
    ).run(
      id,
      req.user.id,
      p.id,
      total,
      body.currency,
      "paid_demo",
      body.method,
      body.idempotencyKey,
    );
    audit(req.user.id, "order.demo_completed", id);
    return db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  })();
  res.status(201).json({ order });
});
app.get("/api/orders/:id", requireAuth, (req, res) => {
  const o = db
    .prepare(
      "SELECT o.*,p.name,p.tier,p.slug FROM orders o JOIN products p ON p.id=o.product_id WHERE o.id=? AND o.user_id=?",
    )
    .get(req.params.id, req.user.id);
  if (!o) return fail(res, "Order not found.", 404);
  res.json({ order: o });
});
app.get("/api/orders/:id/download", requireAuth, (req, res) => {
  const o = db
    .prepare(
      "SELECT o.*,p.filename FROM orders o JOIN products p ON p.id=o.product_id WHERE o.id=? AND o.user_id=? AND o.status IN ('paid','paid_demo')",
    )
    .get(req.params.id, req.user.id);
  if (!o)
    return fail(res, "An active purchase is required for this download.", 403);
  const file = path.join(dataDir, "downloads", path.basename(o.filename));
  if (!fs.existsSync(file))
    return fail(
      res,
      "This file is temporarily unavailable. Please contact the store owner.",
      503,
    );
  audit(req.user.id, "order.downloaded", o.id);
  res.download(file, "NFYNYTY-VAULT-" + o.filename);
});
app.get("/api/resources/starting-small", (req, res) =>
  res.download(
    path.join(dataDir, "downloads", "starting-small.pdf"),
    "NFYNYTY-VAULT-Your-First-Small-Step.pdf",
  ),
);
app.post("/api/newsletter", formLimiter, (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  db.prepare(
    "INSERT INTO subscribers(email,active) VALUES (?,1) ON CONFLICT(email) DO UPDATE SET active=1",
  ).run(email);
  res.json({
    ok: true,
    message:
      "You’re on the list. Your first small-step worksheet is ready to download.",
  });
});
app.post("/api/newsletter/unsubscribe", formLimiter, (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  db.prepare("UPDATE subscribers SET active=0 WHERE email=?").run(email);
  res.json({
    ok: true,
    message: "If that address was subscribed, it has now been removed.",
  });
});
const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(70),
  email: emailSchema,
  subject: z.enum([
    "Product support",
    "Account help",
    "General question",
    "Something else",
  ]),
  message: z
    .string()
    .trim()
    .min(20, "Please share a little more (at least 20 characters).")
    .max(4000),
  agreement: z.literal(true),
});
const reflectionSchema = z.object({
  name: z.string().trim().max(70).optional().default(""),
  email: z
    .union([emailSchema, z.literal("")])
    .optional()
    .default(""),
  category: z.enum([
    "Productivity",
    "Learning",
    "Creativity",
    "Everyday life",
    "Something else",
  ]),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more about your idea (at least 20 characters).")
    .max(4000),
  agreement: z.literal(true),
});
function receiveMessage(req, res, kind, schema) {
  const body = schema.parse(req.body);
  const reference =
    "NV-" +
    (kind === "contact" ? "C" : "R") +
    "-" +
    crypto.randomBytes(4).toString("hex").toUpperCase();
  db.transaction(() => {
    db.prepare(
      "INSERT INTO inbox_messages(reference,kind,user_id,name,email,subject,category,message) VALUES(?,?,?,?,?,?,?,?)",
    ).run(
      reference,
      kind,
      req.user?.id ?? null,
      body.name,
      body.email,
      body.subject || "",
      body.category || "",
      body.message,
    );
    audit(req.user?.id, kind + ".received", reference);
  })();
  res.status(201).json({ ok: true, reference, demoMode: DEMO_MODE });
}
app.post("/api/contact", formLimiter, (req, res) =>
  receiveMessage(req, res, "contact", contactSchema),
);
app.post("/api/reflections", formLimiter, (req, res) =>
  receiveMessage(req, res, "reflection", reflectionSchema),
);

app.use("/api/admin", requireAuth, requireAdmin);
app.get("/api/admin/inbox", (req, res) =>
  res.json({
    messages: db
      .prepare(
        "SELECT * FROM inbox_messages ORDER BY created_at DESC,id DESC LIMIT 500",
      )
      .all(),
    counts: db
      .prepare(
        "SELECT kind,status,count(*) AS count FROM inbox_messages GROUP BY kind,status",
      )
      .all(),
  }),
);
app.patch("/api/admin/inbox/:id", (req, res) => {
  const { status } = z
    .object({ status: z.enum(["new", "reviewed", "archived"]) })
    .parse(req.body);
  const message = db
    .prepare("SELECT reference FROM inbox_messages WHERE id=?")
    .get(req.params.id);
  if (!message) return fail(res, "Message not found.", 404);
  db.prepare(
    "UPDATE inbox_messages SET status=?,updated_at=datetime('now') WHERE id=?",
  ).run(status, req.params.id);
  audit(req.user.id, "inbox.status_changed", message.reference + ": " + status);
  res.json({ ok: true });
});
app.delete("/api/admin/inbox/:id", (req, res) => {
  const message = db
    .prepare("SELECT reference FROM inbox_messages WHERE id=?")
    .get(req.params.id);
  if (!message) return fail(res, "Message not found.", 404);
  db.prepare("DELETE FROM inbox_messages WHERE id=?").run(req.params.id);
  audit(req.user.id, "inbox.deleted", message.reference);
  res.json({ ok: true });
});
app.get("/api/admin/overview", (req, res) =>
  res.json({
    stats: {
      members: db.prepare("SELECT count(*) as n FROM users").get().n,
      articles: db
        .prepare("SELECT count(*) as n FROM articles WHERE status='published'")
        .get().n,
      subscribers: db
        .prepare("SELECT count(*) as n FROM subscribers WHERE active=1")
        .get().n,
      orders: db
        .prepare(
          "SELECT count(*) as n FROM orders WHERE status IN ('paid','paid_demo')",
        )
        .get().n,
    },
    revenue: db
      .prepare(
        "SELECT currency,sum(total) as total FROM orders WHERE status IN ('paid','paid_demo') GROUP BY currency",
      )
      .all(),
    recentOrders: db
      .prepare(
        "SELECT o.*,u.name as customer,p.tier FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id ORDER BY o.created_at DESC LIMIT 6",
      )
      .all(),
    activity: db
      .prepare(
        "SELECT a.*,u.name FROM activity_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 15",
      )
      .all(),
    demoMode: DEMO_MODE,
  }),
);
app.get("/api/admin/articles", (req, res) =>
  res.json({
    articles: db
      .prepare("SELECT * FROM articles ORDER BY published_at DESC")
      .all(),
  }),
);
const articleSchema = z.object({
  title: z.string().trim().min(5).max(150),
  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use a lowercase, hyphen-separated URL.",
    )
    .max(180),
  excerpt: z.string().trim().min(10).max(300),
  category: z.enum(categories),
  duration: z.coerce.number().int().min(1).max(60),
  image: z.enum([
    "/images/intentional-morning.jpg",
    "/images/one-thing.jpg",
    "/images/quiet-forest.jpg",
  ]),
  content: z
    .string()
    .trim()
    .min(50, "Add at least 50 characters of useful content.")
    .max(40000),
  status: z.enum(["draft", "published"]),
  featured: z.coerce.number().int().min(0).max(1),
});
app.post("/api/admin/articles", (req, res) => {
  const b = articleSchema.parse(req.body);
  if (db.prepare("SELECT id FROM articles WHERE slug=?").get(b.slug))
    return fail(res, "That URL is already in use.", 409);
  const x = db
    .prepare(
      "INSERT INTO articles(title,slug,excerpt,category,duration,image,content,status,featured) VALUES (@title,@slug,@excerpt,@category,@duration,@image,@content,@status,@featured)",
    )
    .run(b);
  audit(req.user.id, "article.created", b.title);
  res.status(201).json({
    article: db
      .prepare("SELECT * FROM articles WHERE id=?")
      .get(x.lastInsertRowid),
  });
});
app.put("/api/admin/articles/:id", (req, res) => {
  const b = articleSchema.parse(req.body);
  if (!db.prepare("SELECT id FROM articles WHERE id=?").get(req.params.id))
    return fail(res, "Article not found.", 404);
  if (
    db
      .prepare("SELECT id FROM articles WHERE slug=? AND id<>?")
      .get(b.slug, req.params.id)
  )
    return fail(res, "That URL is already in use.", 409);
  db.prepare(
    "UPDATE articles SET title=@title,slug=@slug,excerpt=@excerpt,category=@category,duration=@duration,image=@image,content=@content,status=@status,featured=@featured WHERE id=@id",
  ).run({ ...b, id: req.params.id });
  audit(req.user.id, "article.updated", b.title);
  res.json({ ok: true });
});
app.delete("/api/admin/articles/:id", (req, res) => {
  db.transaction(() => {
    db.prepare(
      "DELETE FROM saved_items WHERE item_type='article' AND item_id=?",
    ).run(req.params.id);
    db.prepare("DELETE FROM articles WHERE id=?").run(req.params.id);
    audit(req.user.id, "article.deleted", req.params.id);
  })();
  res.json({ ok: true });
});
const quoteSchema = z.object({
  text: z.string().trim().min(10).max(1000),
  author: z.string().trim().min(2).max(100),
  category: z.enum(categories),
  source: z.string().trim().min(5).max(400),
});
app.get("/api/admin/quotes", (req, res) =>
  res.json({
    quotes: db.prepare("SELECT * FROM quotes ORDER BY id DESC").all(),
  }),
);
app.post("/api/admin/quotes", (req, res) => {
  const b = quoteSchema.parse(req.body);
  const result = db
    .prepare(
      "INSERT INTO quotes(text,author,category,source) VALUES (@text,@author,@category,@source)",
    )
    .run(b);
  audit(req.user.id, "quote.created", b.author);
  res.status(201).json({ id: result.lastInsertRowid });
});
app.put("/api/admin/quotes/:id", (req, res) => {
  const b = quoteSchema.parse(req.body);
  if (!db.prepare("SELECT id FROM quotes WHERE id=?").get(req.params.id))
    return fail(res, "Quote not found.", 404);
  db.prepare(
    "UPDATE quotes SET text=@text,author=@author,category=@category,source=@source WHERE id=@id",
  ).run({ ...b, id: req.params.id });
  audit(req.user.id, "quote.updated", b.author);
  res.json({ ok: true });
});
app.delete("/api/admin/quotes/:id", (req, res) => {
  db.transaction(() => {
    db.prepare(
      "DELETE FROM saved_items WHERE item_type='quote' AND item_id=?",
    ).run(req.params.id);
    db.prepare("DELETE FROM quotes WHERE id=?").run(req.params.id);
    audit(req.user.id, "quote.deleted", req.params.id);
  })();
  res.json({ ok: true });
});
app.patch("/api/admin/subscribers/:id", (req, res) => {
  const { active } = z
    .object({ active: z.coerce.number().int().min(0).max(1) })
    .parse(req.body);
  db.prepare("UPDATE subscribers SET active=? WHERE id=?").run(
    active,
    req.params.id,
  );
  audit(req.user.id, "subscriber.status_changed", req.params.id);
  res.json({ ok: true });
});
app.get("/api/admin/orders", (req, res) =>
  res.json({
    orders: db
      .prepare(
        "SELECT o.*,u.name as customer,u.email,p.name,p.tier FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id ORDER BY o.created_at DESC",
      )
      .all(),
  }),
);
app.post("/api/admin/orders/:id/refund", (req, res) => {
  const order = db
    .prepare("SELECT * FROM orders WHERE id=?")
    .get(req.params.id);
  if (!order) return fail(res, "Order not found.", 404);
  if (order.status !== "paid_demo")
    return fail(
      res,
      "Only demo orders can be reversed here. Real refunds require a connected payment provider.",
    );
  db.transaction(() => {
    db.prepare("UPDATE orders SET status='refunded_demo' WHERE id=?").run(
      order.id,
    );
    audit(req.user.id, "order.demo_reversed", order.id);
  })();
  res.json({ ok: true });
});
app.get("/api/admin/subscribers", (req, res) =>
  res.json({
    subscribers: db
      .prepare("SELECT * FROM subscribers ORDER BY created_at DESC")
      .all(),
  }),
);
app.get("/api/admin/subscribers/export", (req, res) => {
  const rows = db
    .prepare("SELECT email,created_at FROM subscribers WHERE active=1")
    .all();
  const quote = (s) =>
    '"' +
    String(s)
      .replace(/^[=+\-@]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  res
    .type("text/csv")
    .attachment("nfynyty-vault-subscribers.csv")
    .send(
      "email,subscribed_at\r\n" +
        rows
          .map((r) => `${quote(r.email)},${quote(r.created_at)}`)
          .join("\r\n"),
    );
});
app.get("/api/admin/activity", (req, res) =>
  res.json({
    activity: db
      .prepare(
        "SELECT a.*,u.name FROM activity_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200",
      )
      .all(),
  }),
);
app.get("/api/admin/products", (req, res) =>
  res.json({
    products: db.prepare("SELECT * FROM products").all().map(productDto),
  }),
);
app.patch("/api/admin/products/:id", (req, res) => {
  const b = z
    .object({
      price_usd: z.number().int().min(100).max(1000000),
      price_pkr: z.number().int().min(100).max(100000000),
      active: z.coerce.number().int().min(0).max(1),
    })
    .parse(req.body);
  if (!db.prepare("SELECT id FROM products WHERE id=?").get(req.params.id))
    return fail(res, "Product not found.", 404);
  db.prepare(
    "UPDATE products SET price_usd=?,price_pkr=?,active=? WHERE id=?",
  ).run(b.price_usd, b.price_pkr, b.active, req.params.id);
  audit(req.user.id, "product.updated", req.params.id);
  res.json({ ok: true });
});
app.use("/api", (req, res) =>
  res.status(404).json({ error: "This endpoint does not exist." }),
);
app.use((err, req, res, next) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues[0]?.message || "Please check your information.",
    });
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON request." });
  if (err.type === "entity.too.large")
    return res.status(413).json({ error: "This request is too large." });
  console.error(err);
  if (req.path.startsWith("/api"))
    return res
      .status(500)
      .json({ error: "Something went wrong. Please try again." });
  next(err);
});
app.get("/tools", (req, res) => res.redirect(308, "/products"));
app.get("/tools/:slug", (req, res) => {
  const aliases = {
    "daily-discipline-planner": "the-hard-thing-first",
    "daily-discipline-planner-premium": "the-hard-thing-first-premium",
  };
  const query = req.url.includes("?")
    ? req.url.slice(req.url.indexOf("?"))
    : "";
  res.redirect(
    308,
    "/products/" +
      encodeURIComponent(aliases[req.params.slug] || req.params.slug) +
      query,
  );
});
app.get("/robots.txt", (req, res) =>
  res
    .type("text/plain")
    .send(
      DEMO_MODE
        ? "User-agent: *\nDisallow: /\n"
        : "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /vault\nDisallow: /settings\nSitemap: " +
            siteOrigin(req) +
            "/sitemap.xml\n",
    ),
);
app.get("/sitemap.xml", (req, res) =>
  res.type("application/xml").send(sitemap(req)),
);
app.use(["/data", "/server", "/scripts", "/.git", "/.env"], (req, res) =>
  res.status(404).send("Not found"),
);
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.resolve("dist"), { index: false }));
  const template = fs.readFileSync(path.resolve("dist/index.html"), "utf8");
  app.get("/{*splat}", (req, res) => {
    const result = renderHtml(template, req);
    if (DEMO_MODE) res.set("X-Robots-Tag", "noindex, nofollow");
    res.status(result.status).type("html").send(result.html);
  });
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true, allowedHosts: true, hmr: false },
    appType: "spa",
  });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 3000);
const server = app.listen(port, "0.0.0.0", () =>
  console.log(
    `NFYNYTY VAULT ready on 0.0.0.0:${port} · ${DEMO_MODE ? "Demo checkout enabled" : "Production — live payments not connected"} · SQLite: ${dataDir}`,
  ),
);
function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
