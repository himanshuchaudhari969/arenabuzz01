import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canFinish,
  checkKill,
  checkKnock,
  checkPlacement,
  checkRecall,
  checkRevive,
  creditedKiller,
  pickLastAction,
  rebuildMatchStats,
  statusOf,
  victimLife,
} from "../src/services/liveRules.js";
import { gameRules } from "../src/services/gameRules.js";
import { setEnvValues } from "../src/scripts/envFile.js";

// Players carry one of four states: alive, knocked, down (can be recalled), out.
const IN_GAME = new Set(["alive", "knocked"]);
const player = (playerId, teamId, status = "alive", recalled = false) => ({
  _id: `s-${playerId}`,
  playerId,
  teamId,
  status,
  alive: IN_GAME.has(status),
  recalled,
});
const team = (teamId, placement = null) => ({ _id: `s-${teamId}`, teamId, placement });

test("statusOf reads old rows from the alive flag", () => {
  assert.equal(statusOf({ alive: true }), "alive");
  assert.equal(statusOf({ alive: false }), "out");
  assert.equal(statusOf({ alive: true, status: "knocked" }), "knocked");
  assert.equal(victimLife({}), 1);
  assert.equal(victimLife({ recalled: true }), 2);
  assert.equal(victimLife({ recalled: true, recalls: 0 }), 2);
  assert.equal(victimLife({ recalled: true, recalls: 3 }), 4);
});

test("a kill needs a live victim and a live killer from another team", () => {
  const playerStats = [player("a1", "A"), player("a2", "A", "out"), player("b1", "B")];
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

test("kill: victim alive or knocked, killer alive, other team", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked"), player("b1", "B"), player("b2", "B", "down")];
  const kill = (killerId, victimId) => checkKill({ playerStats: stats, killerId, victimId });
  assert.equal(kill("b1", "a2"), null); // finishing a knocked player
  assert.equal(kill("a2", "b1"), "A knocked player cannot be the killer");
  assert.equal(kill("a1", "b2"), "The victim is already eliminated");
  assert.equal(kill(null, "a2"), null);
});

test("finishing a knocked player: the knocker's team gets the kill to the knocker", () => {
  // a1 knocked b1. a2 is a1's teammate, c1 is on a third team.
  const stats = [
    player("a1", "A", "knocked"),
    player("a2", "A"),
    player("a3", "A", "out"),
    player("b1", "B", "knocked"),
    player("b2", "B"),
    player("c1", "C"),
    player("c2", "C", "knocked"),
  ];
  const credit = (killerId) => creditedKiller({ playerStats: stats, knockerId: "a1", killerId, victimId: "b1" });
  const check = (killerId) => checkKill({ playerStats: stats, knockerId: "a1", killerId, victimId: "b1" });

  assert.equal(credit("a2"), "a1"); // a teammate finished: the knocker gets it
  assert.equal(credit(null), "a1"); // bled out or team wiped
  assert.equal(credit("a1"), "a1");
  assert.equal(credit("c1"), "c1"); // a third team finished: the finisher gets it

  assert.equal(check("a1"), null); // the knocker may be knocked or dead
  assert.equal(checkKill({ playerStats: stats, knockerId: "a3", killerId: "a3", victimId: "b1" }), null);
  assert.equal(check("a2"), null);
  assert.equal(check("c2"), "A knocked player cannot be the killer");
  assert.equal(check(null), null);

  // Not knocked: nothing changes.
  assert.equal(creditedKiller({ playerStats: stats, knockerId: null, killerId: "c1", victimId: "b2" }), "c1");
  assert.equal(creditedKiller({ playerStats: stats, knockerId: null, killerId: null, victimId: "b2" }), null);
});

test("knock: two players of different teams, both alive", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked"), player("b1", "B"), player("b2", "B", "out")];
  const knock = (knockerId, victimId) => checkKnock({ playerStats: stats, knockerId, victimId });
  assert.equal(knock("a1", "b1"), null);
  assert.equal(knock("a1", "a2"), "Only a player who is alive can be knocked");
  assert.equal(knock("a1", "b2"), "Only a player who is alive can be knocked");
  assert.equal(knock("a2", "b1"), "The knocker must be alive");
  assert.equal(knock("b1", "x9"), "The victim is not playing in this match");
  assert.equal(knock("x9", "b1"), "The knocker is not playing in this match");
  assert.equal(
    checkKnock({ playerStats: [...stats, player("a3", "A")], knockerId: "a3", victimId: "a1" }),
    "A player cannot knock a teammate",
  );
});

