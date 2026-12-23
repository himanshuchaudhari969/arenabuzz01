// Backup files: one folder per backup, one <collection>.jsonl file per collection
// (one document per line, in MongoDB Extended JSON so ids and dates come back exactly),
// and manifest.json with the document count of every collection.
import { once } from "node:events";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import mongoose from "mongoose";

const { EJSON } = mongoose.mongo.BSON;
const FORMAT = 1;

const pad = (n) => String(n).padStart(2, "0");

/** "2026-12-23_15-30-05" in local time: sorts by date and is safe as a folder name. */
export function backupFolderName(date) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
  );
}

/**
 * Writes every collection into dir. docs may be a list or an async iterable (a database cursor).
 * Returns the manifest.
 */
export async function writeBackup(dir, collections, { createdAt = new Date(), database = null } = {}) {
  await mkdir(dir, { recursive: true });
  const counts = {};
  for (const { name, docs } of collections) {
    const out = createWriteStream(join(dir, `${name}.jsonl`), { encoding: "utf8" });
    let count = 0;
    for await (const doc of docs) {
      if (!out.write(EJSON.stringify(doc, { relaxed: false }) + "\n")) await once(out, "drain");
      count++;
    }
    out.end();
    await once(out, "finish");
    counts[name] = count;
  }
  const manifest = { format: FORMAT, app: "arenabuzz", createdAt: createdAt.toISOString(), database, collections: counts };
  // The manifest is written last: a backup that stopped halfway has none and is never restored.
  await writeFile(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return manifest;
}

/** Reads a backup folder and checks that every collection has the count its manifest says. */
export async function readBackup(dir) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"));
  } catch {
    throw new Error(`${dir} is not an ArenaBuzz backup (manifest.json is missing or unreadable)`);
  }
  if (manifest.app !== "arenabuzz" || manifest.format !== FORMAT) {
    throw new Error(`${dir} is not an ArenaBuzz backup (unknown manifest)`);
  }

  const collections = [];
  for (const [name, expected] of Object.entries(manifest.collections)) {
    const docs = [];
    const lines = createInterface({ input: createReadStream(join(dir, `${name}.jsonl`), { encoding: "utf8" }) });
    for await (const line of lines) if (line.trim()) docs.push(EJSON.parse(line, { relaxed: true }));
    if (docs.length !== expected) {
      throw new Error(`Backup is damaged: ${name}: expected ${expected} documents, found ${docs.length}`);
    }
    collections.push({ name, docs });
  }
  return { manifest, collections };
}

/**
 * What a restore will do. Refuses when a collection in the backup already has documents
 * in the database, unless replace is set (then those documents are removed first).
 */
export function planRestore(manifest, existingCounts, { replace }) {
  const steps = Object.entries(manifest.collections).map(([name, insert]) => ({
    name,
    remove: existingCounts[name] ?? 0,
    insert,
  }));
  const busy = steps.filter((step) => step.remove > 0);
  if (busy.length > 0 && !replace) {
    const list = busy.map((step) => `${step.name} (${step.remove})`).join(", ");
    return { ok: false, error: `The database already has data in: ${list}. Use --replace to overwrite it.`, steps };
  }
  return { ok: true, steps };
}
