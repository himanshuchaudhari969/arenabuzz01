import { Router } from "express";
import { createTeam, deleteTeam, updateTeam } from "../services/manage/teamAdmin.js";
import { parseGameCode, parseId } from "../utils/http.js";
import { parseSquad, parseTeamInput } from "../utils/manageInput.js";

// Admin routes for managing teams and players. Mounted inside the admin router,
// after the login check, so every route here needs a token.
export function createManageRouter() {
  const router = Router();

  // { game, name, shortName, logo?, country?, foundedYear?, achievements?, players?: [{ ign, role }] }
  router.post("/teams", async (req, res) => {
    const body = req.body ?? {};
    const game = parseGameCode(body.game);
    const team = parseTeamInput(body, { partial: false });
    const squad = parseSquad(body.players);
    res.status(201).json(await createTeam(game, team, squad));
  });

  router.patch("/teams/:id", async (req, res) => {
    const teamId = parseId(req.params.id);
    res.json(await updateTeam(teamId, parseTeamInput(req.body, { partial: true })));
  });

  router.delete("/teams/:id", async (req, res) => {
    res.json(await deleteTeam(parseId(req.params.id)));
  });

  return router;
}
