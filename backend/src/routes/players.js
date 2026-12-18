import { Router } from "express";
import { findGameByCode } from "../services/gameService.js";
import { getPlayer, listPlayers } from "../services/playerService.js";
import { parseGameCode, parseId, parseLimit, parseSearch } from "../utils/http.js";

const router = Router();

// GET /api/players?game=BGMI&search=sky  or  /api/players?teamId=...
router.get("/", async (req, res) => {
  const teamId = parseId(req.query.teamId, "teamId", { required: false });
  const gameCode = teamId ? null : parseGameCode(req.query.game);
  const search = parseSearch(req.query.search);
  const limit = parseLimit(req.query.limit, { fallback: 50, max: 100 });

  const gameId = gameCode ? (await findGameByCode(gameCode))._id : null;
  res.json({ players: await listPlayers({ gameId, teamId, search, limit }) });
});

router.get("/:id", async (req, res) => {
  res.json(await getPlayer(parseId(req.params.id)));
});

export default router;
