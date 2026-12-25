import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFinalResult, finalResultRows } from "../src/services/finalResult.js";
import { parseFinalResult } from "../src/utils/tournamentInput.js";

const A = "64b00000000000000000000a";
const B = "64b00000000000000000000b";
const C = "64b00000000000000000000c";
const row = (teamId, placement, finishPts = 0) => ({ teamId, placement, finishPts });

test("a full result with every team once is accepted", () => {
  assert.equal(checkFinalResult({ teams: [row(A, 2), row(B, 1)], teamIds: [A, B] }), null);
});

test("missing, extra and repeated teams are refused", () => {
  assert.match(checkFinalResult({ teams: [row(A, 1)], teamIds: [A, B] }), /Every team/);
  assert.match(checkFinalResult({ teams: [row(A, 1), row(C, 2)], teamIds: [A, B] }), /does not play/);
  assert.match(checkFinalResult({ teams: [row(A, 1), row(A, 2)], teamIds: [A, B] }), /twice/);
});

test("repeated placements and placements past the last team are refused", () => {
  assert.match(checkFinalResult({ teams: [row(A, 1), row(B, 1)], teamIds: [A, B] }), /same placement/);
  assert.match(checkFinalResult({ teams: [row(A, 1), row(B, 3)], teamIds: [A, B] }), /from 1 to 2/);
});

test("points come from the kills and the tournament's points table", () => {
  const rows = finalResultRows({
    matchId: "m",
    teams: [row(A, 2, 13), row(B, 1, 6), row(C, 3, 5)],
    pointsTable: [10, 6],
    source: "admin",
  });
  assert.deepEqual(rows.map((r) => [r.finishPts, r.positionPts, r.totalPts]), [[13, 6, 19], [6, 10, 16], [5, 0, 5]]);
});

test("the request body is checked", () => {
  const teams = [row(A, 1, 4), row(B, 2, 0)];
  assert.deepEqual(parseFinalResult({ teams }), { teams: teams.map((t) => ({ ...t, penaltyPts: 0 })), startTime: null, map: null });
  assert.equal(parseFinalResult({ teams, map: " Solara " }).map, "Solara");
  assert.throws(() => parseFinalResult({ teams, map: "" }), /map/);
  const { startTime } = parseFinalResult({ teams, startTime: "2026-12-11T12:30:00.000Z" });
  assert.equal(startTime.toISOString(), "2026-12-11T12:30:00.000Z");
  assert.throws(() => parseFinalResult({}), /teams must be/);
  assert.throws(() => parseFinalResult({ teams: [row(A, 0), row(B, 1)] }), /placement/);
  assert.throws(() => parseFinalResult({ teams: [row(A, 1, -1), row(B, 2)] }), /finishPts/);
});

test("a team can have no result: its place stays empty", () => {
  const teams = [row(A, 1, 4), row(B, null), row(C, 3)];
  assert.equal(checkFinalResult({ teams, teamIds: [A, B, C] }), null);
  assert.match(checkFinalResult({ teams: [row(A, 1), row(B, null, 2)], teamIds: [A, B] }), /cannot have kills/);
  assert.match(checkFinalResult({ teams: [row(A, null), row(B, 2)], teamIds: [A, B] }), /must be 1st/);
  assert.equal(parseFinalResult({ teams }).teams[1].placement, null);
});

test("a penalty is taken off the total, also below 0", () => {
  const [penalized] = finalResultRows({
    matchId: "m",
    teams: [{ ...row(A, 2, 5), penaltyPts: 15 }],
    pointsTable: [12, 9],
    source: "admin",
  });
  assert.deepEqual([penalized.finishPts, penalized.positionPts, penalized.penaltyPts, penalized.totalPts], [5, 9, 15, -1]);
});
