import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import mongoose from "mongoose";
import { backupFolderName, planRestore, readBackup, writeBackup } from "../src/backup/backupFiles.js";

const dirs = [];
async function tempDir() {
  const dir = await mkdtemp(join(tmpdir(), "arenabuzz-backup-"));
  dirs.push(dir);
  return dir;
}
after(() => Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true }))));

test("backup folder name is the local date and time", () => {
  assert.equal(backupFolderName(new Date(2026, 11, 23, 15, 30, 5)), "2026-12-23_15-30-05");
});

test("a backup keeps ids, dates and numbers exactly, and lists the counts", async () => {
  const dir = await tempDir();
  const teamId = new mongoose.Types.ObjectId();
  const teams = [{ _id: teamId, name: "Team Apex", createdAt: new Date("2026-12-01T10:00:00Z"), points: 12.5 }];
  const matches = [{ _id: new mongoose.Types.ObjectId(), teamIds: [teamId], number: 3 }];

  const manifest = await writeBackup(dir, [
    { name: "teams", docs: teams },
    { name: "matches", docs: matches },
  ]);
  assert.deepEqual(manifest.collections, { teams: 1, matches: 1 });

  const back = await readBackup(dir);
  const backTeams = back.collections.find((c) => c.name === "teams").docs;
  assert.ok(backTeams[0]._id instanceof mongoose.mongo.ObjectId);
  assert.equal(String(backTeams[0]._id), String(teamId));
  assert.ok(backTeams[0].createdAt instanceof Date);
  assert.equal(backTeams[0].createdAt.toISOString(), "2026-12-01T10:00:00.000Z");
  assert.equal(backTeams[0].points, 12.5);
  const backMatches = back.collections.find((c) => c.name === "matches").docs;
  assert.equal(String(backMatches[0].teamIds[0]), String(teamId));
});

test("docs can come one by one (a database cursor), not only as a list", async () => {
  const dir = await tempDir();
  async function* cursor() {
    for (let i = 0; i < 3; i++) yield { n: i };
  }
  const manifest = await writeBackup(dir, [{ name: "players", docs: cursor() }]);
  assert.deepEqual(manifest.collections, { players: 3 });
  const back = await readBackup(dir);
  assert.deepEqual(back.collections[0].docs.map((d) => d.n), [0, 1, 2]);
});

test("an empty collection is still saved", async () => {
  const dir = await tempDir();
  await writeBackup(dir, [{ name: "videos", docs: [] }]);
  const back = await readBackup(dir);
  assert.deepEqual(back.collections, [{ name: "videos", docs: [] }]);
});

test("a damaged backup (a file cut short) is refused", async () => {
  const dir = await tempDir();
  await writeBackup(dir, [{ name: "teams", docs: [{ a: 1 }, { a: 2 }] }]);
  const file = join(dir, "teams.jsonl");
  const lines = (await readFile(file, "utf8")).trim().split("\n");
  await writeFile(file, lines[0] + "\n");
  await assert.rejects(readBackup(dir), /teams: expected 2 documents, found 1/);
});

test("a folder without a manifest is refused", async () => {
  const dir = await tempDir();
  await assert.rejects(readBackup(dir), /not an ArenaBuzz backup/);
});

test("restore is refused when the database already has data, unless --replace", () => {
  const manifest = { collections: { teams: 16, matches: 40 } };
  const plan = planRestore(manifest, { teams: 16, matches: 0 }, { replace: false });
  assert.equal(plan.ok, false);
  assert.match(plan.error, /teams \(16\)/);
  assert.doesNotMatch(plan.error, /matches/);

  const replace = planRestore(manifest, { teams: 16, matches: 0 }, { replace: true });
  assert.equal(replace.ok, true);
  assert.deepEqual(replace.steps, [
    { name: "teams", remove: 16, insert: 16 },
    { name: "matches", remove: 0, insert: 40 },
  ]);
});

test("restore into an empty database needs no --replace", () => {
  const plan = planRestore({ collections: { teams: 2 } }, {}, { replace: false });
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.steps, [{ name: "teams", remove: 0, insert: 2 }]);
});
