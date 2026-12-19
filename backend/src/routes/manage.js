import { Router } from "express";
import {
  createPlayer,
  deletePlayer,
  transferPlayer,
  updatePlayer,
} from "../services/manage/playerAdmin.js";
import { createTeam, deleteTeam, updateTeam } from "../services/manage/teamAdmin.js";
import { HttpError, parseGameCode, parseId } from "../utils/http.js";
import { parsePlayerInput, parseSquad, parseTeamInput } from "../utils/manageInput.js";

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

  // { game, teamId? (none = free agent), ign, role, realName?, photo?, dateOfBirth?, ... }
  router.post("/players", async (req, res) => {
    const body = req.body ?? {};
    const game = parseGameCode(body.game);
    const player = parsePlayerInput(body, { partial: false });
    const teamId = parseId(body.teamId, "teamId", { required: false });
    res.status(201).json(await createPlayer(game, player, teamId));
  });

  router.patch("/players/:id", async (req, res) => {
    const playerId = parseId(req.params.id);
    res.json(await updatePlayer(playerId, parsePlayerInput(req.body, { partial: true })));
  });

  // { teamId } moves the player; { teamId: null } releases them (free agent).
  router.post("/players/:id/transfer", async (req, res) => {
    const playerId = parseId(req.params.id);
    const body = req.body ?? {};
    if (!("teamId" in body)) throw new HttpError(400, "teamId is required (null to release)");
    res.json(await transferPlayer(playerId, parseId(body.teamId, "teamId", { required: false })));
  });

  router.delete("/players/:id", async (req, res) => {
    res.json(await deletePlayer(parseId(req.params.id)));
  });

  return router;
}
