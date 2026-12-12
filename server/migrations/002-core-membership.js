/**
 * Upgrade older installations to the member/admin-only schema.
 * Retired table names appear here only to remove them, never to enable features.
 * This migration preserves customer IDs, orders, passwords, 2FA, and saved content.
 */
export function migrateCoreMembership(db) {
  if (db.pragma("user_version", { simple: true }) >= 2) return;
  const exists = (name) =>
    !!db
      .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?")
      .get(name);
  const oldTables = ["commissions", "payouts", "referral_visits", "creators"];
  const oldSchema =
    db
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='users'",
      )
      .get()?.sql || "";
  const needsUpgrade =
    oldTables.some(exists) ||
    oldSchema.includes("referrer_id") ||
    oldSchema.includes("'creator'");
  if (!needsUpgrade) {
    db.pragma("user_version = 2");
    return;
  }
  db.pragma("foreign_keys = OFF");
  db.pragma("secure_delete = ON");
  try {
    db.transaction(() => {
      const previousSequence =
        db.prepare("SELECT seq FROM sqlite_sequence WHERE name='users'").get()
          ?.seq || 0;
      // Revoke only the sessions attached to the retired role.
      db.prepare(
        "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE role='creator')",
      ).run();
      for (const table of oldTables) db.exec(`DROP TABLE IF EXISTS ${table}`);
      db.prepare(
        "DELETE FROM activity_logs WHERE action LIKE 'creator.%' OR action LIKE 'payout.%' OR action LIKE 'referral.%' OR action LIKE 'commission.%'",
      ).run();
      const demo = db
        .prepare(
          "SELECT id FROM users WHERE email='creator@demo.nfynyty.local'",
        )
        .get();
      if (demo) {
        const ownsOrders = db
          .prepare("SELECT 1 FROM orders WHERE user_id=? LIMIT 1")
          .get(demo.id);
        if (ownsOrders) {
          // Never discard a purchased file or transfer it to another customer.
          db.prepare("UPDATE users SET email=?,role='member' WHERE id=?").run(
            `archived-member-${demo.id}@demo.nfynyty.local`,
            demo.id,
          );
        } else {
          for (const table of [
            "sessions",
            "saved_items",
            "reading_history",
            "activity_logs",
          ])
            db.prepare(`DELETE FROM ${table} WHERE user_id=?`).run(demo.id);
          db.prepare("DELETE FROM users WHERE id=?").run(demo.id);
        }
      }
      db.exec(`
        CREATE TABLE users_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE COLLATE NOCASE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('member','admin')),
          totp_secret TEXT,
          pending_totp TEXT,
          created_at TEXT DEFAULT (datetime('now'))
        );
        INSERT INTO users_v2(id,name,email,password_hash,role,totp_secret,pending_totp,created_at)
          SELECT id,name,email,password_hash,CASE WHEN role='admin' THEN 'admin' ELSE 'member' END,totp_secret,pending_totp,created_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_v2 RENAME TO users;
      `);
      db.prepare(
        "UPDATE sqlite_sequence SET seq=max(seq,?) WHERE name='users'",
      ).run(previousSequence);
      const violations = db.pragma("foreign_key_check");
      if (violations.length)
        throw new Error(
          "Database upgrade would break an account relationship; changes rolled back.",
        );
      db.pragma("user_version = 2");
    })();
  } finally {
    db.pragma("foreign_keys = ON");
  }
}

/** Expire obsolete cookies from older installations without creating new tracking cookies. */
export function clearRetiredCookies(req, res, next) {
  for (const name of ["vault_ref", "vault_visitor"]) {
    if (req.cookies?.[name])
      res.clearCookie(name, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: req.secure,
      });
  }
  next();
}
