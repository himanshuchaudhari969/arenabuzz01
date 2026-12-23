import { join, resolve } from "node:path";
import mongoose from "mongoose";
import { backupFolderName, writeBackup } from "../backup/backupFiles.js";
import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";

// Saves every collection of the database in MONGODB_URI to backend/backups/<date_time>/.
// It only reads the database. The backups folder is never committed (the repo is public).
//   npm run backup
async function backup() {
  await connectDB(config);
  const db = mongoose.connection.db;
  const names = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((name) => !name.startsWith("system."))
    .sort();

  const createdAt = new Date();
  const dir = resolve(join("backups", backupFolderName(createdAt)));
  console.log(`Backing up database "${db.databaseName}" to ${dir}`);

  const manifest = await writeBackup(
    dir,
    names.map((name) => ({ name, docs: db.collection(name).find({}).sort({ _id: 1 }) })),
    { createdAt, database: db.databaseName },
  );
  for (const [name, count] of Object.entries(manifest.collections)) console.log(`  ${name.padEnd(18)} ${count}`);
  console.log(`Done: ${names.length} collections saved.`);
}

backup()
  .catch((error) => {
    console.error(`Backup failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
