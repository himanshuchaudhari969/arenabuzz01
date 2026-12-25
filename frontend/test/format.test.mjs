import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDuration, siteName } from "../src/lib/format.js";

test("video length, with hours only when there are any", () => {
  assert.equal(formatDuration(252), "4:12");
  assert.equal(formatDuration(3600), "1:00:00");
  assert.equal(formatDuration(25398), "7:03:18");
});

test("the site a news link leads to", () => {
  assert.equal(siteName("https://www.sportskeeda.com/bgmi/news"), "sportskeeda.com");
  assert.equal(siteName("/images/a.webp"), "");
  assert.equal(siteName(""), "");
  assert.equal(siteName(undefined), "");
});
