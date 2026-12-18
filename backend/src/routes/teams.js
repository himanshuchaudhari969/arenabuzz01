import { Router } from "express";
import { findGameByCode } from "../services/gameService.js";
import { getTeam, listTeams } from "../services/teamService.js";
import { parseGameCode, parseId } from "../utils/http.js";

const router = Router();

// GET /api/teams?game=BGMI  or  /api/teams?tournamentId=...
router.get("/", async (req, res) => {
  const tournamentId = parseId(req.query.tournamentId, "tournamentId", { required: false });
  if (tournamentId) {
    return res.json({ teams: await listTeams({ tournamentId }) });
  }
  const game = await findGameByCode(parseGameCode(req.query.game));
  res.json({ teams: await listTeams({ gameId: game._id }) });
});

router.get("/:id", async (req, res) => {
  res.json(await getTeam(parseId(req.params.id)));
});

export default router;
