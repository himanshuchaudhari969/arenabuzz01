import assert from "node:assert/strict";
import { test } from "node:test";
import { playerGameUpdates } from "../src/scripts/playerGameUpdates.js";

test("playerGameUpdates fills gameId only where it is missing and the team is known", () => {
  const updates = playerGameUpdates(
    [
      { _id: "p1", teamId: "t1" },
      { _id: "p2", teamId: "t2", gameId: "g9" },
      { _id: "p3", teamId: null },
    ],
    [{ _id: "t1", gameId: "g1" }],
  );
  assert.deepEqual(
    updates.map((u) => ({ playerId: String(u.playerId), gameId: String(u.gameId) })),
    [{ playerId: "p1", gameId: "g1" }],
  );
});
