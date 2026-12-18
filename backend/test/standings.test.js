import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizePlayerStats } from "../src/services/playerStats.js";
import { buildStandings } from "../src/services/standings.js";

const teams = [
  { _id: "t1", name: "Alpha" },
  { _id: "t2", name: "Bravo" },
  { _id: "t3", name: "Charlie" },
];
const matches = [{ _id: "m1" }, { _id: "m2" }];
const stat = (matchId, teamId, placement, finishPts, positionPts) => ({
  matchId,
  teamId,
  placement,
  finishPts,
  positionPts,
  totalPts: finishPts + positionPts,
});

test("adds up all matches of the stage", () => {
  const stats = [
    stat("m1", "t1", 1, 8, 10),
    stat("m1", "t2", 2, 4, 6),
    stat("m2", "t2", 1, 6, 10),
    stat("m2", "t1", 3, 2, 5),
  ];
  const [first, second, third] = buildStandings({ teams, matches, stats });

  assert.deepEqual(first, {
    rank: 1,
    team: teams[1],
    matches: 2,
    wins: 1,
    finishPts: 10,
    positionPts: 16,
    totalPts: 26,
    lastFive: [2, 1],
  });
  assert.equal(second.team.name, "Alpha");
  assert.equal(second.totalPts, 25);
  assert.deepEqual(second.lastFive, [1, 3]);
  // A team with no matches still shows, with zeros.
  assert.equal(third.team.name, "Charlie");
  assert.equal(third.matches, 0);
});

test("ties go to more wins, then more finish points", () => {
  const stats = [
    stat("m1", "t1", 1, 0, 10), // 10 pts, 1 win
    stat("m1", "t2", 5, 7, 3), // 10 pts, 0 wins
    stat("m1", "t3", 6, 8, 2), // 10 pts, 0 wins, more finish
  ];
  const names = buildStandings({ teams, matches, stats }).map((r) => r.team.name);
  assert.deepEqual(names, ["Alpha", "Charlie", "Bravo"]);
});

test("ignores matches that are not in the list (e.g. live ones)", () => {
  const stats = [stat("m1", "t1", 1, 5, 10), stat("live", "t2", null, 9, 0)];
  const rows = buildStandings({ teams, matches, stats });
  assert.equal(rows.find((r) => r.team.name === "Bravo").totalPts, 0);
});

test("lastFive keeps only the 5 latest placements", () => {
  const many = [1, 2, 3, 4, 5, 6].map((n) => ({ _id: `m${n}` }));
  const stats = many.map((m, i) => stat(m._id, "t1", i + 1, 0, 0));
  const [alpha] = buildStandings({ teams: [teams[0]], matches: many, stats });
  assert.deepEqual(alpha.lastFive, [2, 3, 4, 5, 6]);
});

test("player summary: K/D and average damage", () => {
  const rows = [
    { kills: 4, alive: false, damage: 500 },
    { kills: 2, alive: true, damage: 300 },
    { kills: 3, alive: false, damage: null },
  ];
  assert.deepEqual(summarizePlayerStats(rows), {
    matches: 3,
    kills: 9,
    deaths: 2,
    kd: 4.5,
    avgDamage: 400,
  });
  assert.equal(summarizePlayerStats([{ kills: 3, alive: true, damage: null }]).kd, 3);
});
