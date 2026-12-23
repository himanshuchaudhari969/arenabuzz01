import { createInterface } from "node:readline/promises";
import mongoose from "mongoose";
import { planRestore, readBackup } from "../backup/backupFiles.js";
import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import "../models/index.js";

// Puts a backup back into the database in MONGODB_URI.
//   npm run restore -- backups/2026-12-23_15-30-05 --dry-run    shows what would happen, changes nothing
//   npm run restore -- backups/2026-12-23_15-30-05              only into a database that is empty
//   npm run restore -- backups/2026-12-23_15-30-05 --replace    overwrites; asks you to type the database name
const BATCH = 500;

async function restore() {
  const args = process.argv.slice(2);
  const folder = args.find((arg) => !arg.startsWith("--"));
  const replace = args.includes("--replace");
  const dryRun = args.includes("--dry-run");
  if (!folder) throw new Error("Give the backup folder, e.g. npm run restore -- backups/2026-12-23_15-30-05");

  const { manifest, collections } = await readBackup(folder);
  console.log(`Backup from ${manifest.createdAt} (database "${manifest.database}") is complete and readable.`);

  await connectDB(config);
  const db = mongoose.connection.db;
  const existing = {};
  for (const { name } of collections) existing[name] = await db.collection(name).countDocuments();

  const plan = planRestore(manifest, existing, { replace });
  console.log(`Target database: "${db.databaseName}"`);
  for (const step of plan.steps) {
    console.log(`  ${step.name.padEnd(18)} remove ${String(step.remove).padStart(5)}   insert ${step.insert}`);
  }
  if (dryRun) {
    if (!plan.ok) console.log(plan.error);
    console.log("Dry run: nothing was changed.");
    return;
  }
  if (!plan.ok) throw new Error(plan.error);

  if (plan.steps.some((step) => step.remove > 0)) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const typed = await rl.question(`This deletes the data above in "${db.databaseName}". Type the database name to go on: `);
    rl.close();
    if (typed.trim() !== db.databaseName) throw new Error("Name did not match. Nothing was changed.");
  }

  for (const { name, docs } of collections) {
    const collection = db.collection(name);
    await collection.deleteMany({});
    for (let i = 0; i < docs.length; i += BATCH) await collection.insertMany(docs.slice(i, i + BATCH));
    console.log(`  ${name.padEnd(18)} restored ${docs.length}`);
  }
  await mongoose.syncIndexes();
  console.log("Done. Indexes are up to date.");
}

restore()
  .catch((error) => {
    console.error(`Restore stopped: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
