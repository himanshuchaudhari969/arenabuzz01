import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRanking, isIndian, isInternational, stageContribution, stageWeight } from "../src/services/ranking.js";
import { sumByStage } from "../src/services/rankingService.js";
import { parseRankingBase } from "../src/utils/rankingInput.js";

const team = (id, name = id) => ({ _id: id, name });

test("stage weights go by the stage's name", () => {
  const weights = {
    Finals: 1.6,
    "Grand Finals": 1.6,
    "Semi Finals": 1,
    "Semi-Final": 1,
    "Quarter Finals": 1,
    "Qualifiers Week 3": 0.4,
    "Qualifier Finals": 0.4,
    "League Stage": 1,
  };
  for (const [name, weight] of Object.entries(weights)) assert.equal(stageWeight(name), weight, name);
});

// The owner's example: four stages of one team, score 11.54.
const EXAMPLE = [
  { stage: "Finals", matches: 18, points: 144, wins: 3, contribution: 254.4 },
  { stage: "Grand Finals", matches: 18, points: 141, wins: 2, contribution: 241.6 },
  { stage: "Qualifiers Week 3", matches: 3, points: 19, wins: 0, contribution: 7.6 },
  { stage: "Semi Finals", matches: 16, points: 121, wins: 2, contribution: 131 },
];

test("contribution = weight x (points + 5 per win); score = contributions / matches", () => {
  for (const row of EXAMPLE) {
    const value = stageContribution({ ...row, weight: stageWeight(row.stage) });
    assert.equal(Number(value.toFixed(1)), row.contribution, row.stage);
  }
  const played = EXAMPLE.map(({ contribution, ...row }) => ({ teamId: "a", ...row }));
  const [row] = buildRanking({ teams: [team("a")], baseRows: [], played });
  assert.deepEqual([row.rank, row.matches, row.points, row.wins, row.score], [1, 55, 425, 7, 11.54]);
  assert.deepEqual(row.stages.map((s) => s.contribution), [254.4, 241.6, 7.6, 131]);
});

test("without new matches the typed score stays as it is; new matches are added to it", () => {
  const baseRows = [
    { teamId: "a", matches: 39, points: 242, wins: 3, score: 10.27 },
    { teamId: "b", matches: 55, points: 405, wins: 3, score: 10.1 },
  ];
  const teams = [team("b"), team("a")];
  const before = buildRanking({ teams, baseRows, played: [] });
  assert.deepEqual(before.map((r) => [r.rank, r.team._id, r.score]), [[1, "a", 10.27], [2, "b", 10.1]]);

  const played = [{ teamId: "b", stage: "Grand Finals", matches: 5, points: 80, wins: 2 }];
  const after = buildRanking({ teams, baseRows, played });
  // (55 x 10.1 + 1.6 x (80 + 10)) / 60
  assert.deepEqual([after[0].team._id, after[0].score, after[0].matches], ["b", 11.66, 60]);
});

test("a team with too few matches comes last, without a rank", () => {
  const baseRows = [
    { teamId: "a", matches: 9, points: 200, wins: 5, score: 30 },
    { teamId: "b", matches: 10, points: 20, wins: 0, score: 2 },
  ];
  const rows = buildRanking({ teams: [team("a"), team("b")], baseRows, played: [] });
  assert.deepEqual(rows.map((r) => [r.rank, r.team._id]), [[1, "b"], [null, "a"]]);
});

test("a stage without any match played does not put a team on the list", () => {
  const played = [{ teamId: "a", stage: "Finals", matches: 0, points: 0, wins: 0 }];
  assert.deepEqual(buildRanking({ teams: [team("a")], baseRows: [], played }), []);
});

test("only teams from India belong to the Indian ranking", () => {
  assert.ok(isIndian({ country: " india" }));
  assert.ok(!isIndian({ country: "Brazil" }));
  assert.ok(!isIndian({}));
});

test("a tournament is international with at least one foreign team", () => {
  const foreign = new Set(["dplus"]);
  assert.ok(isInternational({ teamIds: ["soul", "dplus"] }, foreign));
  assert.ok(!isInternational({ teamIds: ["soul", "godlike"] }, foreign));
  assert.ok(!isInternational({ teamIds: [] }, foreign));
});

test("match rows add up per team and stage; no result adds no match", () => {
  const stageOf = new Map([["m1", "Semi Finals"], ["m2", "Semi Finals"], ["m3", "Finals"]]);
  const stats = [
    { matchId: "m1", teamId: "a", placement: 1, totalPts: 18 },
    { matchId: "m2", teamId: "a", placement: null, totalPts: 0 },
    { matchId: "m3", teamId: "a", placement: 4, totalPts: 7 },
  ];
  assert.deepEqual(sumByStage(stats, stageOf), [
    { teamId: "a", stage: "Semi Finals", matches: 1, wins: 1, points: 18 },
    { teamId: "a", stage: "Finals", matches: 1, wins: 0, points: 7 },
  ]);
});

test("the admin's ranking form is checked", () => {
  const row = { teamId: "a".repeat(24), matches: 55, wins: 7, points: 425, score: 11.54 };
  assert.deepEqual(parseRankingBase({ rows: [row] }), { rows: [row], restart: false });
  assert.throws(() => parseRankingBase({}), /rows must be a list/);
  assert.throws(() => parseRankingBase({ rows: [row, row] }), /listed twice/);
  assert.throws(() => parseRankingBase({ rows: [{ ...row, wins: 56 }] }), /wins must be/);
  assert.throws(() => parseRankingBase({ rows: [{ ...row, score: "11" }] }), /score must be/);
  assert.throws(() => parseRankingBase({ rows: [row], restart: "yes" }), /restart must be/);
});
