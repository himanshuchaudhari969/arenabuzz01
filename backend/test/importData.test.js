import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { finalResultRows } from "../src/services/finalResult.js";
import { buildStandings } from "../src/services/standings.js";

// The tournament files in backend/data/ are typed from public results, so check them.
const dir = new URL("../data/", import.meta.url);
const files = (await readdir(dir)).filter((name) => name.endsWith(".json"));
const load = async (name) => JSON.parse(await readFile(new URL(name, dir), "utf8"));

for (const file of files) {
  test(`${file}: every match has known teams and each placement at most once`, async () => {
    const data = await load(file);
    const codes = new Set(data.teams.map((team) => team.code));
    for (const session of data.sessions) {
      for (const [index, match] of session.matches.entries()) {
        const where = `${session.stage} ${session.day ?? ""} match ${index + 1}`;
        const placements = Object.values(match.results).map(([placement]) => placement).filter(Boolean);
        assert.ok(Object.keys(match.results).every((code) => codes.has(code)), where);
        assert.equal(new Set(placements).size, placements.length, where);
        assert.ok(placements.includes(1), where);
      }
    }
  });
}

const standings = (data, stageName) => {
  const matches = [];
  const stats = [];
  for (const session of data.sessions.filter((s) => s.stage === stageName)) {
    for (const match of session.matches) {
      const matchId = `m${matches.length + 1}`;
      matches.push({ _id: matchId });
      const teams = Object.entries(match.results).map(([teamId, [placement, finishPts, penaltyPts = 0]]) => ({
        teamId, placement, finishPts, penaltyPts,
      }));
      stats.push(...finalResultRows({ matchId, teams, pointsTable: data.pointsTable, source: "admin" }));
    }
  }
  const ids = new Set(stats.map((stat) => stat.teamId));
  const teams = data.teams.filter((t) => ids.has(t.code)).map((t) => ({ _id: t.code, name: t.name }));
  const { championRush } = data.stages.find((stage) => stage.name === stageName);
  return buildStandings({ teams, matches, stats, championRush: championRush ?? null });
};

test("FFWS Global Finals 2026: tables match the official ones", async () => {
  const data = await load("ffws-global-finals-2026.json");
  const top = (stage, n) => standings(data, stage).slice(0, n).map((r) => [r.team._id, r.totalPts, r.wins]);
  assert.deepEqual(top("Grand Finals", 4), [["FX", 145, 4], ["PE", 160, 1], ["LOUD", 148, 1], ["FL", 147, 1]]);
  assert.deepEqual(top("Last Chance", 4).map(([code, points]) => [code, points]), [["RRQ", 161], ["BC", 155], ["RES", 149], ["BTR", 139]]);
  const phase1 = standings(data, "Phase 1");
  assert.deepEqual(phase1.map((r) => r.totalPts), [
    647, 636, 633, 599, 574, 564, 551, 527, 501, 484, 473, 419, 411, 411, 368, 365, 362, 360, 334, 317, 315, 277, 275, 219,
  ]);
  const by = Object.fromEntries(phase1.map((r) => [r.team._id, r]));
  assert.equal(by.GD.penaltyPts, 15);
  assert.equal(by.LYON.matches, 35); // one match without a result
});

test("Google Play Arena 2026 (Free Fire): tables match the official ones", async () => {
  const data = await load("google-play-arena-free-fire-2026.json");
  const table = (stage) => standings(data, stage).map((r) => [r.team._id, r.totalPts]);
  assert.deepEqual(table("Grand Finals"), [
    ["S8UL", 293], ["GODL", 290], ["OG", 287], ["MAHI", 258], ["NG", 256], ["CTZ", 249],
    ["DG", 243], ["TAG", 211], ["RNTX", 203], ["4NDS", 185], ["WSQ", 176], ["VE", 132],
  ]);
  assert.deepEqual(table("Closed Qualifiers").slice(0, 6), [
    ["NG", 212], ["DG", 205], ["CTZ", 204], ["VE", 194], ["4NDS", 177], ["WSQ", 174],
  ]);
});