test("revive needs a knocked player", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked")];
  assert.equal(checkRevive({ playerStats: stats, playerId: "a2" }), null);
  assert.equal(checkRevive({ playerStats: stats, playerId: "a1" }), "Only a knocked player can be revived");
  assert.equal(checkRevive({ playerStats: stats, playerId: "x9" }), "This player is not playing in this match");
});

test("recall: switch on, a down player, an alive teammate", () => {
  const stats = [player("a1", "A"), player("a2", "A", "down"), player("b1", "B", "knocked"), player("b2", "B", "down")];
  const recall = (playerId, recallEnabled = true) => checkRecall({ playerStats: stats, playerId, recallEnabled });
  assert.equal(recall("a2"), null);
  assert.equal(recall("a2", false), "Recall is off for this match");
  assert.equal(recall("a1"), "This player cannot be recalled");
  assert.equal(recall("b2"), "A teammate must be alive to recall");
  assert.equal(recall("x9"), "This player is not playing in this match");
});

test("placement: only for a wiped team, or #1 for the last team alive", () => {
  const playerStats = [player("a1", "A"), player("b1", "B", "out"), player("c1", "C")];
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

  const lastTeamStanding = [player("a1", "A"), player("b1", "B", "out"), player("c1", "C", "out")];
  assert.equal(place("A", 1, teamStats, lastTeamStanding), null);
});

test("a match can finish only when every team has a placement", () => {
  assert.equal(canFinish([team("A", 1), team("B", 2)]), true);
  assert.equal(canFinish([team("A", 1), team("B")]), false);
  assert.equal(canFinish([]), false);
});

test("undo picks the highest action number of kills, status events and placements", () => {
  assert.equal(pickLastAction({ lastEvent: null, lastStatus: null, lastPlaced: null }), null);
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastStatus: null, lastPlaced: null }), "kill");
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastStatus: null, lastPlaced: { placedSeq: 5 } }), "placement");
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastStatus: { seq: 5 }, lastPlaced: null }), "status");
  assert.equal(pickLastAction({ lastEvent: { seq: 6 }, lastStatus: { seq: 5 }, lastPlaced: { placedSeq: 2 } }), "kill");
  assert.equal(pickLastAction({ lastEvent: null, lastStatus: { seq: 1 }, lastPlaced: { placedSeq: 3 } }), "placement");
});

test("stats are rebuilt from kill events, so an undo is just a deleted event", () => {
  const playerStats = [player("a1", "A"), player("a2", "A"), player("b1", "B"), player("b2", "B")];
  const teamStats = [team("A"), team("B", 2)];
  const pointsTable = [10, 6];
  const events = [
    { killerId: "a1", victimId: "b1", seq: 1 },
    { killerId: null, victimId: "b2", seq: 2 }, // zone
    { killerId: "a1", victimId: "a2", seq: 3 }, // only possible in test data
  ];
  const rebuild = (kills) =>
    rebuildMatchStats({ events: kills, statusEvents: [], playerStats, teamStats, pointsTable, recallEnabled: false });

  const { players, teams } = rebuild(events);
  const byId = Object.fromEntries(players.map((p) => [p._id, p]));

  assert.equal(byId["s-a1"].kills, 2);
  assert.equal(byId["s-a1"].alive, true);
  assert.equal(byId["s-b1"].alive, false);
  assert.equal(byId["s-b1"].status, "out");
  assert.equal(byId["s-b2"].kills, 0);
  assert.deepEqual(teams, [
    { _id: "s-A", finishPts: 2, positionPts: 0, totalPts: 2 },
    { _id: "s-B", finishPts: 0, positionPts: 6, totalPts: 6 },
  ]);

  const afterUndo = rebuild(events.slice(0, 1));
  assert.equal(afterUndo.players.find((p) => p._id === "s-b2").alive, true);
  assert.equal(afterUndo.players.find((p) => p._id === "s-a1").kills, 1);
});

