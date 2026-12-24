import assert from "node:assert/strict";
import { test } from "node:test";
import { stageLabel } from "../src/lib/format.js";

test("a match's stage, with its day when the stage has days", () => {
  assert.equal(stageLabel({ stage: { name: "Grand Finals" }, day: { name: "Day 1" } }), "Grand Finals · Day 1");
  assert.equal(stageLabel({ stage: { name: "League Stage" }, day: null }), "League Stage");
  assert.equal(stageLabel({ stage: null }), "");
});
