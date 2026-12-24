import assert from "node:assert/strict";
import { test } from "node:test";
import { searchPlayers, typoDistance } from "../src/services/playerSearch.js";

const ns = { name: "Nongshim RedForce", shortName: "NS" };
const a7 = { name: "Alpha7 Esports", shortName: "A7" };
const soul = { name: "Team SouL", shortName: "SOUL" };
const players = [
  { ign: "NS.XZY", realName: "Kim Jun-ha", team: ns },
  { ign: "NS.HYUNBIN", realName: "", team: ns },
  { ign: "A7.Guizão", realName: "", team: a7 },
  { ign: "SOUL.Goblin", realName: "", team: soul },
  { ign: "ULF.Soulless", realName: "", team: { name: "ULF Esports", shortName: "ULF" } },
  { ign: "Loner", realName: "", team: null },
];
const find = (search) => searchPlayers(players, search).map((p) => p.ign);

test("finds by name, whatever the capitals, dots, spaces or accents", () => {
  for (const search of ["xzy", "NS.XZY", "ns xzy", "nsxzy", " XZY "]) assert.deepEqual(find(search), ["NS.XZY"], search);
  assert.deepEqual(find("guizao"), ["A7.Guizão"]);
  assert.deepEqual(find("gobl"), ["SOUL.Goblin"]);
  assert.deepEqual(find("loner"), ["Loner"]);
});

test("finds by real name and by team", () => {
  assert.deepEqual(find("jun-ha"), ["NS.XZY"]);
  assert.deepEqual(find("nongshim"), ["NS.HYUNBIN", "NS.XZY"]);
  assert.deepEqual(find("ns"), ["NS.HYUNBIN", "NS.XZY"]);
});

test("a small typo still finds the player, when nothing matches as typed", () => {
  for (const search of ["xyz", "ns xyz", "ns.xyz", "nsxyz"]) assert.deepEqual(find(search), ["NS.XZY"], search);
  const similar = [{ ign: "AG.XZZ", team: null }, players[0]];
  assert.deepEqual(searchPlayers(similar, "xyz").map((p) => p.ign), ["NS.XZY", "AG.XZZ"]);
  assert.deepEqual(find("goblen"), ["SOUL.Goblin"]);
  assert.deepEqual(find("hyunbim"), ["NS.HYUNBIN"]);
});

test("a team tag brings that team's players first", () => {
  assert.deepEqual(find("soul"), ["SOUL.Goblin", "ULF.Soulless"]);
});

test("nothing close gives nothing, and symbols only never match", () => {
  assert.deepEqual(find("jonathan"), []);
  assert.deepEqual(find("zz"), []);
  assert.deepEqual(find("..."), []);
});

test("typo distance counts a swap of two neighbours as one", () => {
  assert.equal(typoDistance("xyz", "xzy"), 1);
  assert.equal(typoDistance("goblin", "goblin"), 0);
  assert.equal(typoDistance("abc", ""), 3);
});
