import { Router } from "express";
import { findGameByCode } from "../services/gameService.js";
import { getKillFeed, getMatch, listMatches } from "../services/matchService.js";
import { parseEnum, parseGameCode, parseId, parseLimit } from "../utils/http.js";

const router = Router();
const MATCH_STATUSES = ["upcoming", "live", "finished"];

// GET /api/matches?game=BGMI&status=live&tournamentId=...&limit=20
router.get("/", async (req, res) => {
  const gameCode = parseGameCode(req.query.game);
  const status = parseEnum(req.query.status, MATCH_STATUSES, "status");
  const tournamentId = parseId(req.query.tournamentId, "tournamentId", { required: false });
  const limit = parseLimit(req.query.limit, { fallback: 20, max: 300 });

  const game = await findGameByCode(gameCode);
  res.json({ matches: await listMatches({ gameId: game._id, status, tournamentId, limit }) });
});

router.get("/:id", async (req, res) => {
  res.json(await getMatch(parseId(req.params.id)));
});

// GET /api/matches/:id/kill-feed?limit=20
router.get("/:id/kill-feed", async (req, res) => {
  const matchId = parseId(req.params.id);
  const limit = parseLimit(req.query.limit, { fallback: 20, max: 100 });
  res.json({ events: await getKillFeed(matchId, limit) });
});

export default router;
