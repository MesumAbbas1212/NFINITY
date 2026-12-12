import assert from "node:assert/strict";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { totp } from "../server/security.js";
import path from "node:path";
const base = process.env.TEST_URL || "http://localhost:3000";
const prefix = "qatest-" + Date.now();
const password = "A-thoughtful-test-" + crypto.randomBytes(8).toString("hex");
const ids = [];
let count = 0;
class Client {
  constructor() {
    this.cookies = new Map();
  }
  async request(url, method = "GET", body, expected = 200) {
    const res = await fetch(base + url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Vault-Request": "1",
        Cookie: [...this.cookies].map(([k, v]) => k + "=" + v).join("; "),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const cookie of res.headers.getSetCookie()) {
      const first = cookie.split(";")[0];
      const i = first.indexOf("=");
      this.cookies.set(first.slice(0, i), first.slice(i + 1));
    }
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    assert.equal(
      res.status,
      expected,
      `${method} ${url}: ${typeof data === "string" ? data.slice(0, 200) : JSON.stringify(data)}`,
    );
    count++;
    return { data, res };
  }
  async get(url, expected = 200) {
    return (await this.request(url, "GET", null, expected)).data;
  }
  async post(url, body, expected = 200) {
    return (await this.request(url, "POST", body, expected)).data;
  }
}
const admin = new Client(),
  otherMember = new Client(),
  member = new Client(),
  stranger = new Client();
