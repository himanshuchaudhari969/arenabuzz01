import { Router } from "express";
import { getRanking, RANKING_LISTS } from "../services/rankingService.js";
import { parseEnum, parseGameCode } from "../utils/http.js";

const router = Router();

// GET /api/rankings?game=BGMI&list=global   (list: india or global; india when missing)
router.get("/", async (req, res) => {
  const game = parseGameCode(req.query.game);
  const list = parseEnum(req.query.list, RANKING_LISTS, "list") ?? "india";
  res.json(await getRanking(game, list));
});

export default router;
