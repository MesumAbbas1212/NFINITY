import crypto from "node:crypto";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buffer) {
  let bits = 0,
    value = 0,
    out = "";
  for (const b of buffer) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += alphabet[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(s) {
  let bits = 0,
    value = 0,
    out = [];
  for (const c of s.toUpperCase().replace(/=+$/, "")) {
    const n = alphabet.indexOf(c);
    if (n < 0) throw new Error("Invalid secret");
    value = (value << 5) | n;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
export function totp(secret, time = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30000)));
  const h = crypto
    .createHmac("sha1", base32Decode(secret))
    .update(counter)
    .digest();
  const o = h[h.length - 1] & 15;
  return ((h.readUInt32BE(o) & 0x7fffffff) % 1000000)
    .toString()
    .padStart(6, "0");
}
export function verifyTotp(secret, code) {
  if (!/^\d{6}$/.test(String(code))) return false;
  return [-1, 0, 1].some((n) =>
    crypto.timingSafeEqual(
      Buffer.from(totp(secret, Date.now() + n * 30000)),
      Buffer.from(String(code)),
    ),
  );
}
export function hash(s) {
  return crypto.createHash("sha256").update(s).digest("hex");
}
