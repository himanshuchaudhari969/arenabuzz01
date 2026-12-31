import assert from "node:assert/strict";
import { test } from "node:test";
import { isFinalStage, mergeResults, playedTournaments, summarizeTeam, teamTitles } from "../src/services/teamStats.js";
import { parseTeamStats } from "../src/utils/manageInput.js";

const totals = { until: "2026-12-20", matches: 10, points: 60, finishes: 40, wins: 1, top5: 4, avgPlacement: 8 };
const match = (startTime, placement, finishPts, totalPts) => ({ startTime, placement, finishPts, totalPts });

test("matches on the site only", () => {
  const stats = summarizeTeam([match("2026-12-21T10:00Z", 1, 5, 15), match("2026-12-21T11:00Z", 7, 2, 3)], null);
  assert.deepEqual([stats.matches, stats.points, stats.finishes, stats.wins, stats.top5], [2, 18, 7, 1, 1]);
  assert.equal(stats.avgPlacement, 4);
  assert.equal(stats.pointsPerMatch, 9);
  assert.equal(summarizeTeam([], null), null);
});

test("typed totals: only matches after their day are added", () => {
  const rows = [
    match("2026-12-20T18:29:00Z", 1, 9, 19), // 11:59 pm in India on the 20th: already in the totals
    match("2026-12-20T18:30:00Z", 2, 4, 10), // the 21st in India
    match("2026-12-22T10:00:00Z", null, 0, 0), // did not play
  ];
  const stats = summarizeTeam(rows, totals);
  assert.deepEqual([stats.matches, stats.points, stats.finishes, stats.wins, stats.top5], [11, 70, 44, 1, 5]);
  assert.equal(stats.avgPlacement, 82 / 11);
});

test("top 5 and average can cover more or fewer matches than the totals", () => {
  const rows = [match("2026-12-22T10:00:00Z", 2, 4, 10)];
  const stats = summarizeTeam(rows, { ...totals, matches: 8, placedMatches: 10 });
  assert.deepEqual([stats.matches, stats.placedMatches, stats.top5, stats.avgPlacement], [9, 11, 5, 82 / 11]);
  const input = (placedMatches) => parseTeamStats({ totals: { ...totals, placedMatches }, tournaments: [] }).totals;
  assert.equal(input(12).placedMatches, 12);
  assert.equal(input(undefined).placedMatches, null);
  assert.equal(input(9).placedMatches, 9);
  assert.throws(() => input(3), { message: "Top 5 cannot be more than matches" });
});

test("typed results add the prize to a tournament on the site, and the others as rows", () => {
  const site = [{ tournament: { _id: "t1", name: "PMGC 2026" }, stage: "Grand Finals", placement: 12, teamCount: 16, prizePool: "$3,000,000", ongoing: false }];
  const old = { name: "PMWC", stage: "Grand Finals", placement: 4, teamCount: 16, prizePool: "", prizeWon: "" };
  const rows = mergeResults(site, [{ name: "pmgc 2026", placement: 1, prizePool: "", prizeWon: "$84,000" }, old]);
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].placement, rows[0].prizePool, rows[0].prizeWon], [12, "$3,000,000", "$84,000"]);
  assert.deepEqual(rows[1].tournament, { _id: null, name: "PMWC" });
});

test("numbers per tournament: typed rows, and matches after the day of the totals", () => {
  const typed = [
    { name: "BGIS 2027", stages: "Quarter Finals", matches: 10, points: 60, finishes: 40, knocks: 30, wins: 1 },
    { name: "BGMS 2026", stages: "", matches: 100, points: 933, finishes: 476, knocks: 475, wins: 5 },
  ];
  const on = (id, name, stage, knocks, ...rest) => ({ ...match(...rest), tournament: { _id: id, name }, stage, knocks });
  const rows = [
    on("a", "Bgis 2027", "Grand Finals", 3, "2026-12-22T10:00:00Z", 1, 5, 15),
    on("b", "New Cup", "Finals", null, "2026-12-22T12:00:00Z", 4, 2, 6),
    on("c", "PMGC 2026", "Grand Finals", 1, "2026-12-12T12:00:00Z", 1, 9, 19), // already in the typed numbers
  ];
  const played = playedTournaments(rows, typed, totals);
  assert.deepEqual(played.map((row) => row.tournament.name), ["Bgis 2027", "New Cup", "BGMS 2026"]);
  assert.deepEqual(played[0], { tournament: { _id: "a", name: "Bgis 2027" }, stages: "Quarter Finals, Grand Finals", matches: 11, points: 75, finishes: 45, knocks: 33, wins: 2 });
  assert.equal(played[1].knocks, null);
  assert.equal(playedTournaments(rows).length, 3);
});

test("titles are only finals won, each once", () => {
  const achievements = [
    { place: "Champion", event: "Cup A", date: "2026-01-01" },
    { place: "2nd", event: "Cup B", date: "2026-02-01" },
    { place: "1st", event: "Cup C", date: "2026-03-01" },
  ];
  const won = (name, extra) => ({ tournament: { name }, stage: "Grand Finals", placement: 1, ongoing: false, ...extra });
  const results = [won("cup a"), won("Cup D"), won("Cup E", { stage: "Semi Finals" }), won("Cup F", { ongoing: true }), won("Cup G", { placement: 3 })];
  assert.deepEqual(teamTitles(achievements, results).map((t) => t.event), ["Cup C", "Cup A", "Cup D"]);
  assert.equal(isFinalStage("Quarter-Finals"), false);
  assert.equal(isFinalStage("Pro Grand Finals"), true);
});

test("typed team stats input is checked", () => {
  const row = { name: " PMWC ", stage: "Grand Finals", placement: 4, teamCount: 16, prizePool: "$3,000,000", prizeWon: "" };
  const parsed = parseTeamStats({ totals, tournaments: [row] });
  assert.equal(parsed.totals.until.toISOString(), "2026-12-20T00:00:00.000Z");
  assert.deepEqual(parsed.tournaments, [{ ...row, name: "PMWC", playedAs: "" }]);
  assert.equal(parseTeamStats({ tournaments: [] }).totals, null);
  const played = { name: "BGMS 2026", stages: "", matches: 100, points: 933, finishes: 476, knocks: null, wins: 5 };
  assert.deepEqual(parseTeamStats({ totals, played: [played], tournaments: [] }).played, [played]);

  const fails = (body, message) => assert.throws(() => parseTeamStats(body), { message });
  fails({ played: [played], tournaments: [] }, "Fill in the overall stats too");
  fails({ totals, played: [{ ...played, wins: 101 }], tournaments: [] }, "Wins cannot be more than matches");
  fails({ tournaments: [row, row] }, "A tournament is in the list twice");
  fails({ tournaments: [{ ...row, placement: 17 }] }, "Placement cannot be more than the number of teams");
  fails({ totals: { ...totals, wins: 5 }, tournaments: [] }, "Wins cannot be more than Top 5");
  fails({ totals: { ...totals, avgPlacement: null }, tournaments: [] }, "Average placement must be a number from 1 to 100");
});
