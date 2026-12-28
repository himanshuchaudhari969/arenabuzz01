import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeOverall, summarizePlayerStats, summarizeTypedStats } from "../src/services/playerStats.js";
import { parseTypedStats } from "../src/utils/manageInput.js";

const first = { name: "Cup A", matches: 55, kills: 67, knocks: 69, deaths: 49, mvps: 1 };
const second = { name: "Cup B", matches: 42, kills: 48, knocks: 55, deaths: 36, mvps: 0 };
const typed = { tournaments: [first, second], bestKills: 9, bestKnocks: 9 };

test("typed tournaments: averages and overall totals", () => {
  const row = summarizeTypedStats(first);
  assert.equal(row.killsPerMatch, 67 / 55);
  assert.equal(row.knocksPerMatch, 69 / 55);

  const all = summarizeOverall([], typed);
  assert.deepEqual([all.matches, all.kills, all.knocks, all.deaths, all.mvps], [97, 115, 124, 85, 1]);
  assert.deepEqual(all.best, { kills: 9, knocks: 9 });
});

test("typed numbers are added to the matches on the site", () => {
  const rows = [
    { matchId: "m1", kills: 10, knocks: null, damage: 500, alive: true },
    { matchId: "m2", kills: 1, knocks: 3, damage: null, alive: false },
  ];
  const mvpMatchIds = new Set(["m1"]);
  const all = summarizeOverall(rows, { ...typed, tournaments: [{ ...second, knocks: null }] }, { mvpMatchIds });
  assert.deepEqual([all.matches, all.kills, all.knocks, all.knocksPerMatch, all.deaths, all.mvps], [44, 59, 3, 3, 37, 1]);
  assert.deepEqual(all.best, { kills: 10, knocks: null });
  assert.equal(all.avgDamage, 500);
});

test("without typed numbers nothing changes, and an unknown best stays unknown", () => {
  assert.deepEqual(summarizeOverall([], undefined), summarizePlayerStats([]));
  assert.equal(summarizeOverall([], { tournaments: [first], bestKills: null }).best, null);
});

test("typed stats input is checked", () => {
  assert.deepEqual(parseTypedStats(typed), typed);
  const blank = parseTypedStats({ tournaments: [{ ...first, knocks: null, mvps: null }] });
  assert.deepEqual(blank, { tournaments: [{ ...first, knocks: null, mvps: 0 }], bestKills: null, bestKnocks: null });
  const bad = (body, pattern) => assert.throws(() => parseTypedStats(body), pattern);
  bad({}, /list of at most 50/);
  bad({ tournaments: [{ ...first, matches: 0 }] }, /Matches must be a whole number of at least 1/);
  bad({ tournaments: [{ ...first, kills: "67" }] }, /Finishes must be/);
  bad({ tournaments: [{ ...first, mvps: 56 }] }, /MVP cannot be more/);
  bad({ tournaments: [first, first] }, /twice/);
  bad({ tournaments: [first], bestKnocks: 9 }, /needs its finishes/);
});
