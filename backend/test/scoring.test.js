import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateTeamPoints } from "../src/services/scoring.js";

const pointsTable = [10, 6, 5, 4, 3, 2, 1, 1];

test("winner gets finish points plus 1st place points", () => {
  assert.deepEqual(calculateTeamPoints({ kills: 12, placement: 1, pointsTable }), {
    finishPts: 12,
    positionPts: 10,
    totalPts: 22,
  });
});

test("a team that is still playing has no position points", () => {
  assert.deepEqual(calculateTeamPoints({ kills: 7, placement: null, pointsTable }), {
    finishPts: 7,
    positionPts: 0,
    totalPts: 7,
  });
});

test("8th place gets 1 point, 9th and below get 0", () => {
  const positionPts = (placement) =>
    calculateTeamPoints({ kills: 0, placement, pointsTable }).positionPts;
  assert.equal(positionPts(8), 1);
  assert.equal(positionPts(9), 0);
  assert.equal(positionPts(12), 0);
});

test("uses the points table of the tournament", () => {
  const result = calculateTeamPoints({ kills: 0, placement: 2, pointsTable: [12, 9] });
  assert.equal(result.positionPts, 9);
});
