import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import { createResponseCache } from "./middleware/responseCache.js";
import { createAdminRouter } from "./routes/admin.js";
import { newsRouter, videosRouter } from "./routes/content.js";
import gamesRouter from "./routes/games.js";
import healthRouter from "./routes/health.js";
import matchesRouter from "./routes/matches.js";
import playersRouter from "./routes/players.js";
import teamsRouter from "./routes/teams.js";
import tournamentsRouter from "./routes/tournaments.js";

// Builds the Express app without starting it, so tests can use it directly.
export function createApp({ clientOrigin, admin, trustProxy = 0, cache = createResponseCache() }) {
  const app = express();
  // Behind a proxy (Render), this makes req.ip the visitor's address, not the proxy's.
  app.set("trust proxy", trustProxy);

  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  // Public answers are kept in memory for a short time; any write empties that memory.
  app.use(cache.clearOnWrite);
  app.use("/api/health", healthRouter);
  app.use("/api/games", cache.middleware, gamesRouter);
  app.use("/api/matches", cache.middleware, matchesRouter);
  app.use("/api/tournaments", cache.middleware, tournamentsRouter);
  app.use("/api/teams", cache.middleware, teamsRouter);
  app.use("/api/players", cache.middleware, playersRouter);
  app.use("/api/news", cache.middleware, newsRouter);
  app.use("/api/videos", cache.middleware, videosRouter);
  app.use("/api/admin", createAdminRouter(admin));

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(errorHandler);

  return app;
}
