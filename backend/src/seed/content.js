import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import { Game, News, Tournament, Video } from "../models/index.js";
import { buildContent } from "./buildContent.js";

// Adds only the sample news and videos. Matches, teams and players are not touched.
//   npm run seed:content            only when there are no news or videos yet
//   npm run seed:content -- --reset deletes old news and videos first
async function seedContent() {
  const shouldReset = process.argv.includes("--reset");
  await connectDB(config);

  const existing = (await News.countDocuments()) + (await Video.countDocuments());
  if (existing > 0 && !shouldReset) {
    throw new Error("News or videos already exist. To replace them, run: npm run seed:content -- --reset");
  }

  const [games, tournaments] = await Promise.all([
    Game.find().select("code").lean(),
    Tournament.find().select("gameId name").lean(),
  ]);
  if (games.length === 0) throw new Error("No games found. Run npm run seed first.");

  const { news, videos } = buildContent({ games, tournaments });
  await Promise.all([News.deleteMany({}), Video.deleteMany({})]);
  await Promise.all([News.init(), Video.init()]);
  await News.insertMany(news);
  await Video.insertMany(videos);
  console.log(`News: ${news.length}\nVideo: ${videos.length}\nContent seed complete`);
}

seedContent()
  .catch((error) => {
    console.error(`Content seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
