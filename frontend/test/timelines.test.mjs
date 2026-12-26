import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "../src/lib/games.js";
import { timelinesOf } from "../src/lib/timelines.js";

test("BGMI has two timelines, Free Fire has none yet", () => {
  assert.equal(timelinesOf("bgmi").length, 2);
  assert.deepEqual(timelinesOf("free-fire"), []);
});

test("every timeline is a PDF that is really in public/", () => {
  for (const { file } of GAMES.flatMap((game) => timelinesOf(game.slug))) {
    const start = readFileSync(new URL(`../public${file}`, import.meta.url)).subarray(0, 5).toString();
    assert.equal(start, "%PDF-", file);
  }
});
