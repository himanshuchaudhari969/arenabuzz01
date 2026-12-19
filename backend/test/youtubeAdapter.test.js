import assert from "node:assert/strict";
import { test } from "node:test";
import { parseKillFeed, rosterFromMatch, similarity } from "../src/adapters/youtube/killFeed.js";
import { placementsToSet } from "../src/adapters/youtube/placements.js";

// A small match as GET /api/admin/matches/:id returns it: three teams of two.
const line = (id, ign, alive = true) => ({ player: { _id: id, ign }, alive });
const row = (id, name, players, placement = null) => ({
  team: { _id: id, name, shortName: name.slice(0, 4).toUpperCase() },
  placement,
  aliveCount: players.filter((p) => p.alive).length,
  players,
});
const match = {
  table: [
    row("GOD", "GodLike", [line("g1", "Jonathan"), line("g2", "ZGOD")]),
    row("SOUL", "Soul", [line("s1", "Goblin"), line("s2", "Akop")]),
    row("TX", "Team X Spark", [line("t1", "Sarang"), line("t2", "Shadow7")]),
  ],
};
const roster = rosterFromMatch(match);

test("similarity forgives small OCR mistakes", () => {
  assert.equal(similarity("Jonathan", "Jonathan"), 1);
  assert.ok(similarity("J0nathan", "Jonathan") >= 0.9); // 0 read as o
  assert.ok(similarity("Shadow7", "Shad0w7") >= 0.9);
  assert.ok(similarity("Goblin", "Sarang") < 0.5);
});

test("roster has every player with team and alive flag", () => {
  assert.equal(roster.length, 6);
  assert.deepEqual(roster[0], { playerId: "g1", teamId: "GOD", ign: "Jonathan", alive: true });
});

test("a feed line still on screen after it was saved is skipped quietly", () => {
  const later = rosterFromMatch({
    table: [
      row("GOD", "GodLike", [line("g1", "Jonathan"), line("g2", "ZGOD")]),
      row("SOUL", "Soul", [line("s1", "Goblin", false), line("s2", "Akop")]),
    ],
  });
  assert.deepEqual(parseKillFeed(["Jonathan Goblin"], later), { kills: [], unsure: [] });
});

test("a kill by a player who is already out is unsure", () => {
  const later = rosterFromMatch({
    table: [
      row("GOD", "GodLike", [line("g1", "Jonathan", false), line("g2", "ZGOD")]),
      row("SOUL", "Soul", [line("s1", "Goblin"), line("s2", "Akop")]),
    ],
  });
  assert.deepEqual(parseKillFeed(["Jonathan Goblin"], later), { kills: [], unsure: ["Jonathan Goblin"] });
});

test("a feed line with two players gives killer then victim", () => {
  const result = parseKillFeed(["GODL Jonathan  SOUL Goblin"], roster);
  assert.deepEqual(result.kills, [{ killerId: "g1", victimId: "s1", line: "GODL Jonathan  SOUL Goblin" }]);
  assert.deepEqual(result.unsure, []);
});

test("small OCR mistakes in names still match", () => {
  const result = parseKillFeed(["TX Shad0w7 > G0DL J0nathan"], roster);
  assert.deepEqual(
    result.kills.map(({ killerId, victimId }) => ({ killerId, victimId })),
    [{ killerId: "t2", victimId: "g1" }],
  );
});

test("knock lines are ignored, because a knock is not an elimination", () => {
  const result = parseKillFeed(["Jonathan knocked out Goblin"], roster);
  assert.deepEqual(result.kills, []);
  assert.deepEqual(result.unsure, []);
});

test("lines with only one known player, or teammates, are unsure", () => {
  const result = parseKillFeed(["Jonathan  SomeRandomGuy", "Jonathan  ZGOD", "", "   "], roster);
  assert.deepEqual(result.kills, []);
  assert.deepEqual(result.unsure, ["Jonathan  SomeRandomGuy", "Jonathan  ZGOD"]);
});

test("lines with no known player are skipped quietly (scores, ads, chat)", () => {
  const result = parseKillFeed(["ALIVE 48", "SUBSCRIBE NOW"], roster);
  assert.deepEqual(result, { kills: [], unsure: [] });
});

test("the same victim in one frame is counted once", () => {
  const result = parseKillFeed(["Jonathan Goblin", "Jonathan Goblin"], roster);
  assert.equal(result.kills.length, 1);
});

test("a wiped team gets the lowest free placement", () => {
  const after = {
    table: [
      row("GOD", "GodLike", [line("g1", "Jonathan"), line("g2", "ZGOD")]),
      row("SOUL", "Soul", [line("s1", "Goblin", false), line("s2", "Akop", false)]),
      row("TX", "Team X Spark", [line("t1", "Sarang"), line("t2", "Shadow7")]),
    ],
  };
  assert.deepEqual(placementsToSet(after), [{ teamId: "SOUL", placement: 3 }]);
});

test("the last team alive gets #1 after the others are placed", () => {
  const after = {
    table: [
      row("GOD", "GodLike", [line("g1", "Jonathan"), line("g2", "ZGOD", false)]),
      row("SOUL", "Soul", [line("s1", "Goblin", false), line("s2", "Akop", false)], 3),
      row("TX", "Team X Spark", [line("t1", "Sarang", false), line("t2", "Shadow7", false)]),
    ],
  };
  assert.deepEqual(placementsToSet(after), [
    { teamId: "TX", placement: 2 },
    { teamId: "GOD", placement: 1 },
  ]);
});

test("nothing to place while several teams are alive", () => {
  assert.deepEqual(placementsToSet(match), []);
});
