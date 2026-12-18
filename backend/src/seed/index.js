import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import * as models from "../models/index.js";
import { buildSeed } from "./buildSeed.js";

// Fills the database with sample data.
//   npm run seed            only works on an empty database
//   npm run seed -- --reset deletes all existing ArenaBuzz data first
async function seed() {
  const shouldReset = process.argv.includes("--reset");
  const docs = buildSeed();

  await connectDB(config);

  const allModels = Object.values(models);
  const counts = await Promise.all(allModels.map((model) => model.countDocuments()));
  const hasData = counts.some((count) => count > 0);

  if (hasData && !shouldReset) {
    throw new Error(
      "The database already has data. To delete it and start again, run: npm run seed -- --reset",
    );
  }
  if (hasData) {
    await Promise.all(allModels.map((model) => model.deleteMany({})));
    console.log("Old data deleted");
  }

  await Promise.all(allModels.map((model) => model.init())); // create indexes

  const inserts = [
    [models.Game, docs.games],
    [models.Team, docs.teams],
    [models.Player, docs.players],
    [models.Tournament, docs.tournaments],
    [models.Match, docs.matches],
    [models.MatchTeamStat, docs.teamStats],
    [models.MatchPlayerStat, docs.playerStats],
    [models.KillEvent, docs.killEvents],
    [models.News, docs.news],
    [models.Video, docs.videos],
  ];
  for (const [model, rows] of inserts) {
    await model.insertMany(rows);
    console.log(`${model.modelName}: ${rows.length}`);
  }
  console.log("Seed complete");
}

seed()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
