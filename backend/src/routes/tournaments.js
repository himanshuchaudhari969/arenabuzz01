import { Router } from "express";
import { findGameByCode } from "../services/gameService.js";
import {
  getStandings,
  getTopFraggers,
  getTournament,
  listTournaments,
} from "../services/tournamentService.js";
import { parseEnum, parseGameCode, parseId, parseLimit } from "../utils/http.js";

const router = Router();
const TOURNAMENT_STATUSES = ["upcoming", "ongoing", "completed"];

// GET /api/tournaments?game=BGMI&status=ongoing
router.get("/", async (req, res) => {
  const gameCode = parseGameCode(req.query.game);
  const status = parseEnum(req.query.status, TOURNAMENT_STATUSES, "status");
  const game = await findGameByCode(gameCode);
  res.json({ tournaments: await listTournaments({ gameId: game._id, status }) });
});

router.get("/:id", async (req, res) => {
  res.json(await getTournament(parseId(req.params.id)));
});

// GET /api/tournaments/:id/standings?stageId=...&dayId=...
router.get("/:id/standings", async (req, res) => {
  const tournamentId = parseId(req.params.id);
  const stageId = parseId(req.query.stageId, "stageId", { required: false });
  const dayId = parseId(req.query.dayId, "dayId", { required: false });
  // The public table also counts the points of the live match so far.
  res.json(await getStandings(tournamentId, stageId, { withLive: true, dayId }));
});

// GET /api/tournaments/:id/top-fraggers?stageId=...&limit=5
router.get("/:id/top-fraggers", async (req, res) => {
  const tournamentId = parseId(req.params.id);
  const stageId = parseId(req.query.stageId, "stageId", { required: false });
  const limit = parseLimit(req.query.limit, { fallback: 5, max: 50 });
  res.json({ players: await getTopFraggers(tournamentId, { stageId, limit }) });
});

export default router;
