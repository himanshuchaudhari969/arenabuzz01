import { Router } from "express";
import { getRanking } from "../services/rankingService.js";
import { parseGameCode } from "../utils/http.js";

const router = Router();

// GET /api/rankings?game=BGMI
router.get("/", async (req, res) => {
  res.json(await getRanking(parseGameCode(req.query.game)));
});

export default router;
