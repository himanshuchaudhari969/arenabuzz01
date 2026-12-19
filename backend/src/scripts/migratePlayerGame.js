import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import { Player, Team } from "../models/index.js";
import { playerGameUpdates } from "./playerGameUpdates.js";

// One-time migration: saves each player's game (taken from their team), so a player
// can later be a free agent with no team. Safe to run more than once.
//   npm run migrate:player-game
async function migrate() {
  await connectDB(config);
  const [players, teams] = await Promise.all([
    Player.find({ gameId: { $exists: false } }).select("teamId").lean(),
    Team.find().select("gameId").lean(),
  ]);
  const updates = playerGameUpdates(players, teams);
  if (updates.length > 0) {
    await Player.bulkWrite(
      updates.map(({ playerId, gameId }) => ({
        updateOne: { filter: { _id: playerId }, update: { $set: { gameId } } },
      })),
    );
  }
  console.log(`Updated ${updates.length} players`);
}

migrate()
  .catch((error) => {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
