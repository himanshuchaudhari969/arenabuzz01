import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { calendarsOf } from "../src/lib/calendars.js";

test("BGMI has a calendar for 2027 and 2026, newest first; Free Fire has none yet", () => {
  assert.deepEqual(calendarsOf("bgmi").map((calendar) => calendar.year), [2027, 2026]);
  assert.deepEqual(calendarsOf("free-fire"), []);
});

test("every calendar is a PDF that is really in public/", () => {
  for (const { file } of calendarsOf("bgmi")) {
    const start = readFileSync(new URL(`../public${file}`, import.meta.url)).subarray(0, 5).toString();
    assert.equal(start, "%PDF-", file);
  }
});
