import assert from "node:assert/strict";
import { test } from "node:test";
import { buildKillRankings, isKillList } from "../src/services/killRanking.js";
import { MAJORS } from "../src/services/majorRanking.js";
import { parsePlayerFinal } from "../src/utils/rankingInput.js";

const majors = MAJORS.BGMI.india;
const final = (series, year, ...rows) => ({
  series,
  year,
  rows: rows.map(([name, kills, playerId = null]) => ({ name, kills, playerId })),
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
    results: [{ name: "BGIS 2026", kills: 38 }, { name: "BMSD 2026", kills: 33 }],
  });
  assert.deepEqual([now.rows[1].name, now.rows[1].kills, now.rows[1].player], ["Mafia", 38, null]);
});

test("same kills: fewer finals is higher, otherwise the rank is shared", () => {
  const finals = [
    final("BGIS", 2026, ["A", 20], ["B", 40], ["D", 20]),
    final("BMPS", 2026, ["A", 20], ["C", 1], ["D", 20]),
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

test("only the BGMI list goes by kills", () => {
  assert.deepEqual([isKillList("BGMI", "india"), isKillList("BGMI", "global"), isKillList("FREE_FIRE", "india")], [true, false, false]);
});

test("the typed rows of a final are checked", () => {
  const rows = [{ name: "Omega", kills: 3, ign: "OR.Omega" }, { name: "Omega", kills: 17, ign: "Omega" }];
  assert.equal(parsePlayerFinal({ name: " BMSD 2026 ", rows }).name, "BMSD 2026");
  assert.throws(() => parsePlayerFinal({ name: "BMSD 2026", rows: [{ name: "A", kills: 1 }, { name: "a", kills: 2 }] }), /listed twice/);
  assert.throws(() => parsePlayerFinal({ name: "BMSD 2026", rows: [{ name: "A", kills: -1 }] }), /kills/);
});