async function register(client, label) {
  const d = await client.post(
    "/api/auth/register",
    {
      name: prefix + " " + label,
      email: `${prefix}-${label}@example.test`,
      password,
    },
    201,
  );
  ids.push(d.user.id);
  return d.user;
}
function ok(label) {
  console.log("✓ " + label);
}
try {
  const health = await stranger.get("/api/health");
  assert.equal(health.mode, "demo");
  assert.equal(health.database, true);
  await stranger.get("/api/admin/overview", 401);
  await stranger.get("/api/vault", 401);
  const csrf = await fetch(base + "/api/auth/demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "admin" }),
  });
  assert.equal(csrf.status, 403);
  count++;
  await stranger.post(
    "/api/auth/register",
    { name: "A", email: "invalid", password: "short" },
    400,
  );
  await stranger.post(
    "/api/auth/login",
    { email: "missing@example.test", password: "not-correct" },
    401,
  );
  const fsRequest = await fetch(base + "/data/vault.sqlite");
  assert([403, 404].includes(fsRequest.status));
  count++;
  await admin.post("/api/auth/demo", { role: "admin" });
  const authRes = await member.request("/api/auth/demo", "POST", {
    role: "member",
  });
  assert.match(authRes.res.headers.get("set-cookie"), /HttpOnly/);
  assert.match(authRes.res.headers.get("set-cookie"), /SameSite=Lax/);
  await member.post("/api/auth/logout");
  ok(
    "Authentication boundaries, input validation, CSRF header, and private database files",
  );

  await register(otherMember, "other-member");
  await otherMember.get("/api/admin/overview", 403);
  const memberUser = await register(member, "member");
  assert.equal(memberUser.role, "member");

  const library = await member.get("/api/articles");
  assert(library.articles.length >= 8);
  const focus = await member.get("/api/articles?category=Focus");
  assert(
    focus.articles.length &&
      focus.articles.every((a) => a.category === "Focus"),
  );
  const search = await member.get("/api/search?q=discipline");
  assert(search.articles.length > 0);
  const aid = library.articles[0].id;
  const qid = (await member.get("/api/quotes")).quotes[0].id;
  let save = await member.post("/api/saved", { type: "article", id: aid });
  assert(save.saved.article.includes(aid));
  await member.post("/api/saved", { type: "quote", id: qid });
  await member.post(`/api/articles/${aid}/complete`);
  let vault = await member.get("/api/vault");
  assert.equal(vault.articles.length, 1);
  assert.equal(vault.quotes.length, 1);
  assert.equal(vault.completed.length, 1);
  await member.post("/api/saved", { type: "article", id: aid });
  vault = await member.get("/api/vault");
  assert.equal(vault.articles.length, 0);
  ok(
    "Search, topic filters, article and quote bookmarks, and persistent reading history",
  );

  const products = (await member.get("/api/products")).products;
  const standard = products.find((p) => p.tier === "Standard"),
    premium = products.find((p) => p.tier === "Premium");
  const key = crypto.randomUUID();
  const order1 = (
    await member.post(
      "/api/checkout",
      {
        productId: standard.id,
        method: "card",
        currency: "USD",
        idempotencyKey: key,
        total: 1,
      },
      201,
    )
  ).order;
  assert.equal(order1.total, standard.price_usd);
  assert.equal(order1.status, "paid_demo");
  const repeat = (
    await member.post("/api/checkout", {
      productId: standard.id,
      method: "card",
      currency: "USD",
      idempotencyKey: key,
    })
  ).order;
  assert.equal(repeat.id, order1.id);
  const order2 = (
    await member.post(
      "/api/checkout",
      {
        productId: premium.id,
        method: "card",
        currency: "USD",
        idempotencyKey: crypto.randomUUID(),
      },
      201,
    )
  ).order;
  const order3 = (
    await member.post(
      "/api/checkout",
      {
        productId: standard.id,
        method: "jazzcash",
        currency: "PKR",
        idempotencyKey: crypto.randomUUID(),
      },
      201,
    )
  ).order;
  await member.post(
    "/api/checkout",
    {
      productId: standard.id,
      method: "jazzcash",
      currency: "USD",
      idempotencyKey: crypto.randomUUID(),
    },
    400,
  );
  const file = await fetch(base + `/api/orders/${order1.id}/download`, {
    headers: {
      Cookie: [...member.cookies].map(([k, v]) => k + "=" + v).join("; "),
    },
  });
  assert.equal(file.status, 200);
  const bytes = Buffer.from(await file.arrayBuffer());
  assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
  assert(bytes.length > 20000);
  count++;
  await stranger.get(`/api/orders/${order1.id}/download`, 401);
  await otherMember.get(`/api/orders/${order1.id}`, 404);
  await otherMember.get(`/api/orders/${order1.id}/download`, 403);
  assert.equal(order3.total, standard.price_pkr);
  assert.equal(order3.currency, "PKR");
  const purchaseHistory = await member.get("/api/vault");
  assert.equal(purchaseHistory.orders.length, 3);
  ok(
    "Server-owned prices, idempotent USD/PKR checkout, order history, and protected PDF delivery",
  );

  await admin.post(`/api/admin/orders/${order2.id}/refund`);
  await member.get(`/api/orders/${order2.id}/download`, 403);
  assert.equal(
    (await member.get(`/api/orders/${order2.id}`)).order.status,
    "refunded_demo",
  );
  await admin.post(`/api/admin/orders/${order2.id}/refund`, undefined, 400);
  await admin.post(`/api/admin/orders/${order1.id}/refund`);
  await member.get(`/api/orders/${order1.id}/download`, 403);
  ok("Demo reversals revoke download access without affecting other orders");

  // Retired URLs and request payloads must not reactivate removed functionality.
  await stranger.post("/api/auth/demo", { role: "creator" }, 400);
  await stranger.post("/api/referrals/visit", { code: "SAM-GROWS" }, 404);
  await member.post("/api/creators/apply", { agreement: true }, 404);
  await member.get("/api/creators/dashboard", 404);
  await member.request(
    "/api/creators/payout-settings",
    "PATCH",
    { method: "Bank transfer", details: "test" },
    404,
  );
  await admin.get("/api/admin/creators", 404);
  await admin.request(
    "/api/admin/creators/2",
    "PATCH",
    { status: "approved" },
    404,
  );
  await admin.post(
    "/api/admin/payouts",
    { creatorId: 2, currency: "USD", reference: "test" },
    404,
  );
  const overview = await admin.get("/api/admin/overview");
  assert(!Object.hasOwn(overview.stats, "creators"));
  for (const oldPath of ["/creator", "/partners", "/legal/affiliate"]) {
    const response = await fetch(base + oldPath);
    assert.equal(response.status, 404);
    count++;
  }
  const cleanMap = await fetch(base + "/sitemap.xml");
  assert(!/creator|partner|affiliate/i.test(await cleanMap.text()));
  count++;
  const withoutTracking = await fetch(base + "/?ref=SAM-GROWS");
  assert(
    !/vault_ref|vault_visitor/.test(
      withoutTracking.headers.get("set-cookie") || "",
    ),
  );
  count++;
  const clearing = await fetch(base + "/api/auth/me", {
    headers: {
      Cookie:
        "vault_ref=SAM-GROWS; vault_visitor=12345678901234567890123456789012",
    },
  });
  assert(
    clearing.headers
      .getSetCookie()
      .some((c) => c.startsWith("vault_ref=;") && c.includes("Expires=")),
  );
  assert(
    clearing.headers
      .getSetCookie()
      .some((c) => c.startsWith("vault_visitor=;") && c.includes("Expires=")),
  );
  count++;
  ok(
    "Retired routes return 404; old roles are rejected; tracking cookies and sitemap links are gone",
  );

  const article = {
    title: prefix + " A thoughtful test idea",
    slug: prefix + "-article",
    excerpt: "A useful test introduction, stored in the database.",
    category: "Discipline",
    duration: 2,
    image: "/images/one-thing.jpg",
    content:
      "A practical test idea that is long enough to save.\n\n## One small action\n\nTake one meaningful step and notice what helps.\n\n- Begin where you are.",
    status: "draft",
    featured: 0,
  };
  const created = (await admin.post("/api/admin/articles", article, 201))
    .article;
  await stranger.get("/api/articles/" + article.slug, 404);
  await admin.request("/api/admin/articles/" + created.id, "PUT", {
    ...article,
    status: "published",
  });
  const live = await stranger.get("/api/articles/" + article.slug);
  assert.equal(live.article.title, article.title);
  await admin.post("/api/admin/articles", article, 409);
  const html = await fetch(base + "/knowledge/" + article.slug);
  const htmlText = await html.text();
  assert(htmlText.includes("application/ld+json"));
  assert(htmlText.includes(article.title));
  count++;
  const quote = await admin.post(
    "/api/admin/quotes",
    {
      text: prefix + " A small practice deserves thoughtful care.",
      author: prefix + " Studio",
      source: "Original test reflection",
      category: "Focus",
    },
    201,
  );
  await admin.request("/api/admin/quotes/" + quote.id, "PUT", {
    text: prefix + " A small practice deserves patient care.",
    author: prefix + " Studio",
    source: "Original updated test reflection",
    category: "Focus",
  });
  await admin.request("/api/admin/quotes/" + quote.id, "DELETE");
  await admin.request("/api/admin/articles/" + created.id, "DELETE");
  await stranger.get("/api/articles/" + article.slug, 404);
  ok(
    "Draft/publish/delete article workflow, quote CRUD, and server-rendered SEO metadata",
  );

  const email = prefix + "-newsletter@example.test";
  await stranger.post("/api/newsletter", { email });
  await stranger.post("/api/newsletter", { email });
  let subscribers = await admin.get("/api/admin/subscribers");
  assert.equal(
    subscribers.subscribers.filter((s) => s.email === email).length,
    1,
  );
  const csv = await admin.request("/api/admin/subscribers/export");
  assert(csv.data.includes(email));
  await stranger.get("/api/admin/subscribers/export", 401);
  await stranger.post("/api/newsletter/unsubscribe", { email });
  subscribers = await admin.get("/api/admin/subscribers");
  assert.equal(
    subscribers.subscribers.find((s) => s.email === email).active,
    0,
  );
  ok(
    "Newsletter consent persistence, deduplication, administrator-only CSV export, and unsubscribe",
  );

  const setup = await member.post("/api/account/2fa/setup", { password });
  assert(setup.secret && setup.uri.startsWith("otpauth://"));
  await member.post("/api/account/2fa/confirm", { code: totp(setup.secret) });
  assert.equal((await member.get("/api/auth/me")).user.twoFactorEnabled, true);
  await member.post("/api/auth/logout");
  assert.equal(
    (
      await member.post("/api/auth/login", {
        email: memberUser.email,
        password,
      })
    ).requiresTwoFactor,
    true,
  );
  await member.post(
    "/api/auth/login",
    { email: memberUser.email, password, code: "000000" },
    401,
  );
  await member.post("/api/auth/login", {
    email: memberUser.email,
    password,
    code: totp(setup.secret),
  });
  await member.post("/api/account/2fa/disable", {
    password,
    code: totp(setup.secret),
  });
  assert.equal((await member.get("/api/auth/me")).user.twoFactorEnabled, false);
  await member.post(
    "/api/account/password",
    { currentPassword: "incorrect", password: password + "-new" },
    401,
  );
  await member.post("/api/account/password", {
    currentPassword: password,
    password: password + "-new",
  });
  await member.post("/api/auth/logout");
  await member.post(
    "/api/auth/login",
    { email: memberUser.email, password },
    401,
  );
  await member.post("/api/auth/login", {
    email: memberUser.email,
    password: password + "-new",
  });
  ok(
    "TOTP enrollment, two-step login, disable flow, password changes, and session renewal",
  );

  const sitemap = await fetch(base + "/sitemap.xml");
  assert((await sitemap.text()).includes("discipline-is-a-practice"));
  count++;
  const robots = await fetch(base + "/robots.txt");
  assert((await robots.text()).includes("Disallow: /"));
  count++;
  const missing = await fetch(base + "/not-a-real-page");
  assert.equal(missing.status, 404);
  count++;
  const activities = await admin.get("/api/admin/activity");
  assert(activities.activity.length > 0);
  ok("Sitemap, noindex demo, real 404 status, and database activity logs");
  console.log(`\nPASS — ${count} HTTP assertions across the full stack.`);
} finally {
  // Only remove the uniquely prefixed QA fixtures. Never reset a user's database.
  if (
    new URL(base).hostname === "localhost" &&
    !process.env.SKIP_TEST_CLEANUP
  ) {
    const db = new Database(
      path.resolve(process.env.DATA_DIR || "data", "vault.sqlite"),
    );
    db.pragma("foreign_keys=ON");
    db.transaction(() => {
      const testIds = db
        .prepare("SELECT id FROM users WHERE email LIKE ?")
        .all(prefix + "-%@example.test")
        .map((x) => x.id);
      for (const id of testIds) {
        db.prepare("DELETE FROM orders WHERE user_id=?").run(id);
        db.prepare("DELETE FROM activity_logs WHERE user_id=?").run(id);
        db.prepare("DELETE FROM users WHERE id=?").run(id);
      }
      const as = db
        .prepare("SELECT id FROM articles WHERE slug LIKE ?")
        .all(prefix + "%");
      as.forEach((a) => {
        db.prepare(
          "DELETE FROM saved_items WHERE item_type='article' AND item_id=?",
        ).run(a.id);
        db.prepare("DELETE FROM articles WHERE id=?").run(a.id);
      });
      const qs = db
        .prepare("SELECT id FROM quotes WHERE author LIKE ?")
        .all(prefix + "%");
      qs.forEach((q) => {
        db.prepare(
          "DELETE FROM saved_items WHERE item_type='quote' AND item_id=?",
        ).run(q.id);
        db.prepare("DELETE FROM quotes WHERE id=?").run(q.id);
      });
      db.prepare("DELETE FROM subscribers WHERE email LIKE ?").run(
        prefix + "%",
      );
      db.prepare("DELETE FROM activity_logs WHERE detail LIKE ?").run(
        "%" + prefix + "%",
      );
    })();
    db.close();
    console.log("QA fixtures cleaned up. Existing user data preserved.");
  }
}
