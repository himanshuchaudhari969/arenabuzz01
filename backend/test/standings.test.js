import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizePlayerStats } from "../src/services/playerStats.js";
import { buildStandings, findRushChampion } from "../src/services/standings.js";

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
    penaltyPts: 0,
    totalPts: 26,
    livePts: 0,
  });
  assert.equal(second.team.name, "Alpha");
  assert.equal(second.totalPts, 25);
  // A team with no matches still shows, with zeros.
  assert.equal(third.team.name, "Charlie");
  assert.equal(third.matches, 0);
});

test("ties go to more wins, then more position points", () => {
  const stats = [
    stat("m1", "t1", 1, 0, 10), // 10 pts, 1 win
    stat("m1", "t2", 5, 7, 3), // 10 pts, 0 wins, more position
    stat("m1", "t3", 6, 8, 2), // 10 pts, 0 wins
  ];
  const names = buildStandings({ teams, matches, stats }).map((r) => r.team.name);
  assert.deepEqual(names, ["Alpha", "Bravo", "Charlie"]);
});

test("ignores matches that are not in the list (e.g. live ones)", () => {
  const stats = [stat("m1", "t1", 1, 5, 10), stat("live", "t2", null, 9, 0)];
  const rows = buildStandings({ teams, matches, stats });
  assert.equal(rows.find((r) => r.team.name === "Bravo").totalPts, 0);
});

test("a live match adds its points now, but not matches or wins", () => {
  const stats = [
    stat("m1", "t1", 1, 8, 10), // Alpha 18 after match 1
    stat("m1", "t2", 2, 4, 6), // Bravo 10
    stat("live", "t2", null, 9, 0), // Bravo +9 so far in the live match
    stat("live", "t1", 16, 0, 0), // Alpha wiped out last, no points
  ];
  const rows = buildStandings({ teams, matches, stats, liveMatchIds: ["live"] });
  const bravo = rows.find((r) => r.team.name === "Bravo");

  assert.equal(rows[0].team.name, "Bravo"); // 19 beats Alpha's 18
  assert.equal(bravo.totalPts, 19);
  assert.equal(bravo.finishPts, 13);
  assert.equal(bravo.livePts, 9);
  assert.equal(bravo.matches, 1);
  const alpha = rows.find((r) => r.team.name === "Alpha");
  assert.equal(alpha.livePts, 0);
  assert.equal(alpha.wins, 1);
});

test("a live match's winner gets no win until the match is finished", () => {
  const stats = [stat("live", "t3", 1, 5, 10)];
  const charlie = buildStandings({ teams, matches, stats, liveMatchIds: ["live"] }).find(
    (r) => r.team.name === "Charlie",
  );
  assert.equal(charlie.totalPts, 15);
  assert.equal(charlie.wins, 0);
  assert.equal(charlie.matches, 0);
});

test("player summary: totals, averages, MVPs and the best match", () => {
  const rows = [
    { matchId: "m1", kills: 4, alive: false, damage: 500, knocks: 3 },
    { matchId: "m2", kills: 2, alive: true, damage: 300, knocks: 6 },
    { matchId: "m3", kills: 4, alive: false, damage: null, knocks: 5 },
  ];
  assert.deepEqual(summarizePlayerStats(rows, { mvpMatchIds: new Set(["m1", "other"]) }), {
    matches: 3,
    kills: 10,
    killsPerMatch: 10 / 3,
    knocks: 14,
    knocksPerMatch: 14 / 3,
    deaths: 2,
    deathsPerMatch: 2 / 3,
    mvps: 1,
    best: { kills: 4, knocks: 5 }, // most kills; the same kills → more knocks
    kd: 5,
    avgDamage: 400,
  });
  assert.equal(summarizePlayerStats([{ kills: 3, alive: true, damage: null }]).kd, 3);
});

test("player summary: knocks count only the matches where they were entered", () => {
  const entered = { kills: 1, alive: true, knocks: 4 };
  const notEntered = { kills: 1, alive: true, knocks: null };
  assert.equal(summarizePlayerStats([entered, notEntered]).knocksPerMatch, 4);
  const none = summarizePlayerStats([notEntered]);
  assert.equal(none.knocks, null);
  assert.equal(none.knocksPerMatch, null);
  assert.deepEqual(none.best, { kills: 1, knocks: null });
});

test("player summary without matches has no averages and no best match", () => {
  const empty = summarizePlayerStats([]);
  assert.equal(empty.matches, 0);
  assert.equal(empty.killsPerMatch, null);
  assert.equal(empty.best, null);
});

test("Champion Rush: the first win after reaching the points makes the champion, even with fewer points", () => {
  const three = [{ _id: "m1" }, { _id: "m2" }, { _id: "m3" }];
  const stats = [
    stat("m1", "t1", 1, 5, 12), // Alpha 17
    stat("m1", "t2", 2, 20, 9), // Bravo 29: reached 20
    stat("m2", "t1", 1, 1, 12), // Alpha wins but had only 17 before: 30, reached now
    stat("m2", "t2", 2, 10, 9), // Bravo 48
    stat("m3", "t1", 1, 0, 12), // Alpha wins again: champion with 42
    stat("m3", "t2", 2, 9, 9), // Bravo 66
  ];
  const first = findRushChampion({ stats: stats.slice(0, 4), threshold: 20 });
  assert.equal(first.championId, null);
  assert.deepEqual([...first.reached].sort(), ["t1", "t2"]);
  assert.equal(findRushChampion({ stats, threshold: 20 }).championId, "t1");

  const rows = buildStandings({ teams, matches: three, stats, championRush: 20 });
  assert.deepEqual(rows.map((r) => [r.rank, r.team.name, r.totalPts, r.rushReached, r.rushChampion]), [
    [1, "Alpha", 42, true, true],
    [2, "Bravo", 66, true, false],
    [3, "Charlie", 0, false, false],
  ]);
  assert.equal(buildStandings({ teams, matches: three, stats })[0].team.name, "Bravo"); // rush off
});

test("a penalty lowers the total; a match with no result does not count as played", () => {
  const stats = [
    { ...stat("m1", "t1", 2, 5, 9), penaltyPts: 15, totalPts: -1 },
    stat("m1", "t2", null, 0, 0),
  ];
  const rows = buildStandings({ teams, matches, stats });
  const by = (name) => rows.find((r) => r.team.name === name);
  assert.deepEqual([by("Alpha").penaltyPts, by("Alpha").totalPts, by("Alpha").matches], [15, -1, 1]);
  assert.equal(by("Bravo").matches, 0);
});
