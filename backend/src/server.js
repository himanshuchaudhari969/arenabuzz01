import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDB } from "./db.js";

async function start() {
  await connectDB(config);
  console.log("MongoDB connected");

  const app = createApp(config);
  app.listen(config.port, (error) => {
    if (error) exitWithError(error);
    console.log(`ArenaBuzz API running on http://localhost:${config.port}`);
  });
}

function exitWithError(error) {
  console.error(`Could not start the server: ${error.message}`);
  process.exit(1);
}

start().catch(exitWithError);
