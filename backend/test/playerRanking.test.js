import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPlayerRanking } from "../src/services/playerRanking.js";
import { parsePlayerRankingBase } from "../src/utils/rankingInput.js";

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

test("a linked player's matches are added; the score stays", () => {
  const [row] = buildPlayerRanking({
    baseRows: [base("Shubh", "p1", 0.12)],
    players: [{ _id: "p1", ign: "8BIT.Shubh" }],
    played: [
      { playerId: "p1", kills: 4, alive: true, mvp: true },
      { playerId: "p1", kills: 0, alive: false, mvp: false },
      { playerId: "p2", kills: 9, alive: false, mvp: false },
    ],
  });
  assert.deepEqual([row.matches, row.finishes, row.mvps, row.score], [40, 60, 1, 0.12]);
  assert.equal(row.kd, 1.67); // 60 finishes / (35 + 1) deaths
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
