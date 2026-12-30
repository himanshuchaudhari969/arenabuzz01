import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPlayerRanking, matchContribution } from "../src/services/playerRanking.js";
import { parsePlayerRankingBase, parseRankingAnswer } from "../src/utils/rankingInput.js";

const base = (name, playerId, score, extra = {}) => ({ name, playerId, matches: 38, finishes: 56, kd: 1.6, mvps: 0, score, ...extra });

test("without new matches the typed numbers are shown, equal scores in the typed order", () => {
  const { 0: first, 1: second, 2: third } = buildPlayerRanking({
    baseRows: [base("A", null, 0.12), base("B", null, 0.12), base("C", null, 0.16)],
    players: [],
    played: [],
  });
  assert.deepEqual([first.name, second.name, third.name], ["C", "A", "B"]);
  assert.deepEqual([second.rank, second.matches, second.finishes, second.kd, second.player], [2, 38, 56, 1.6, null]);
});

test("finals count more and an MVP is worth 10 finishes", () => {
  assert.equal(matchContribution({ stage: "Grand Finals", kills: 5, mvp: true }), 1.2); // 1.6 x 15 / 20
  assert.equal(matchContribution({ stage: "Semi Finals", kills: 5, mvp: false }), 0.25);
  assert.equal(matchContribution({ stage: "Qualifiers Week 1", kills: 5, mvp: false }), 0.1);
});

test("a linked player's matches are added to the numbers and the score", () => {
  const [row] = buildPlayerRanking({
    baseRows: [base("Shubh", "p1", 0.12)],
    players: [{ _id: "p1", ign: "8BIT.Shubh" }],
    played: [
      { playerId: "p1", stage: "Finals", kills: 4, alive: true, mvp: true },
      { playerId: "p1", stage: "Finals", kills: 0, alive: false, mvp: false },
      { playerId: "p2", stage: "Finals", kills: 9, alive: false, mvp: false },
    ],
  });
  assert.deepEqual([row.matches, row.finishes, row.mvps], [40, 60, 1]);
  assert.equal(row.kd, 1.67); // 60 finishes / (35 + 1) deaths
  assert.equal(row.score, 0.142); // (0.12 x 38 + 1.6 x 14 / 20) / 40
});

test("a new player joins after 10 matches; only the top 100 are listed", () => {
  const played = (playerId, count) =>
    Array.from({ length: count }, () => ({ playerId, stage: "Finals", kills: 3, alive: false, mvp: false }));
  const players = [{ _id: "p1", ign: "A.New" }, { _id: "p2", ign: "A.TooFew" }];
  const rows = buildPlayerRanking({
    baseRows: Array.from({ length: 100 }, (_, i) => base(`T${i}`, null, 0.05)),
    players,
    played: [...played("p1", 10), ...played("p2", 9)],
  });
  assert.equal(rows.length, 100);
  assert.deepEqual([rows[0].name, rows[0].matches, rows[0].kd, rows[0].score], ["A.New", 10, 3, 0.24]);
  assert.ok(!rows.some((row) => row.name === "A.TooFew"));
  assert.equal(rows[99].name, "T98");
});

test("a player whose profile was deleted stays, without a link", () => {
  const [row] = buildPlayerRanking({ baseRows: [base("Gone", "p9", 0.1)], players: [], played: [] });
  assert.equal(row.player, null);
});

test("the admin's rows are checked", () => {
  const row = { name: " Shubh ", matches: 38, finishes: 56, kd: 1.6, mvps: 0, score: 0.12, ign: "8BIT.Shubh" };
  assert.deepEqual(parsePlayerRankingBase({ rows: [row] }).rows[0], { ...row, name: "Shubh" });
  const { ign, ...unlinked } = row;
  assert.equal(parsePlayerRankingBase({ rows: [unlinked, unlinked] }).rows[1].ign, "");
  assert.throws(() => parsePlayerRankingBase({ rows: [row, row] }), /8BIT.Shubh is listed twice/);
  assert.throws(() => parsePlayerRankingBase({ rows: [{ ...row, mvps: 39 }] }), /Shubh: MVP/);
  assert.throws(() => parsePlayerRankingBase({ rows: [{ ...row, kd: "1.6" }] }), /Shubh: K\/D/);
  assert.throws(() => parsePlayerRankingBase({}), /rows must be a list/);
});

test("the answer to a ranking question is checked", () => {
  const answer = { name: "Harsh", playerId: "a".repeat(24), same: true };
  assert.deepEqual(parseRankingAnswer(answer), answer);
  assert.throws(() => parseRankingAnswer({ ...answer, same: "yes" }), /same must be true or false/);
  assert.throws(() => parseRankingAnswer({ ...answer, playerId: "x" }), /playerId is not a valid id/);
});
