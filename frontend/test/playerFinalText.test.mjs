import assert from "node:assert/strict";
import { test } from "node:test";
import { finalToText, textToFinal } from "../src/lib/playerFinalText.js";

test("a final goes to text and back", () => {
  const rows = [{ name: "Legit", kills: 38, ign: "SOUL.LEGIT" }, { name: "Apollo", kills: 0, ign: "" }];
  assert.equal(finalToText(rows), "Legit, 38, SOUL.LEGIT\nApollo, 0");
  assert.deepEqual(textToFinal(`\n${finalToText(rows)}\n\n`), rows);
});

test("a line that is not complete is named", () => {
  assert.throws(() => textToFinal("Legit, 38\nPain"), /Line 2/);
  assert.throws(() => textToFinal("Legit, many"), /Line 1/);
  assert.throws(() => textToFinal("Legit, 38, SOUL.LEGIT, 4"), /Line 1/);
});
