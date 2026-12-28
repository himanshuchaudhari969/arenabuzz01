import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAverage, formatDuration, siteName } from "../src/lib/format.js";

test("video length, with hours only when there are any", () => {
  assert.equal(formatDuration(252), "4:12");
  assert.equal(formatDuration(3600), "1:00:00");
  assert.equal(formatDuration(25398), "7:03:18");
});

test("averages are rounded once, to the decimals shown", () => {
  assert.equal(formatAverage(444 / 465, 1), "1.0"); // 0.9548: rounding to 0.95 first would show 0.9
  assert.equal(formatAverage(441 / 465, 1), "0.9");
  assert.equal(formatAverage(19 / 40, 2), "0.48");
  assert.equal(formatAverage(2, 2), "2.00");
});

test("the site a news link leads to", () => {
  assert.equal(siteName("https://www.sportskeeda.com/bgmi/news"), "sportskeeda.com");
  assert.equal(siteName("/images/a.webp"), "");
  assert.equal(siteName(""), "");
  assert.equal(siteName(undefined), "");
});
