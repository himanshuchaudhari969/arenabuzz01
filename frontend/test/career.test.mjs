import assert from "node:assert/strict";
import { test } from "node:test";
import { durationLabel, periodLabel, teamHistory } from "../src/lib/career.js";

const team = (id) => ({ _id: id, name: id });
const entry = (id, from, to = null) => ({ team: team(id), from, to });

test("team history: current team first, then the latest", () => {
  const history = teamHistory([
    entry("Wolves", "2022-01-01", "2023-03-01"),
    entry("Falcons", null),
    entry("Titans", "2023-03-01", "2025-07-01"),
  ]);
  assert.deepEqual(history.map((e) => e.team.name), ["Falcons", "Titans", "Wolves"]);
});

test("team history: the same team twice in a row is one entry", () => {
  const history = teamHistory([
    entry("Apex", "2026-07-01"),
    entry("Apex", "2026-05-01", "2026-07-01"),
    entry("GodLike", "2021-07-01", "2026-05-01"),
  ]);
  assert.deepEqual(history.map((e) => [e.team.name, e.from, e.to]), [
    ["Apex", "2026-05-01", null],
    ["GodLike", "2021-07-01", "2026-05-01"],
  ]);
});

test("team history: leaving and coming back later stays two entries", () => {
  const history = teamHistory([
    entry("A", "2025-01-01"),
    entry("B", "2024-01-01", "2025-01-01"),
    entry("A", "2023-01-01", "2024-01-01"),
  ]);
  assert.equal(history.length, 3);
});

test("time in a team", () => {
  assert.equal(durationLabel("2025-07-01", "2026-12-27"), "1 year 5 months");
  assert.equal(durationLabel("2023-01-01", "2025-01-01"), "2 years");
  assert.equal(durationLabel("2026-05-10", "2026-07-09"), "1 month");
  assert.equal(durationLabel("2026-12-20", "2026-12-27"), "Less than a month");
});

test("period of a team: an unknown joining date is not guessed", () => {
  assert.equal(periodLabel(entry("A", "2025-07-01")), "Jul 2025 – Present");
  assert.equal(periodLabel(entry("A", "2023-03-01", "2025-07-01")), "Mar 2023 – Jul 2025");
  assert.equal(periodLabel(entry("A", null)), "");
  assert.equal(periodLabel(entry("A", null, "2026-12-27")), "Until Dec 2026");
});
