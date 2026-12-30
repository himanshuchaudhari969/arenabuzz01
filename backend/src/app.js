import cors from "cors";
import express from "express";
import { createDatabaseLimit } from "./middleware/databaseLimit.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createResponseCache } from "./middleware/responseCache.js";
import { createAdminRouter } from "./routes/admin.js";
import { newsRouter, videosRouter } from "./routes/content.js";
import gamesRouter from "./routes/games.js";
import healthRouter from "./routes/health.js";
import matchesRouter from "./routes/matches.js";
import playersRouter from "./routes/players.js";
import rankingsRouter from "./routes/rankings.js";
import teamsRouter from "./routes/teams.js";
import tournamentsRouter from "./routes/tournaments.js";
import { twoStepStore as databaseTwoStepStore } from "./services/twoStepStore.js";

// Builds the Express app without starting it, so tests can use it directly.
export function createApp({
  clientOrigin,
  admin,
  trustProxy = 0,
  cache = createResponseCache(),
  perMinute,
  twoStepStore = databaseTwoStepStore,
}) {
  const app = express();
  app.disable("x-powered-by");
  // Behind a proxy (Render), this makes req.ip the visitor's address, not the proxy's.
  app.set("trust proxy", trustProxy);

  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  // Public answers are kept in memory for a short time; an admin's write empties that memory (routes/admin.js).
  const readPublic = [cache.middleware, createDatabaseLimit({ perMinute })];
  app.use("/api/health", healthRouter);
  app.use("/api/games", readPublic, gamesRouter);
  app.use("/api/matches", readPublic, matchesRouter);
  app.use("/api/tournaments", readPublic, tournamentsRouter);
  app.use("/api/teams", readPublic, teamsRouter);
  app.use("/api/players", readPublic, playersRouter);
  app.use("/api/rankings", readPublic, rankingsRouter);
  app.use("/api/news", readPublic, newsRouter);
  app.use("/api/videos", readPublic, videosRouter);
  app.use("/api/admin", createAdminRouter(admin, cache, twoStepStore));

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(errorHandler);

  return app;
}
