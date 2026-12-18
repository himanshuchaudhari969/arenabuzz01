import { createServer } from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDB } from "./db.js";
import { attachSocketServer } from "./realtime/socketServer.js";

async function start() {
  await connectDB(config);
  console.log("MongoDB connected");

  // Express handles /api, Socket.io handles live updates, on the same port.
  const server = createServer(createApp(config));
  attachSocketServer(server, config);

  server.on("error", exitWithError);
  server.listen(config.port, () => {
    console.log(`ArenaBuzz API running on http://localhost:${config.port}`);
  });
}

function exitWithError(error) {
  console.error(`Could not start the server: ${error.message}`);
  process.exit(1);
}

start().catch(exitWithError);
