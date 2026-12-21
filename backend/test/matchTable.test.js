import assert from "node:assert/strict";
import { test } from "node:test";
import { buildKillFeed, pickMvp, sortMatchTable } from "../src/services/matchTable.js";

test("match table sorts by total, then finish points, eliminated teams included", () => {
  const rows = [
    { name: "A", totalPts: 8, finishPts: 3, placement: 4 },
    { name: "B", totalPts: 9, finishPts: 9, placement: null },
    { name: "C", totalPts: 8, finishPts: 8, placement: null },
    { name: "D", totalPts: 0, finishPts: 0, placement: 12 },
  ];
  assert.deepEqual(sortMatchTable(rows).map((r) => r.name), ["B", "C", "A", "D"]);
});

test("on a full tie, a team still playing ranks above an eliminated team", () => {
  const rows = [
    { name: "Out", totalPts: 5, finishPts: 5, placement: 9 },
    { name: "Alive", totalPts: 5, finishPts: 5, placement: null },
  ];
  assert.deepEqual(sortMatchTable(rows).map((r) => r.name), ["Alive", "Out"]);
});

test("MVP is most kills, then most damage, and nobody without a kill", () => {
  const stats = [
    { name: "A", kills: 3, damage: 400 },
    { name: "B", kills: 3, damage: 650 },
    { name: "C", kills: 1, damage: 900 },
  ];
  assert.equal(pickMvp(stats).name, "B");
  assert.equal(pickMvp([{ kills: 0, damage: null }]), null);
});

test("kill feed is newest first and marks a team's elimination", () => {
  const alpha = { _id: "ta", name: "Alpha" };
  const bravo = { _id: "tb", name: "Bravo" };
  const teamStats = [
    { teamId: alpha, placement: null },
    { teamId: bravo, placement: 12 },
  ];
  const playerStats = [
    { playerId: { _id: "a1", ign: "Ace" }, teamId: "ta" },
    { playerId: { _id: "b1", ign: "Bee" }, teamId: "tb" },
    { playerId: { _id: "b2", ign: "Bop" }, teamId: "tb" },
  ];
  const events = [
    { _id: "e2", time: 90, killerId: null, victimId: "b2" },
    { _id: "e1", time: 30, killerId: "a1", victimId: "b1" },
  ];

  const feed = buildKillFeed({ events, knocks: [], teamStats, playerStats });

  assert.deepEqual(feed.map((e) => e._id), ["e2", "e1"]);
  assert.equal(feed[0].killer, null);
  assert.deepEqual(feed[0].teamEliminated, { team: bravo, placement: 12 });
  assert.equal(feed[1].killer.ign, "Ace");
  assert.equal(feed[1].killer.team, alpha);
  assert.equal(feed[1].teamEliminated, null);
});

test("kill feed mixes in knocks, newest first", () => {
  const alpha = { _id: "ta", name: "Alpha" };
  const bravo = { _id: "tb", name: "Bravo" };
  const teamStats = [
    { teamId: alpha, placement: null },
    { teamId: bravo, placement: null },
  ];
  const playerStats = [
    { playerId: { _id: "a1", ign: "Ace" }, teamId: "ta" },
    { playerId: { _id: "b1", ign: "Bee" }, teamId: "tb" },
    { playerId: { _id: "b2", ign: "Bop" }, teamId: "tb" },
  ];
  const knocks = [{ _id: "k1", time: 30, seq: 1, type: "knock", byPlayerId: "a1", playerId: "b1" }];
  const events = [{ _id: "e1", time: 40, seq: 2, killerId: "a1", victimId: "b1" }];

  const feed = buildKillFeed({ events, knocks, teamStats, playerStats });

  assert.deepEqual(feed.map((e) => e.type), ["kill", "knock"]);
  assert.equal(feed[1]._id, "k1");
  assert.equal(feed[1].killer.ign, "Ace");
  assert.equal(feed[1].victim.ign, "Bee");
  assert.equal(feed[1].teamEliminated, null);
});
