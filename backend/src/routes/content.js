import { Router } from "express";
import { VIDEO_CATEGORIES } from "../models/Video.js";
import { listNews, listVideos } from "../services/contentService.js";
import { findGameByCode } from "../services/gameService.js";
import { parseEnum, parseGameCode, parseId, parseLimit } from "../utils/http.js";

// GET /api/news?game=BGMI&limit=20  (&tournamentId=… for one tournament's news)
export const newsRouter = Router();
newsRouter.get("/", async (req, res) => {
  const gameCode = parseGameCode(req.query.game);
  const tournamentId = parseId(req.query.tournamentId, "tournamentId", { required: false });
  const limit = parseLimit(req.query.limit, { fallback: 20, max: 50 });
  const game = await findGameByCode(gameCode);
  res.json({ news: await listNews({ gameId: game._id, tournamentId, limit }) });
});

// GET /api/videos?game=BGMI&category=highlights&limit=20
export const videosRouter = Router();
videosRouter.get("/", async (req, res) => {
  const gameCode = parseGameCode(req.query.game);
  const category = parseEnum(req.query.category, VIDEO_CATEGORIES, "category");
  const limit = parseLimit(req.query.limit, { fallback: 20, max: 50 });
  const game = await findGameByCode(gameCode);
  res.json({ videos: await listVideos({ gameId: game._id, category, limit }) });
});
