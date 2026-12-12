import assert from "node:assert/strict";
import Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migratePurposeBrand } from "../server/migrations/003-purpose-brand.js";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vault-brand-"));
fs.mkdirSync(path.join(dir, "downloads"));
const db = new Database(":memory:");
try {
  db.exec(
    `CREATE TABLE products(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,name TEXT,tagline TEXT,price_usd INTEGER,price_pkr INTEGER,active INTEGER,filename TEXT);CREATE TABLE orders(id TEXT PRIMARY KEY,user_id INTEGER,product_id INTEGER REFERENCES products(id),total INTEGER,status TEXT);CREATE TABLE activity_logs(id INTEGER PRIMARY KEY,user_id INTEGER,action TEXT,detail TEXT);INSERT INTO products VALUES(7,'daily-discipline-planner','Daily Discipline Planner','Old',1799,525000,1,'planner-standard.pdf'),(9,'daily-discipline-planner-premium','Daily Discipline Planner','Old',2999,850000,0,'planner-premium.pdf');INSERT INTO orders VALUES('NV-PRESERVE',42,7,1799,'paid_demo');PRAGMA user_version=2;`,
  );
  const money = db
    .prepare(
      "SELECT id,price_usd,price_pkr,active,filename FROM products ORDER BY id",
    )
    .all();
  const orders = db.prepare("SELECT * FROM orders").all();
  fs.writeFileSync(
    path.join(dir, "downloads", "planner-standard.pdf"),
    "Daily Discipline Planner original shipped sample",
  );
  fs.writeFileSync(
    path.join(dir, "downloads", "planner-premium.pdf"),
    "A custom customer PDF that must not be overwritten",
  );
  migratePurposeBrand(db, dir);
  assert.equal(db.pragma("user_version", { simple: true }), 3);
  assert.deepEqual(
    db
      .prepare(
        "SELECT id,price_usd,price_pkr,active,filename FROM products ORDER BY id",
      )
      .all(),
    money,
  );
  assert.deepEqual(db.prepare("SELECT * FROM orders").all(), orders);
  assert.deepEqual(
    db
      .prepare("SELECT slug FROM products ORDER BY id")
      .all()
      .map((p) => p.slug),
    ["the-hard-thing-first", "the-hard-thing-first-premium"],
  );
  assert(
    db
      .prepare("SELECT name FROM products")
      .all()
      .every((p) => p.name === "The Hard Thing First"),
  );
  assert.equal(
    fs
      .readFileSync(path.join(dir, "downloads", "planner-standard.pdf"))
      .subarray(0, 4)
      .toString(),
    "%PDF",
  );
  assert.equal(
    fs.readFileSync(path.join(dir, "downloads", "planner-premium.pdf"), "utf8"),
    "A custom customer PDF that must not be overwritten",
  );
  assert.equal(db.pragma("foreign_key_check").length, 0);
  const count = db.prepare("SELECT count(*) as n FROM activity_logs").get().n;
  migratePurposeBrand(db, dir);
  assert.equal(
    db.prepare("SELECT count(*) as n FROM activity_logs").get().n,
    count,
  );
  console.log(
    "PASS — schema 3 branding migration preserves order ownership, product IDs/prices/visibility and custom PDFs; packaged PDFs update and repeat runs are safe.",
  );
} finally {
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
