import { Router } from "express";
import { getPlayerRanking } from "../services/playerRankingService.js";
import { getRanking, RANKING_LISTS } from "../services/rankingService.js";
import { parseEnum, parseGameCode } from "../utils/http.js";

const router = Router();

// GET /api/rankings?game=BGMI&list=global   (list: india or global; india when missing)
router.get("/", async (req, res) => {
  const game = parseGameCode(req.query.game);
  const list = parseEnum(req.query.list, RANKING_LISTS, "list") ?? "india";
  res.json(await getRanking(game, list));
});

// GET /api/rankings/players?game=BGMI&list=global
router.get("/players", async (req, res) => {
  const game = parseGameCode(req.query.game);
  const list = parseEnum(req.query.list, RANKING_LISTS, "list") ?? "india";
  res.json(await getPlayerRanking(game, list));
});

export default router;
