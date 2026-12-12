import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { articles, quotes, products } from "./content.js";
import { migrateCoreMembership } from "./migrations/002-core-membership.js";
import { migratePurposeBrand } from "./migrations/003-purpose-brand.js";
export const DEMO_MODE = process.env.DEMO_MODE
  ? process.env.DEMO_MODE === "true"
  : process.env.NODE_ENV !== "production";
export const dataDir = path.resolve(process.env.DATA_DIR || "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.join(dataDir, "downloads"), { recursive: true });
const packagedDownloads = path.resolve("resources/downloads");
if (fs.existsSync(packagedDownloads))
  for (const file of fs.readdirSync(packagedDownloads)) {
    const dest = path.join(dataDir, "downloads", file);
    if (file.endsWith(".pdf") && !fs.existsSync(dest))
      fs.copyFileSync(path.join(packagedDownloads, file), dest);
  }
export const db = new Database(path.join(dataDir, "vault.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");
db.exec(`
 CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE COLLATE NOCASE NOT NULL,
 password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('member','admin')),
 totp_secret TEXT, pending_totp TEXT, created_at TEXT DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS articles (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL,
 excerpt TEXT NOT NULL, category TEXT NOT NULL, duration INTEGER DEFAULT 3, image TEXT NOT NULL,
 content TEXT NOT NULL, featured INTEGER DEFAULT 0, status TEXT DEFAULT 'published', read_count INTEGER DEFAULT 0, published_at TEXT DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS quotes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, author TEXT NOT NULL, category TEXT NOT NULL, source TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS saved_items (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, item_type TEXT NOT NULL CHECK(item_type IN ('article','quote')), item_id INTEGER NOT NULL, created_at TEXT DEFAULT (datetime('now')), PRIMARY KEY (user_id,item_type,item_id));
 CREATE TABLE IF NOT EXISTS reading_history (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, completed_at TEXT DEFAULT (datetime('now')), PRIMARY KEY(user_id, article_id));
 CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, tier TEXT NOT NULL, tagline TEXT, price_usd INTEGER NOT NULL, price_pkr INTEGER NOT NULL, description TEXT NOT NULL, features TEXT NOT NULL, filename TEXT NOT NULL, active INTEGER DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), product_id INTEGER NOT NULL REFERENCES products(id), total INTEGER NOT NULL, currency TEXT NOT NULL CHECK(currency IN ('USD','PKR')), status TEXT NOT NULL, method TEXT NOT NULL, idempotency_key TEXT UNIQUE NOT NULL, created_at TEXT DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE COLLATE NOCASE NOT NULL, source TEXT DEFAULT 'website', active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER REFERENCES users(id), action TEXT NOT NULL, detail TEXT, created_at TEXT DEFAULT (datetime('now')));
 CREATE TABLE IF NOT EXISTS inbox_messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT UNIQUE NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('contact','reflection')), user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '',
 message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewed','archived')),
 consent_version TEXT NOT NULL DEFAULT 'privacy-2026-10-16', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
 CREATE INDEX IF NOT EXISTS idx_inbox_status ON inbox_messages(status,kind,created_at);
 CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status, category);
 CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
 CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
`);
migrateCoreMembership(db);

const seed = db.transaction(() => {
  if (
    !db
      .prepare("SELECT value FROM settings WHERE key='initial_content_seeded'")
      .get()
  ) {
    if (!db.prepare("SELECT 1 FROM articles LIMIT 1").get()) {
      const stmt = db.prepare(
        "INSERT INTO articles (slug,title,excerpt,category,duration,image,content,featured,published_at) VALUES (@slug,@title,@excerpt,@category,@duration,@image,@content,@featured,@published_at)",
      );
      articles.forEach((a, i) =>
        stmt.run({
          ...a,
          published_at: new Date(Date.UTC(2026, 8, 5 - i * 3)).toISOString(),
        }),
      );
    }
    if (!db.prepare("SELECT 1 FROM quotes LIMIT 1").get()) {
      const stmt = db.prepare(
        "INSERT INTO quotes(text,author,category,source) VALUES (@text,@author,@category,@source)",
      );
      quotes.forEach((q) => stmt.run(q));
    }
    if (!db.prepare("SELECT 1 FROM products LIMIT 1").get()) {
      const stmt = db.prepare(
        "INSERT INTO products(slug,name,tier,tagline,price_usd,price_pkr,description,features,filename) VALUES (@slug,@name,@tier,@tagline,@price_usd,@price_pkr,@description,@features,@filename)",
      );
      products.forEach((p) =>
        stmt.run({ ...p, features: JSON.stringify(p.features) }),
      );
    }
    db.prepare(
      "INSERT OR IGNORE INTO settings(key,value) VALUES ('initial_content_seeded','1')",
    ).run();
  }
  db.prepare(
    "INSERT OR IGNORE INTO settings(key,value) VALUES ('newsletter_title', 'A thoughtful note. A quieter inbox.')",
  ).run();
});
seed();
migratePurposeBrand(db, dataDir);
if (DEMO_MODE) {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO users(name,email,password_hash,role) VALUES (?,?,?,?)",
  );
  const randomPassword = bcrypt.hashSync(
    crypto.randomBytes(24).toString("hex"),
    12,
  );
  insert.run(
    "Alex Morgan",
    "member@demo.nfynyty.local",
    randomPassword,
    "member",
  );
  insert.run(
    "Vault Studio",
    "admin@demo.nfynyty.local",
    randomPassword,
    "admin",
  );
}
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const existing = db
    .prepare("SELECT id FROM users WHERE email=?")
    .get(process.env.ADMIN_EMAIL);
  if (!existing) {
    if (process.env.ADMIN_PASSWORD.length < 12)
      throw new Error("ADMIN_PASSWORD must be at least 12 characters");
    db.prepare(
      "INSERT INTO users(name,email,password_hash,role) VALUES (?, ?, ?, 'admin')",
    ).run(
      "Vault Administrator",
      process.env.ADMIN_EMAIL,
      bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12),
    );
  }
}
if (
  !DEMO_MODE &&
  !db
    .prepare(
      "SELECT id FROM users WHERE role='admin' AND email NOT LIKE '%@demo.nfynyty.local'",
    )
    .get()
) {
  throw new Error(
    "Production requires ADMIN_EMAIL and ADMIN_PASSWORD to create your administrator. See README.md.",
  );
}
export function audit(userId, action, detail = "") {
  db.prepare(
    "INSERT INTO activity_logs(user_id,action,detail) VALUES (?,?,?)",
  ).run(userId ?? null, action, String(detail).slice(0, 1000));
}
