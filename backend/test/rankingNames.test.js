import assert from "node:assert/strict";
import { test } from "node:test";
import { mayBeSamePlayer, rankingQuestions } from "../src/services/rankingNames.js";

test("names that fit without the team tag, capitals, extra letters or one typo", () => {
  for (const [name, ign] of [["Harsh", "8BIT.Harsh"], ["Yash", "UNS.Yash18"], ["OMEGAAAAA", "OR.Omega"], ["Zereff", "TKM.zeref"], ["JD", "LEFP.JD"]]) {
    assert.ok(mayBeSamePlayer(name, ign), `${name} ${ign}`);
  }
  for (const [name, ign] of [["JD", "X.JDOP"], ["Max", "X.Maxx"], ["Ninnjuu", "UNS.Ninja"], ["Dragon", "LSDE.Monster"]]) {
    assert.ok(!mayBeSamePlayer(name, ign), `${name} ${ign}`);
  }
});

test("asks only about rows and players that are not linked, and never again after a no", () => {
  const players = [{ _id: "p1", ign: "A.Harsh" }, { _id: "p2", ign: "B.Harsh" }, { _id: "p3", ign: "C.Shubh" }, { _id: "p4", ign: "D.Kratos" }];
  const row = (name, playerId = null, notPlayerIds) => ({ name, matches: 5, finishes: 6, playerId, notPlayerIds });
  const asked = (rows) => rankingQuestions(rows, players).map((q) => `${q.name}>${q.player.ign}`);
  assert.deepEqual(asked([row("Harsh"), row("Shubh", "p3"), row("Shubh")]), ["Harsh>A.Harsh", "Harsh>B.Harsh"]);
  assert.deepEqual(asked([row("Harsh", null, ["p1"])]), ["Harsh>B.Harsh"]);
  // The linked player was deleted from the site: the row can be linked again.
  assert.deepEqual(asked([row("Kratos", "gone")]), ["Kratos>D.Kratos"]);
});
