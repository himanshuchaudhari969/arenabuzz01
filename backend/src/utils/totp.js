import crypto from "node:crypto";

// The 6-digit codes of Google Authenticator and similar apps (TOTP, RFC 6238):
// the server and the phone share a secret and both turn "secret + current half minute" into a code.

const STEP_SECONDS = 30;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function toBase32(buffer) {
  const bits = [...buffer].map((byte) => byte.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{1,5}/g).map((five) => ALPHABET[parseInt(five.padEnd(5, "0"), 2)]).join("");
}

export function fromBase32(text) {
  const bits = [...text].map((char) => ALPHABET.indexOf(char).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
}

// step = how many half minutes have passed since 1970.
export function totpCode(key, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = hash.at(-1) & 0x0f;
  const number = (hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(number).padStart(6, "0");
}

// The step a typed code belongs to, or null if it is wrong. One step either way is allowed for slow clocks.
export function findStep(key, code, now = Date.now()) {
  const current = Math.floor(now / 1000 / STEP_SECONDS);
  const typed = Buffer.from(code);
  for (const step of [current, current - 1, current + 1]) {
    const right = Buffer.from(totpCode(key, step));
    if (typed.length === right.length && crypto.timingSafeEqual(typed, right)) return step;
  }
  return null;
}

// What the QR code holds.
export function setupLink(secret, username) {
  const account = encodeURIComponent(username);
  return `otpauth://totp/ArenaBuzz:${account}?secret=${secret}&issuer=ArenaBuzz&algorithm=SHA1&digits=6&period=${STEP_SECONDS}`;
}
