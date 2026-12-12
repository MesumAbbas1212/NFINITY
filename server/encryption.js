import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
// Only reversible secrets are encrypted here. Passwords and sessions use hashes.
const dir = path.resolve(process.env.DATA_DIR || "data");
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
let keyHex = process.env.DATA_ENCRYPTION_KEY;
if (!keyHex) {
  const keyFile = path.join(dir, ".encryption-key");
  if (fs.existsSync(keyFile)) keyHex = fs.readFileSync(keyFile, "utf8").trim();
  else {
    keyHex = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(keyFile, keyHex + "\n", { mode: 0o600, flag: "wx" });
  }
}
if (!/^[a-f0-9]{64}$/i.test(keyHex))
  throw new Error(
    "DATA_ENCRYPTION_KEY must be a 64-character hexadecimal key.",
  );
const key = Buffer.from(keyHex, "hex");
export function encryptSecret(value) {
  if (!value) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(value), "utf8"),
    cipher.final(),
  ]);
  return (
    "enc:v1:" +
    Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64")
  );
}
export function decryptSecret(value) {
  if (!value) return null;
  if (!value.startsWith("enc:v1:")) return value;
  const b = Buffer.from(value.slice(7), "base64");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    b.subarray(0, 12),
  );
  decipher.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([
    decipher.update(b.subarray(28)),
    decipher.final(),
  ]).toString("utf8");
}
