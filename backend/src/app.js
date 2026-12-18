import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import { createAdminRouter } from "./routes/admin.js";
import { newsRouter, videosRouter } from "./routes/content.js";
import gamesRouter from "./routes/games.js";
import healthRouter from "./routes/health.js";
import matchesRouter from "./routes/matches.js";
import playersRouter from "./routes/players.js";
import teamsRouter from "./routes/teams.js";
import tournamentsRouter from "./routes/tournaments.js";

// Builds the Express app without starting it, so tests can use it directly.
export function createApp({ clientOrigin, admin, trustProxy = 0 }) {
  const app = express();
  // Behind a proxy (Render), this makes req.ip the visitor's address, not the proxy's.
  app.set("trust proxy", trustProxy);

  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  app.use("/api/health", healthRouter);
  app.use("/api/games", gamesRouter);
  app.use("/api/matches", matchesRouter);
  app.use("/api/tournaments", tournamentsRouter);
  app.use("/api/teams", teamsRouter);
  app.use("/api/players", playersRouter);
  app.use("/api/news", newsRouter);
  app.use("/api/videos", videosRouter);
  app.use("/api/admin", createAdminRouter(admin));

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(errorHandler);

  return app;
}
