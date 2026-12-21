import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import { KillEvent, StatusEvent } from "../models/index.js";

// One-time migration for Knock and Recall. A recalled player can die twice in one match,
// so the old "one death per player per match" index is replaced by one death per life.
// Also creates the status events' index. Safe to run more than once.
//   npm run migrate:kill-index
async function migrate() {
  await connectDB(config);
  const dropped = [...(await KillEvent.syncIndexes()), ...(await StatusEvent.syncIndexes())];
  console.log(dropped.length > 0 ? `Dropped old indexes: ${dropped.join(", ")}` : "No old indexes to drop");
  console.log("Indexes are up to date");
}

migrate()
  .catch((error) => {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
