import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMajorRankings, MAJORS, parseMajor, placePoints } from "../src/services/majorRanking.js";
import { mergeFinals, typedFinals } from "../src/services/rankingService.js";

const majors = MAJORS.BGMI;
const teams = ["A", "B", "C", "D"].map((name) => ({ _id: name, name }));
const final = (teamId, name, placement) => ({ teamId, placement, ...parseMajor(name, majors) });

test("points of a place in the grand final", () => {
  const points = Array.from({ length: 16 }, (_, i) => placePoints(i + 1));
  assert.deepEqual(points, [35, 29, 24, 20, 17, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.equal(placePoints(17), 0);
});

test("only the majors count, by year", () => {
  assert.deepEqual(parseMajor("BGIS 2026", majors), { series: "BGIS", year: 2026 });
  assert.deepEqual(parseMajor(" bmsd 2027 ", majors), { series: "BMSD", year: 2027 });
  for (const name of ["BGMS 2026", "CEGC 2026", "PMGC 2026", "BGIS", "BGIS 2025", "iQOO"]) assert.equal(parseMajor(name, majors), null, name);
});

test("the owner's example: 1st, 13th, 1st and 12th are 79 points", () => {
  const finals = [final("A", "BGIS 2026", 1), final("A", "BMPS 2026", 13), final("A", "BMSD 2026", 1), final("A", "BMIC 2026", 12)];
  const [{ year, rows }] = buildMajorRankings({ teams, finals, majors });
  assert.equal(year, 2026);
  assert.equal(rows.length, 1); // teams without points are not listed
  assert.equal(rows[0].rankScore, 79);
  assert.deepEqual(rows[0].results[1], { series: "BMPS", placement: 13, points: 4 });
});

test("same score: the better places decide, equal teams share a rank", () => {
  const finals = [
    final("A", "BMPS 2026", 11), final("A", "BMSD 2026", 3), final("A", "BMIC 2026", 9), // 6 + 24 + 8 = 38
    final("B", "BGIS 2026", 3), final("B", "BMPS 2026", 6), // 24 + 14 = 38
    final("C", "BGIS 2026", 16), final("D", "BMSD 2026", 16),
  ];
  const [{ rows }] = buildMajorRankings({ teams, finals, majors });
  assert.deepEqual(rows.map((row) => [row.team.name, row.rank]), [["B", 1], ["A", 2], ["C", 3], ["D", 3]]);
});

test("a new year starts with its first finished major, and the old one stays", () => {
  const old = [final("A", "BMIC 2026", 1)];
  assert.deepEqual(buildMajorRankings({ teams, finals: old, majors }).map((r) => r.year), [2026]);
  const years = buildMajorRankings({ teams, finals: [...old, final("B", "BGIS 2027", 2)], majors });
  assert.deepEqual(years.map((r) => [r.year, r.rows[0].team.name, r.rows[0].rankScore]), [[2027, "B", 29], [2026, "A", 35]]);
});

test("typed places count only from grand finals, and never twice", () => {
  const row = (name, stage, placement) => ({ name, stage, placement });
  const team = {
    _id: "A",
    typedStats: {
      tournaments: [row("BGIS 2026", "Grand Final", 1), row("BMPS 2026", "Survival Stage", 9), row("BMSD 2026", "Last Chance", 5), row("BMIC 2026", "Finals", null), row("BGMS 2026", "Grand Finals", 2)],
    },
  };
  const typed = typedFinals([team, { _id: "B" }], majors);
  assert.deepEqual(typed, [final("A", "BGIS 2026", 1)]);
  assert.deepEqual(mergeFinals([final("A", "BGIS 2026", 2)], typed), [final("A", "BGIS 2026", 2)]);
});
