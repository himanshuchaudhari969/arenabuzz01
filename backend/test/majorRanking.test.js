import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMajorRankings, MAJORS, parseMajor, placePoints } from "../src/services/majorRanking.js";
import { mergeFinals, typedFinals } from "../src/services/rankingService.js";

const majors = MAJORS.BGMI.india;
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
  for (const name of ["BGMS 2026", "CEGC 2026", "BMIC 2026", "PMGC 2026", "BGIS", "BGIS 2024", "iQOO"]) assert.equal(parseMajor(name, majors), null, name);
});

test("1st, 13th and 1st are 74 points", () => {
  const finals = [final("A", "BGIS 2026", 1), final("A", "BMPS 2026", 13), final("A", "BMSD 2026", 1)];
  const [{ year, rows }] = buildMajorRankings({ teams, finals, majors });
  assert.equal(year, 2026);
  assert.equal(rows.length, 1); // teams without points are not listed
  assert.equal(rows[0].rankScore, 74);
  assert.deepEqual(rows[0].results[1], { name: "BMPS 2026", placement: 13, points: 4 });
});

test("same score: the better places decide, equal teams share a rank", () => {
  const finals = [
    final("A", "BGIS 2026", 4), final("A", "BMPS 2026", 9), final("A", "BMSD 2026", 7), // 20 + 8 + 12 = 40
    final("B", "BGIS 2026", 1), final("B", "BMPS 2026", 13), final("B", "BMSD 2026", 16), // 35 + 4 + 1 = 40
    final("C", "BGIS 2026", 15), final("D", "BMSD 2026", 15),
  ];
  const [{ rows }] = buildMajorRankings({ teams, finals, majors });
  assert.deepEqual(rows.map((row) => [row.team.name, row.rank]), [["B", 1], ["A", 2], ["C", 3], ["D", 3]]);
});

test("a new year starts with its first finished major, and the old one stays", () => {
  const old = [final("A", "BMSD 2026", 1)];
  assert.deepEqual(buildMajorRankings({ teams, finals: old, majors }).map((r) => r.year), [2026]);
  const years = buildMajorRankings({ teams, finals: [...old, final("B", "BGIS 2027", 2)], majors });
  assert.deepEqual(years.map((r) => [r.year, r.rows[0].team.name, r.rows[0].rankScore]), [[2027, "B", 29], [2026, "A", 35]]);
});

test("typed places count only from grand finals, and never twice", () => {
  const row = (name, stage, placement) => ({ name, stage, placement });
  const team = {
    _id: "A",
    typedStats: {
      tournaments: [row("BGIS 2026", "Grand Final", 1), row("BMPS 2026", "Survival Stage", 9), row("BMSD 2026", "Last Chance", 5), row("BMSD 2026", "Grand Finals", null), row("BGMS 2026", "Grand Finals", 2)],
    },
  };
  const typed = typedFinals([team, { _id: "B" }], majors);
  assert.deepEqual(typed, [final("A", "BGIS 2026", 1)]);
  assert.deepEqual(mergeFinals([final("A", "BGIS 2026", 2)], typed), [final("A", "BGIS 2026", 2)]);
});

test("a team has its name of that year, and the link stays on today's team", () => {
  const known = [{ _id: "G", name: "Gladiators", shortName: "GDR", logo: "g.png" }, { _id: "R", name: "Gods Reign", shortName: "GR", logo: "r.png" }];
  const finals = [
    { ...final("G", "BMPS 2025", 9), playedAs: "Gods Reign" }, { ...final("G", "BMSD 2025", 5), playedAs: "Gods Reign" },
    { ...final("G", "BGIS 2026", 3), playedAs: "Old Name" }, final("G", "BMSD 2026", 2),
  ];
  const [now, before] = buildMajorRankings({ teams: known, finals, majors });
  assert.deepEqual(before.rows[0].team, { _id: "G", name: "Gods Reign", shortName: "GR", logo: "r.png", nameNow: "Gladiators" });
  assert.ok(before.rows[0].results.every((result) => !("playedAs" in result)));
  assert.equal(now.rows[0].team.name, "Gladiators");
  assert.deepEqual(now.rows[0].results.map((result) => result.playedAs), ["Old Name", undefined]);

  const [{ rows }] = buildMajorRankings({ teams: known, finals: [{ ...final("G", "BGIS 2025", 1), playedAs: "Two x Names" }], majors });
  assert.deepEqual([rows[0].team.shortName, rows[0].team.logo], ["TWOX", "g.png"]);
});

test("a typed row names the team of a major played on the site", () => {
  const typed = [{ ...final("A", "BGIS 2026", 4), playedAs: "Old A" }];
  assert.deepEqual(mergeFinals([final("A", "BGIS 2026", 2)], typed), [{ ...final("A", "BGIS 2026", 2), playedAs: "Old A" }]);
});

test("the world ranking counts both PMGO seasons, and shows only the finals of that year", () => {
  const world = MAJORS.BGMI.global;
  assert.deepEqual(parseMajor("PMGO 2026 Season 1", world), { series: "PMGO S1", year: 2026 });
  assert.deepEqual(parseMajor("pmgo 2026 s2", world), { series: "PMGO S2", year: 2026 });
  assert.equal(parseMajor("BGIS 2026", world), null);
  assert.equal(parseMajor("PMGC 2026", majors), null);

  const of = (name, placement) => ({ teamId: "A", placement, ...parseMajor(name, world) });
  const finals = [of("PMGC 2026", 16), of("PMGO 2026 Season 2", 2), of("PMGO 2026 Season 1", 1), of("PMGO 2025", 3)];
  const [now, before] = buildMajorRankings({ teams, finals, majors: world });
  assert.deepEqual(now.rows[0].results.map((r) => [r.name, r.points]), [["PMGO 2026 S1", 35], ["PMGO 2026 S2", 29], ["PMGC 2026", 1]]);
  assert.deepEqual(before.rows[0].results.map((r) => r.name), ["PMGO 2025"]);
});
