import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { migrateCoreMembership } from "../server/migrations/002-core-membership.js";

function fixture(demoHasOrder = false, corrupt = false) {
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT UNIQUE COLLATE NOCASE NOT NULL,password_hash TEXT NOT NULL,role TEXT DEFAULT 'member' CHECK(role IN ('member','creator','admin')),referrer_id INTEGER REFERENCES users(id),totp_secret TEXT,pending_totp TEXT,created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),expires_at INTEGER);
    CREATE TABLE articles(id INTEGER PRIMARY KEY,title TEXT);
    CREATE TABLE products(id INTEGER PRIMARY KEY,name TEXT);
    CREATE TABLE orders(id TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),product_id INTEGER REFERENCES products(id),total INTEGER,status TEXT);
    CREATE TABLE saved_items(user_id INTEGER REFERENCES users(id),item_type TEXT,item_id INTEGER);
    CREATE TABLE reading_history(user_id INTEGER REFERENCES users(id),article_id INTEGER REFERENCES articles(id));
    CREATE TABLE activity_logs(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id),action TEXT,detail TEXT);
    CREATE TABLE creators(user_id INTEGER REFERENCES users(id),code TEXT);
    CREATE TABLE referral_visits(creator_id INTEGER REFERENCES users(id),visitor_hash TEXT);
    CREATE TABLE commissions(creator_id INTEGER REFERENCES users(id),order_id TEXT REFERENCES orders(id),amount INTEGER);
    CREATE TABLE payouts(creator_id INTEGER REFERENCES users(id),amount INTEGER);
    INSERT INTO users(id,name,email,password_hash,role,referrer_id,totp_secret,pending_totp) VALUES
      (1,'Member','member@example.test','member-hash','member',2,NULL,NULL),
      (2,'Customer','customer@example.test','customer-hash','creator',NULL,'encrypted-secret','encrypted-pending'),
      (3,'Admin','admin@example.test','admin-hash','admin',NULL,NULL,NULL),
      (4,'Sample','creator@demo.nfynyty.local','demo-hash','creator',NULL,NULL,NULL);
    INSERT INTO articles VALUES(1,'A real saved article');
    INSERT INTO products VALUES(1,'A real purchased planner');
    INSERT INTO orders VALUES('NV-PRESERVE',2,1,1200,'paid_demo');
    INSERT INTO sessions VALUES('member-session',1,9999999999999),('retired-session',2,9999999999999),('admin-session',3,9999999999999);
    INSERT INTO saved_items VALUES(1,'article',1),(2,'article',1);
    INSERT INTO reading_history VALUES(2,1);
    INSERT INTO activity_logs VALUES(1,2,'creator.applied','old'),(2,2,'account.created','keep');
    INSERT INTO creators VALUES(2,'OLD-CODE');
    INSERT INTO commissions VALUES(2,'NV-PRESERVE',360);
    UPDATE sqlite_sequence SET seq=90 WHERE name='users';
  `);
  if (demoHasOrder)
    db.prepare(
      "INSERT INTO orders VALUES('NV-DEMO-PRESERVE',4,1,2400,'paid_demo')",
    ).run();
  if (corrupt) {
    db.pragma("foreign_keys=OFF");
    db.prepare("INSERT INTO saved_items VALUES(999,'article',1)").run();
  }
  db.pragma("foreign_keys=ON");
  return db;
}
for (const demoHasOrder of [false, true]) {
  const db = fixture(demoHasOrder);
  const beforeOrders = db.prepare("SELECT * FROM orders ORDER BY id").all();
  const beforeSaves = db
    .prepare("SELECT * FROM saved_items ORDER BY user_id")
    .all();
  migrateCoreMembership(db);
  assert.equal(db.pragma("user_version", { simple: true }), 2);
  assert.equal(db.pragma("foreign_keys", { simple: true }), 1);
  assert.deepEqual(db.pragma("foreign_key_check"), []);
  assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
  for (const name of ["creators", "referral_visits", "commissions", "payouts"])
    assert.equal(
      db.prepare("SELECT name FROM sqlite_master WHERE name=?").get(name),
      undefined,
    );
  assert(
    !db
      .prepare("PRAGMA table_info(users)")
      .all()
      .some((c) => c.name === "referrer_id"),
  );
  assert.equal(
    db.prepare("SELECT role FROM users WHERE id=2").get().role,
    "member",
  );
  const kept = db.prepare("SELECT * FROM users WHERE id=2").get();
  assert.equal(kept.password_hash, "customer-hash");
  assert.equal(kept.totp_secret, "encrypted-secret");
  assert.equal(kept.pending_totp, "encrypted-pending");
  assert.deepEqual(
    db.prepare("SELECT * FROM orders ORDER BY id").all(),
    beforeOrders,
  );
  assert.deepEqual(
    db.prepare("SELECT * FROM saved_items ORDER BY user_id").all(),
    beforeSaves,
  );
  assert.equal(
    db
      .prepare("SELECT count(*) AS n FROM reading_history WHERE user_id=2")
      .get().n,
    1,
  );
  assert.deepEqual(
    db
      .prepare("SELECT token_hash FROM sessions ORDER BY token_hash")
      .all()
      .map((r) => r.token_hash),
    ["admin-session", "member-session"],
  );
  assert.equal(
    db
      .prepare("SELECT id FROM users WHERE email='creator@demo.nfynyty.local'")
      .get(),
    undefined,
  );
  assert.equal(
    !!db.prepare("SELECT id FROM users WHERE id=4").get(),
    demoHasOrder,
  );
  assert.throws(
    () =>
      db
        .prepare(
          "INSERT INTO users(name,email,password_hash,role) VALUES('Bad','bad@example.test','x','creator')",
        )
        .run(),
    /CHECK/,
  );
  const next = db
    .prepare(
      "INSERT INTO users(name,email,password_hash) VALUES('New','new@example.test','new-hash')",
    )
    .run();
  assert(Number(next.lastInsertRowid) > 90);
  const snapshot = db.prepare("SELECT * FROM users ORDER BY id").all();
  migrateCoreMembership(db);
  assert.deepEqual(
    db.prepare("SELECT * FROM users ORDER BY id").all(),
    snapshot,
  );
  db.close();
}
const invalid = fixture(false, true);
assert.throws(() => migrateCoreMembership(invalid), /rolled back/);
assert(
  invalid.prepare("SELECT name FROM sqlite_master WHERE name='creators'").get(),
);
assert.equal(invalid.pragma("user_version", { simple: true }), 0);
assert.equal(invalid.pragma("foreign_keys", { simple: true }), 1);
invalid.close();
console.log(
  "PASS — schema upgrade preserves accounts, IDs, orders, saved content, authentication secrets, and session boundaries; obsolete records are removed; repeat runs are safe and failures roll back.",
);
