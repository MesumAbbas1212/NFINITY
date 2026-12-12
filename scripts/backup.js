import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const dataDir = path.resolve(process.env.DATA_DIR || "data");
const source = path.join(dataDir, "vault.sqlite");
if (!fs.existsSync(source))
  throw new Error(
    "No database found. Start the application once before making a backup.",
  );
const root = path.resolve(process.env.BACKUP_DIR || "backups");
const timestamp = new Date()
  .toISOString()
  .replaceAll(":", "-")
  .replaceAll(".", "-");
const dest = path.join(root, "vault-" + timestamp);
fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
const db = new Database(source, { readonly: true });
try {
  await db.backup(path.join(dest, "vault.sqlite"));
  const check = new Database(path.join(dest, "vault.sqlite"), {
    readonly: true,
  });
  const integrity = check.pragma("integrity_check", { simple: true });
  check.close();
  if (integrity !== "ok")
    throw new Error("Backup integrity check failed: " + integrity);
  fs.chmodSync(path.join(dest, "vault.sqlite"), 0o600);
  if (fs.existsSync(path.join(dataDir, "downloads")))
    fs.cpSync(path.join(dataDir, "downloads"), path.join(dest, "downloads"), {
      recursive: true,
    });
  const checksum = crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(dest, "vault.sqlite")))
    .digest("hex");
  fs.writeFileSync(
    path.join(dest, "manifest.json"),
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        database: "vault.sqlite",
        sha256: checksum,
        integrity,
        containsEncryptionKey: false,
        note: "Restore with the same DATA_ENCRYPTION_KEY or separately preserved data/.encryption-key.",
      },
      null,
      2,
    ) + "\n",
    { mode: 0o600 },
  );
  const retention = Number(process.env.BACKUP_RETENTION || 7);
  if (Number.isInteger(retention) && retention > 0) {
    const dirs = fs
      .readdirSync(root)
      .filter((n) => /^vault-\d{4}-/.test(n))
      .sort()
      .reverse();
    for (const old of dirs.slice(retention))
      fs.rmSync(path.join(root, old), { recursive: true, force: true });
  }
  console.log("Verified SQLite backup and planner files: " + dest);
  console.log(
    "Keep the encryption key separately. It is intentionally not included in the backup.",
  );
} finally {
  db.close();
}
