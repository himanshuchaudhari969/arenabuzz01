import assert from "node:assert/strict";
import { test } from "node:test";
import { STATUS_BADGE, barStatuses, lineStatus } from "../src/lib/playerStatus.js";

// Four player states on the live site: alive, knocked, down (can be recalled), out.

test("old player lines (no status) are read from the alive flag", () => {
  assert.equal(lineStatus({ alive: false }), "out");
  assert.equal(lineStatus({ alive: true }), "alive");
  assert.equal(lineStatus({ alive: true, status: "down" }), "down");
});

test("bars are sorted alive, knocked, down, out and padded to 4", () => {
  assert.deepEqual(
    barStatuses([{ status: "out" }, { status: "alive" }, { status: "knocked" }, { status: "down" }]),
    ["alive", "knocked", "down", "out"],
  );
  assert.deepEqual(barStatuses([{ alive: true }, { alive: false }]), ["alive", "out", "out", "out"]);
  assert.equal(barStatuses(Array.from({ length: 5 }, () => ({ status: "alive" }))).length, 5);
});

test("badge text for every state", () => {
  assert.deepEqual(STATUS_BADGE, {
    alive: "Alive",
    knocked: "Knocked",
    down: "Eliminated · can be recalled",
    out: "Eliminated",
  });
});

test("the bar legend leaves out 'Can recall' when Recall is off for the match", async () => {
  const { legendStatuses } = await import("../src/lib/playerStatus.js");
  assert.deepEqual(legendStatuses(true), ["alive", "knocked", "down", "out"]);
  assert.deepEqual(legendStatuses(false), ["alive", "knocked", "out"]);
});