test("replay: knock, kill, recall and wipe give the four states", () => {
  const playerStats = [player("a1", "A"), player("a2", "A"), player("b1", "B"), player("b2", "B")];
  const teamStats = [team("A"), team("B")];
  const knock = { type: "knock", byPlayerId: "a1", playerId: "b1", seq: 1 };
  const kill = { killerId: "a1", victimId: "b1", seq: 2 };
  const recall = { type: "recall", playerId: "b1", seq: 3 };
  const secondKill = { killerId: "a2", victimId: "b1", seq: 4 };
  const wipe = { killerId: "a1", victimId: "b2", seq: 5 };
  const revive = { type: "revive", playerId: "b1", seq: 6 };

  const run = (events, statusEvents, recallEnabled = true) => {
    const { players, teams } = rebuildMatchStats({
      events,
      statusEvents,
      playerStats,
      teamStats,
      pointsTable: [10, 6],
      recallEnabled,
    });
    return { by: Object.fromEntries(players.map((p) => [p._id.slice(2), p])), teams };
  };

  let { by, teams } = run([kill], [knock]);
  assert.equal(by.b1.status, "down");
  assert.equal(by.b1.alive, false);
  assert.equal(by.b2.status, "alive");
  assert.equal(by.a1.kills, 1);
  assert.equal(teams.find((t) => t._id === "s-A").finishPts, 1);

  ({ by } = run([kill], [knock, recall]));
  assert.equal(by.b1.status, "alive");
  assert.equal(by.b1.recalled, true);
  assert.equal(by.a1.kills, 1); // the kill stays with the killer

  ({ by } = run([kill, secondKill], [knock, recall]));
  assert.equal(by.b1.status, "out"); // recall already used
  assert.equal(by.a2.kills, 1);

  // Recall switched off, then on again.
  assert.equal(run([kill], [knock], false).by.b1.status, "out");
  assert.equal(run([kill], [knock], true).by.b1.status, "down");

  // Team wiped: nobody can recall, so everyone is out.
  ({ by } = run([kill, wipe], [knock]));
  assert.equal(by.b1.status, "out");
  assert.equal(by.b2.status, "out");
  assert.equal(by.b2.alive, false);

  ({ by } = run([], [knock]));
  assert.equal(by.b1.status, "knocked");
  assert.equal(by.b1.alive, true);
  assert.equal(run([], [knock, revive]).by.b1.status, "alive");

  // Undo of the recall: back to down, same kills.
  ({ by } = run([kill], [knock]));
  assert.equal(by.b1.status, "down");
  assert.equal(by.b1.recalled, false);
  assert.equal(by.a1.kills, 1);
});

