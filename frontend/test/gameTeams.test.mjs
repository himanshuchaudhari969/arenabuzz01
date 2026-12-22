import assert from "node:assert/strict";
import { test } from "node:test";
import { teamsForGame } from "../src/lib/gameTeams.js";

test("no teams while nothing is loaded, even before the game is known", () => {
  // The player page asks for its game's teams before the player (and so the game) has loaded.
  assert.equal(teamsForGame(null, undefined), null);
  assert.equal(teamsForGame(null, "BGMI"), null);
});

test("the loaded teams only for the game they were loaded for", () => {
  const loaded = { game: "BGMI", teams: [{ _id: "t1" }] };
  assert.deepEqual(teamsForGame(loaded, "BGMI"), [{ _id: "t1" }]);
  assert.equal(teamsForGame(loaded, "FREE_FIRE"), null);
});
