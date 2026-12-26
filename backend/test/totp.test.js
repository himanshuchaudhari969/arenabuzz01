import assert from "node:assert/strict";
import { test } from "node:test";
import { findStep, fromBase32, setupLink, toBase32, totpCode } from "../src/utils/totp.js";

// The SHA-1 example key and codes of RFC 6238 (appendix B), cut to 6 digits.
const KEY = Buffer.from("12345678901234567890");
const at = (seconds) => Math.floor(seconds / 30);

test("codes match the examples of the standard", () => {
  const examples = [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]];
  for (const [seconds, code] of examples) assert.equal(totpCode(KEY, at(seconds)), code);
});

test("base32 is what authenticator apps expect, and reads back", () => {
  assert.equal(toBase32(KEY), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  assert.deepEqual(fromBase32("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"), KEY);
});

test("a code is good for its own 30 seconds and one step around it, to allow a slow clock", () => {
  const now = 1234567890;
  const code = (step) => totpCode(KEY, at(now) + step);
  for (const step of [-1, 0, 1]) assert.equal(findStep(KEY, code(step), now * 1000), at(now) + step);
  assert.equal(findStep(KEY, code(-2), now * 1000), null);
  assert.equal(findStep(KEY, code(2), now * 1000), null);
  assert.equal(findStep(KEY, "", now * 1000), null);
});

test("the setup link names the site and the account", () => {
  assert.equal(
    setupLink("ABC", "boss"),
    "otpauth://totp/ArenaBuzz:boss?secret=ABC&issuer=ArenaBuzz&algorithm=SHA1&digits=6&period=30",
  );
});
