import assert from "node:assert/strict";
import { test } from "node:test";
import { decideClick, modeAfter } from "../src/components/admin/liveClick.js";

// What one click on a player button does in the admin live control.
const click = (mode, selection, status, playerId = "b1", teamId = "B") =>
  decideClick({ mode, selection, status, playerId, teamId });
const a1 = { playerId: "a1", teamId: "A" };

test("kill mode: first click picks an alive killer", () => {
  assert.deepEqual(click("kill", null, "alive"), { type: "select", playerId: "b1", teamId: "B" });
  assert.deepEqual(click("kill", null, "knocked"), { type: "error", message: "A knocked player cannot be the killer" });
  assert.deepEqual(click("kill", null, "down"), { type: "error", message: "This player is eliminated" });
  assert.deepEqual(click("kill", null, "out"), { type: "error", message: "This player is eliminated" });
});

test("kill mode: second click on an enemy records the kill", () => {
  assert.deepEqual(click("kill", a1, "knocked"), { type: "kill", killerId: "a1", victimId: "b1" });
  assert.deepEqual(click("kill", a1, "alive"), { type: "kill", killerId: "a1", victimId: "b1" });
  assert.deepEqual(click("kill", a1, "alive", "a1", "A"), { type: "clear" });
  assert.deepEqual(click("kill", a1, "alive", "a2", "A"), { type: "select", playerId: "a2", teamId: "A" });
  assert.deepEqual(click("kill", { zone: true }, "knocked"), { type: "kill", killerId: null, victimId: "b1" });
});

test("knock mode: knocker then victim; a click on a knocked player revives", () => {
  assert.deepEqual(click("knock", null, "knocked"), { type: "revive", playerId: "b1" });
  assert.deepEqual(click("knock", null, "alive"), { type: "select", playerId: "b1", teamId: "B" });
  assert.deepEqual(click("knock", a1, "alive"), { type: "knock", knockerId: "a1", victimId: "b1" });
  assert.deepEqual(click("knock", a1, "knocked"), { type: "error", message: "Only a player who is alive can be knocked" });
  assert.deepEqual(click("knock", a1, "alive", "a1", "A"), { type: "clear" });
});

test("recall mode: only a dark grey player", () => {
  assert.deepEqual(click("recall", null, "down"), { type: "recall", playerId: "b1" });
  assert.deepEqual(click("recall", null, "alive"), { type: "error", message: "Only a dark grey player can come back" });
  assert.deepEqual(click("recall", null, "out"), { type: "error", message: "Only a dark grey player can come back" });
});

test("after a knock, revive or recall the control goes back to kill mode", () => {
  assert.equal(modeAfter("knock", "knock"), "kill");
  assert.equal(modeAfter("knock", "revive"), "kill");
  assert.equal(modeAfter("recall", "recall"), "kill");
  assert.equal(modeAfter("knock", "select"), "knock");
  assert.equal(modeAfter("knock", "clear"), "knock");
  assert.equal(modeAfter("knock", "error"), "knock");
  assert.equal(modeAfter("kill", "kill"), "kill");
});

test("Free Fire: one click on a dark grey player brings them back, unless a killer is picked", () => {
  const ff = (mode, selection, status) =>
    decideClick({ mode, selection, status, playerId: "b1", teamId: "B", oneClickRecall: true });
  assert.deepEqual(ff("kill", null, "down"), { type: "recall", playerId: "b1" });
  assert.deepEqual(ff("knock", null, "down"), { type: "recall", playerId: "b1" });
  assert.deepEqual(ff("kill", a1, "down"), { type: "error", message: "This player is eliminated" });
  assert.deepEqual(ff("kill", { zone: true }, "down"), { type: "error", message: "This player is eliminated" });
  assert.deepEqual(ff("kill", null, "out"), { type: "error", message: "This player is eliminated" });
});

test("Free Fire: one click on a red player gets them up (self revive), also with Revive off", () => {
  const ff = (mode, selection, status) =>
    decideClick({ mode, selection, status, playerId: "b1", teamId: "B", oneClickRevive: true });
  assert.deepEqual(ff("kill", null, "knocked"), { type: "revive", playerId: "b1" });
  assert.deepEqual(ff("knock", null, "knocked"), { type: "revive", playerId: "b1" });
  assert.deepEqual(ff("kill", a1, "knocked"), { type: "kill", killerId: "a1", victimId: "b1" });
  assert.deepEqual(ff("kill", { zone: true }, "knocked"), { type: "kill", killerId: null, victimId: "b1" });
  assert.deepEqual(ff("kill", null, "down"), { type: "error", message: "This player is eliminated" });
});
