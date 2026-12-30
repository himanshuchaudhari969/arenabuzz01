import assert from "node:assert/strict";
import { test } from "node:test";
import { searchRows } from "../src/lib/rankingSearch.js";

const rows = [
  { rank: 1, name: "Team 8Bit", shortName: "8BIT" },
  { rank: 2, name: "Team SouL", shortName: "SOUL" },
  { rank: 3, name: "GodLike Esports", shortName: "GODL" },
  { rank: 4, name: "NS.Guizão", shortName: null },
];
const ranks = (search) => searchRows(rows, search, (row) => [row.name, row.shortName]).map((row) => row.rank);

test("an empty search shows every row", () => {
  assert.deepEqual(ranks(""), [1, 2, 3, 4]);
  assert.deepEqual(ranks("  . "), [1, 2, 3, 4]);
});

test("finds by part of the name, whatever the capitals and spaces", () => {
  assert.deepEqual(ranks("8bit"), [1]);
  assert.deepEqual(ranks("TEAM"), [1, 2]);
  assert.deepEqual(ranks("teamsoul"), [2]);
});

test("finds by short name, and ignores dots and accents", () => {
  assert.deepEqual(ranks("godl"), [3]);
  assert.deepEqual(ranks("ns guizao"), [4]);
});

test("nothing found", () => assert.deepEqual(ranks("zzz"), []));
