import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canFinish,
  checkKill,
  checkPlacement,
  pickLastAction,
  rebuildMatchStats,
} from "../src/services/liveRules.js";
import { setEnvValues } from "../src/scripts/envFile.js";

// Two teams of two: A (a1, a2) and B (b1, b2).
const player = (playerId, teamId, alive = true) => ({ _id: `s-${playerId}`, playerId, teamId, alive });
const team = (teamId, placement = null) => ({ _id: `s-${teamId}`, teamId, placement });

test("a kill needs a live victim and a live killer from another team", () => {
  const playerStats = [player("a1", "A"), player("a2", "A", false), player("b1", "B")];
  const kill = (killerId, victimId) => checkKill({ playerStats, killerId, victimId });

  assert.equal(kill("a1", "b1"), null);
  assert.equal(kill(null, "b1"), null); // zone death
  assert.equal(kill("a1", "a2"), "The victim is already eliminated");
  assert.equal(kill("a2", "b1"), "The killer is already eliminated");
  assert.equal(kill("b1", "a1"), null);
  assert.equal(kill("a1", "x9"), "The victim is not playing in this match");
  assert.equal(
    checkKill({ playerStats: [...playerStats, player("a3", "A")], killerId: "a3", victimId: "a1" }),
    "A player cannot kill a teammate",
  );
});

test("placement: only for a wiped team, or #1 for the last team alive", () => {
  const playerStats = [player("a1", "A"), player("b1", "B", false), player("c1", "C")];
  const teamStats = [team("A"), team("B"), team("C")];
  const place = (teamId, placement, stats = teamStats, players = playerStats) =>
    checkPlacement({ teamStats: stats, playerStats: players, teamId, placement });

  assert.equal(place("B", 3), null);
  assert.equal(place("A", 3), "This team still has players alive");
  assert.equal(place("A", 1), "Other teams are still alive");
  assert.equal(place("B", 4), "Placement must be from 1 to 3");
  assert.equal(place("B", 1.5), "Placement must be from 1 to 3");
  assert.equal(place("B", 3, [team("A"), team("B"), team("C", 3)]), "Another team is already #3");
  assert.equal(place("B", 2, [team("A"), team("B", 3), team("C")]), "This team already has a placement. Undo it first");

  const lastTeamStanding = [player("a1", "A"), player("b1", "B", false), player("c1", "C", false)];
  assert.equal(place("A", 1, teamStats, lastTeamStanding), null);
});

test("a match can finish only when every team has a placement", () => {
  assert.equal(canFinish([team("A", 1), team("B", 2)]), true);
  assert.equal(canFinish([team("A", 1), team("B")]), false);
  assert.equal(canFinish([]), false);
});

test("undo picks the action with the highest number", () => {
  assert.equal(pickLastAction({ lastEvent: null, lastPlaced: null }), null);
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastPlaced: null }), "kill");
  assert.equal(pickLastAction({ lastEvent: null, lastPlaced: { placedSeq: 2 } }), "placement");
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastPlaced: { placedSeq: 5 } }), "placement");
  assert.equal(pickLastAction({ lastEvent: { seq: 6 }, lastPlaced: { placedSeq: 5 } }), "kill");
});

test("stats are rebuilt from kill events, so an undo is just a deleted event", () => {
  const playerStats = [player("a1", "A"), player("a2", "A"), player("b1", "B"), player("b2", "B")];
  const teamStats = [team("A"), team("B", 2)];
  const pointsTable = [10, 6];
  const events = [
    { killerId: "a1", victimId: "b1" },
    { killerId: null, victimId: "b2" }, // zone
    { killerId: "a1", victimId: "a2" }, // only possible in test data
  ];

  const { players, teams } = rebuildMatchStats({ events, playerStats, teamStats, pointsTable });
  const byId = Object.fromEntries(players.map((p) => [p._id, p]));

  assert.equal(byId["s-a1"].kills, 2);
  assert.equal(byId["s-a1"].alive, true);
  assert.equal(byId["s-b1"].alive, false);
  assert.equal(byId["s-b2"].kills, 0);
  assert.deepEqual(teams, [
    { _id: "s-A", finishPts: 2, positionPts: 0, totalPts: 2 },
    { _id: "s-B", finishPts: 0, positionPts: 6, totalPts: 6 },
  ]);

  const afterUndo = rebuildMatchStats({ events: events.slice(0, 1), playerStats, teamStats, pointsTable });
  assert.equal(afterUndo.players.find((p) => p._id === "s-b2").alive, true);
  assert.equal(afterUndo.players.find((p) => p._id === "s-a1").kills, 1);
});

test("setEnvValues replaces keys and keeps other lines", () => {
  const text = "PORT=5000\r\nMONGODB_URI=secret\r\nJWT_SECRET=old\r\n";
  assert.equal(
    setEnvValues(text, { JWT_SECRET: "new", ADMIN_USERNAME: "ronak" }),
    "PORT=5000\r\nMONGODB_URI=secret\r\nJWT_SECRET=new\r\nADMIN_USERNAME=ronak\r\n",
  );
  assert.equal(setEnvValues("", { A: "1" }), "A=1\n");
});

test("hidden password input: typing, backspace, enter and Ctrl+C", async () => {
  const { applyKeys } = await import("../src/scripts/hiddenInput.js");
  assert.deepEqual(applyKeys("", "abc"), { value: "abc", done: false, cancelled: false });
  assert.deepEqual(applyKeys("abc", "\u007fd\r"), { value: "abd", done: true, cancelled: false });
  assert.deepEqual(applyKeys("ab", "\b\b\bx\n"), { value: "x", done: true, cancelled: false });
  assert.equal(applyKeys("ab", "\u0003").cancelled, true);
});

test("a hash saved by create-admin is read back correctly from .env", async () => {
  const { default: bcrypt } = await import("bcryptjs");
  const { parse } = await import("dotenv");
  const hash = bcrypt.hashSync("my$pass#word", 4);
  const text = setEnvValues("PORT=5000\n", { ADMIN_PASSWORD_HASH: `'${hash}'` });
  const parsed = parse(text);
  assert.equal(parsed.ADMIN_PASSWORD_HASH, hash);
  assert.equal(bcrypt.compareSync("my$pass#word", parsed.ADMIN_PASSWORD_HASH), true);
});