test("Free Fire: a player can come back any number of times while a teammate is alive", () => {
  const { maxRecalls, recallByDefault, words } = gameRules("FREE_FIRE");
  assert.equal(recallByDefault, true);
  assert.equal(gameRules("BGMI").recallByDefault, false);
  assert.equal(gameRules("BGMI").maxRecalls, 1);

  const playerStats = [player("a1", "A"), player("b1", "B"), player("b2", "B")];
  const teamStats = [team("A"), team("B")];
  const kills = [1, 3, 5].map((seq) => ({ killerId: "a1", victimId: "b1", seq }));
  const revives = [2, 4].map((seq) => ({ type: "recall", playerId: "b1", seq }));
  const run = (events, limit = maxRecalls) => {
    const { players } = rebuildMatchStats({
      events, statusEvents: revives, playerStats, teamStats, pointsTable: [12], recallEnabled: true, maxRecalls: limit,
    });
    return Object.fromEntries(players.map((p) => [p._id.slice(2), p]));
  };

  let by = run(kills);
  assert.equal(by.b1.status, "down"); // dead for the third time, can still come back
  assert.equal(by.b1.recalls, 2);
  assert.equal(by.b1.recalled, true);
  assert.equal(victimLife(by.b1), 3);
  assert.equal(by.a1.kills, 3); // every kill counts
  assert.equal(run(kills, 1).b1.status, "out"); // the same match in BGMI

  by = run([...kills, { killerId: "a1", victimId: "b2", seq: 6 }]);
  assert.equal(by.b1.status, "out"); // the last teammate died: nobody can come back
  assert.equal(by.b2.status, "out");

  const stats = [player("b1", "B", "down"), player("b2", "B", "knocked")];
  const revive = (recallEnabled) => checkRecall({ playerStats: stats, playerId: "b1", recallEnabled, words });
  assert.equal(revive(true), "A teammate must be alive to revive");
  assert.equal(revive(false), "Revive is off for this match");
});

test("Free Fire self revive: the last player, knocked, gets up alone and can revive teammates", () => {
  const { maxRecalls } = gameRules("FREE_FIRE");
  const playerStats = [player("a1", "A"), player("b1", "B"), player("b2", "B")];
  const teamStats = [team("A"), team("B")];
  const events = [{ killerId: "a1", victimId: "b1", seq: 1 }];
  const knock = { type: "knock", byPlayerId: "a1", playerId: "b2", seq: 2 };
  const selfRevive = { type: "revive", playerId: "b2", seq: 3 };
  const run = (kills, statusEvents) =>
    rebuildMatchStats({
      events: kills, statusEvents, playerStats, teamStats, pointsTable: [12, 9], recallEnabled: true, maxRecalls,
    }).players.map((p, index) => ({ ...p, playerId: playerStats[index].playerId }));
  const statusById = (players) => Object.fromEntries(players.map((p) => [p.playerId, p.status]));

  // Knocked, not finished: the team is still in the game and gets no placement yet.
  let players = run(events, [knock]);
  assert.deepEqual(statusById(players), { a1: "alive", b1: "down", b2: "knocked" });
  assert.equal(checkPlacement({ teamStats, playerStats: players, teamId: "B", placement: 2 }), "This team still has players alive");
  assert.equal(checkRevive({ playerStats: players, playerId: "b2" }), null);
  assert.equal(checkRevive({ playerStats: players, playerId: "b1" }), "Only a knocked player can be revived"); // finished: a teammate only

  // Up again: now b2 can bring b1 back.
  players = run(events, [knock, selfRevive]);
  assert.equal(statusById(players).b2, "alive");
  assert.equal(checkRecall({ playerStats: players, playerId: "b1", recallEnabled: true }), null);

  // Finished before using it: the team is wiped.
  players = run([...events, { killerId: "a1", victimId: "b2", seq: 3 }], [knock]);
  assert.deepEqual(statusById(players), { a1: "alive", b1: "out", b2: "out" });
  assert.equal(checkPlacement({ teamStats, playerStats: players, teamId: "B", placement: 2 }), null);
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

test("after the match ends: can-recall shows as eliminated, a knocked winner as alive", async () => {
  const { finalStatus } = await import("../src/services/liveRules.js");
  assert.equal(finalStatus({ status: "down" }, true), "out");
  assert.equal(finalStatus({ status: "knocked" }, true), "alive");
  assert.equal(finalStatus({ status: "alive" }, true), "alive");
  assert.equal(finalStatus({ status: "out" }, true), "out");
  // while the match is live nothing changes
  assert.equal(finalStatus({ status: "down" }, false), "down");
  assert.equal(finalStatus({ status: "knocked" }, false), "knocked");
});
