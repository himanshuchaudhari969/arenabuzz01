import assert from "node:assert/strict";
import { test } from "node:test";
import { buildKillRankings, isKillList } from "../src/services/killRanking.js";
import { MAJORS } from "../src/services/majorRanking.js";
import { rankOfPlayer } from "../src/services/playerRankingService.js";
import { parsePlayerFinal } from "../src/utils/rankingInput.js";

const majors = MAJORS.BGMI.india;
const final = (series, year, ...rows) => ({
  series,
  year,
  rows: rows.map(([name, kills, playerId = null, matches = 18]) => ({ name, kills, matches, playerId })),
});

test("kills of all finals of a year are added up, per year", () => {
  const finals = [
    final("BMSD", 2026, ["Legit", 33, "p1"], ["Mafia", 5]),
    final("BGIS", 2026, ["LEGIT", 38, "p1"], ["mafia", 33]),
    final("BGIS", 2025, ["Legit", 10, "p1"]),
  ];
  const [now, before] = buildKillRankings({ finals, players: [{ _id: "p1", photo: "x.png" }], majors });
  assert.deepEqual([now.year, before.year, before.rows[0].kills], [2026, 2025, 10]);
  assert.deepEqual(now.rows[0], {
    rank: 1,
    name: "Legit",
    player: { _id: "p1", photo: "x.png", nationality: "" },
    kills: 71,
    matches: 36,
    kd: 1.97,
    results: [{ name: "BGIS 2026", kills: 38, matches: 18 }, { name: "BMSD 2026", kills: 33, matches: 18 }],
  });
  assert.deepEqual([now.rows[1].name, now.rows[1].kills, now.rows[1].player], ["Mafia", 38, null]);
});

test("same kills: fewer matches is higher, otherwise the rank is shared", () => {
  const finals = [
    final("BGIS", 2026, ["A", 20], ["B", 40], ["D", 20]),
    final("BMPS", 2026, ["A", 20, null, 18], ["C", 1], ["D", 20]),
  ];
  const [{ rows }] = buildKillRankings({ finals, players: [], majors });
  assert.deepEqual(rows.map((row) => [row.rank, row.name]), [[1, "B"], [2, "A"], [2, "D"], [4, "C"]]);
  assert.equal(rows[0].results[1].kills, null);
});

test("two players with the same name are kept apart by their profiles", () => {
  const finals = [final("BMSD", 2026, ["Omega", 3, "p1"], ["Omega", 17, "p2"])];
  const [{ rows }] = buildKillRankings({ finals, players: [{ _id: "p1" }, { _id: "p2" }], majors });
  assert.deepEqual(rows.map((row) => row.kills), [17, 3]);
});

test("both BGMI lists go by kills, Free Fire does not", () => {
  assert.deepEqual([isKillList("BGMI", "india"), isKillList("BGMI", "global"), isKillList("FREE_FIRE", "india")], [true, true, false]);
});

test("a player has a rank only in the top 100", () => {
  const rows = Array.from({ length: 120 }, (_, i) => [`P${i}`, 200 - i, `id${i}`]);
  const [ranking] = buildKillRankings({ finals: [final("BGIS", 2026, ...rows)], players: rows.map(([, , _id]) => ({ _id })), majors });
  assert.equal(ranking.rows.length, 100);
  assert.equal(rankOfPlayer(ranking.rows, "id99"), 100);
  assert.equal(rankOfPlayer(ranking.rows, "id100"), null);
});

test("the typed rows of a final are checked", () => {
  const rows = [{ name: "Omega", kills: 3, matches: 18, ign: "OR.Omega" }, { name: "Omega", kills: 17, matches: 18, ign: "Omega" }];
  assert.equal(parsePlayerFinal({ name: " BMSD 2026 ", rows }).name, "BMSD 2026");
  assert.throws(() => parsePlayerFinal({ name: "BMSD 2026", rows: [{ name: "A", kills: 1, matches: 2 }, { name: "a", kills: 2, matches: 2 }] }), /listed twice/);
  assert.throws(() => parsePlayerFinal({ name: "BMSD 2026", rows: [{ name: "A", kills: -1 }] }), /kills/);
  assert.throws(() => parsePlayerFinal({ name: "BMSD 2026", rows: [{ name: "A", kills: 1 }] }), /matches/);
});
