import { Router } from "express";
import {
  createPlayer,
  deletePlayer,
  findSimilarPlayers,
  transferPlayer,
  updateTypedStats,
  updateCareer,
  updatePlayer,
} from "../services/manage/playerAdmin.js";
import {
  createContent,
  deleteContent,
  getContent,
  updateContent,
} from "../services/manage/contentAdmin.js";
import {
  deleteScheduledMatch,
  scheduleMatches,
  setMatchDay,
  updateScheduledMatch,
} from "../services/manage/matchAdmin.js";
import {
  archiveTeam,
  createTeam,
  deleteTeam,
  restoreTeam,
  updateTeam,
  updateTeamStats,
} from "../services/manage/teamAdmin.js";
import {
  completeTournament,
  createTournament,
  deleteTournament,
  getTournamentAdmin,
  setTournamentTeams,
  updateTournament,
} from "../services/manage/tournamentAdmin.js";
import {
  answerRankingQuestion,
  getPlayerFinals,
  getPlayerRankingBase,
  getRankingQuestions,
  savePlayerFinal,
  savePlayerRankingBase,
} from "../services/playerRankingService.js";
import { getRankingBase, RANKING_LISTS, saveRankingBase } from "../services/rankingService.js";
import { HttpError, parseEnum, parseGameCode, parseId, parseText } from "../utils/http.js";
import { parseNewsInput, parseVideoInput } from "../utils/contentInput.js";
import { parseCareer, parsePlayerInput, parseSquad, parseTeamInput, parseTeamStats, parseTypedStats } from "../utils/manageInput.js";
import { parsePlayerFinal, parsePlayerRankingBase, parseRankingAnswer, parseRankingBase } from "../utils/rankingInput.js";
import {
  parseMatchEdit,
  parseSchedule,
  parseTeamLists,
  parseTournamentInput,
} from "../utils/tournamentInput.js";

// The tournament link of a story or video: undefined when not sent, null to remove it.
const tournamentLink = (body) =>
  "tournamentId" in body ? parseId(body.tournamentId, "tournamentId", { required: false }) : undefined;

// Admin routes for managing teams, players, tournaments, matches, news and videos. Mounted inside the admin router,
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

  // { totals, tournaments: [...] } replaces the team's typed totals and tournament results.
  router.put("/teams/:id/stats", async (req, res) => {
    const teamId = parseId(req.params.id);
    res.json(await updateTeamStats(teamId, parseTeamStats(req.body)));
  });

  router.delete("/teams/:id", async (req, res) => {
    res.json(await deleteTeam(parseId(req.params.id)));
  });

  // Archive releases the team's players; restore brings the team back to the pickers.
  router.post("/teams/:id/archive", async (req, res) => {
    res.json(await archiveTeam(parseId(req.params.id)));
  });

  router.post("/teams/:id/restore", async (req, res) => {
    res.json(await restoreTeam(parseId(req.params.id)));
  });

  // Players on the site with a name like one of these: ?game=BGMI&igns=Areeb,Lobster
  router.get("/similar-players", async (req, res) => {
    const igns = parseText(req.query.igns, "igns").split(",").map((ign) => ign.trim()).filter(Boolean);
    res.json({ players: await findSimilarPlayers(parseGameCode(req.query.game), igns) });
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

  // { career: [{ teamId, from, to }] } replaces the player's team history.
  router.put("/players/:id/career", async (req, res) => {
    const playerId = parseId(req.params.id);
    res.json(await updateCareer(playerId, parseCareer(req.body?.career)));
  });

  // { tournaments: [...], bestKills, bestKnocks } replaces the player's typed career numbers.
  router.put("/players/:id/typed-stats", async (req, res) => {
    const playerId = parseId(req.params.id);
    res.json(await updateTypedStats(playerId, parseTypedStats(req.body)));
  });

  router.delete("/players/:id", async (req, res) => {
    res.json(await deletePlayer(parseId(req.params.id)));
  });

  // Tournaments (series): details, stages, points table, teams per stage, champion.
  router.get("/tournaments/:id", async (req, res) => {
    res.json(await getTournamentAdmin(parseId(req.params.id)));
  });

  router.post("/tournaments", async (req, res) => {
    const body = req.body ?? {};
    const game = parseGameCode(body.game);
    res.status(201).json(await createTournament(game, parseTournamentInput(body, { partial: false })));
  });

  router.patch("/tournaments/:id", async (req, res) => {
    const tournamentId = parseId(req.params.id);
    res.json(await updateTournament(tournamentId, parseTournamentInput(req.body, { partial: true })));
  });

  // { teamIds, stages: [{ stageId, teamIds }] } — an empty stage list means all series teams.
  router.put("/tournaments/:id/teams", async (req, res) => {
    const tournamentId = parseId(req.params.id);
    res.json(await setTournamentTeams(tournamentId, parseTeamLists(req.body)));
  });

  router.post("/tournaments/:id/complete", async (req, res) => {
    const tournamentId = parseId(req.params.id);
    const championTeamId = parseId(req.body?.championTeamId, "championTeamId");
    res.json(await completeTournament(tournamentId, championTeamId));
  });

  // { confirmName }: the tournament's name, needed once one of its matches has started.
  router.delete("/tournaments/:id", async (req, res) => {
    const tournamentId = parseId(req.params.id);
    const { confirmName } = req.body ?? {};
    if (confirmName !== undefined && typeof confirmName !== "string") {
      throw new HttpError(400, "confirmName must be text");
    }
    res.json(await deleteTournament(tournamentId, { confirmName }));
  });

  // Matches: schedule many at once; edit or delete one until it starts.
  // (PATCH /matches/:id stays the live "zone phase" route in admin.js.)
  router.post("/tournaments/:id/matches", async (req, res) => {
    const tournamentId = parseId(req.params.id);
    res.status(201).json(await scheduleMatches(tournamentId, parseSchedule(req.body)));
  });

  router.patch("/matches/:id/schedule", async (req, res) => {
    const matchId = parseId(req.params.id);
    res.json(await updateScheduledMatch(matchId, parseMatchEdit(req.body)));
  });

  // { dayId }: moves the match to another day of its stage.
  router.put("/matches/:id/day", async (req, res) => {
    const matchId = parseId(req.params.id);
    res.json(await setMatchDay(matchId, parseId(req.body?.dayId, "dayId")));
  });

  router.delete("/matches/:id", async (req, res) => {
    res.json(await deleteScheduledMatch(parseId(req.params.id)));
  });

  // Starting numbers of a team ranking: { game, list: "india" | "global", rows: [{ teamId, matches, wins, points, score }], restart? }
  router.get("/ranking-base", async (req, res) => {
    const list = parseEnum(req.query.list, RANKING_LISTS, "list", { required: true });
    res.json(await getRankingBase(parseGameCode(req.query.game), list));
  });

  router.put("/ranking-base", async (req, res) => {
    const game = parseGameCode(req.body?.game);
    const list = parseEnum(req.body.list, RANKING_LISTS, "list", { required: true });
    res.json(await saveRankingBase(game, list, parseRankingBase(req.body)));
  });

  // Starting numbers of a player ranking, in rank order:
  // { game, list, rows: [{ name, matches, finishes, kd, mvps, score, ign? }], restart? }
  router.get("/player-ranking-base", async (req, res) => {
    const list = parseEnum(req.query.list, RANKING_LISTS, "list", { required: true });
    res.json(await getPlayerRankingBase(parseGameCode(req.query.game), list));
  });

  router.put("/player-ranking-base", async (req, res) => {
    const game = parseGameCode(req.body?.game);
    const list = parseEnum(req.body.list, RANKING_LISTS, "list", { required: true });
    res.json(await savePlayerRankingBase(game, list, parsePlayerRankingBase(req.body)));
  });

  // Every player's kills in the grand finals of the majors: { game, name: "BGIS 2026", rows: [{ name, kills, matches, ign? }] }
  router.get("/player-finals", async (req, res) => {
    res.json({ finals: await getPlayerFinals(parseGameCode(req.query.game)) });
  });

  router.put("/player-finals", async (req, res) => {
    const game = parseGameCode(req.body?.game);
    res.json({ finals: await savePlayerFinal(game, parsePlayerFinal(req.body)) });
  });

  // Players on the site who may be in the player ranking, and the admin's answer: { game, list, name, playerId, same }
  router.get("/ranking-questions", async (req, res) => {
    res.json({ questions: await getRankingQuestions(parseGameCode(req.query.game)) });
  });

  router.post("/ranking-questions", async (req, res) => {
    const game = parseGameCode(req.body?.game);
    const list = parseEnum(req.body.list, RANKING_LISTS, "list", { required: true });
    res.json(await answerRankingQuestion(game, { list, ...parseRankingAnswer(req.body) }));
  });

  // News and videos: { game, tournamentId?, ...fields }. Same four routes for both.
  const contentParsers = { news: parseNewsInput, videos: parseVideoInput };
  for (const [kind, parse] of Object.entries(contentParsers)) {
    router.get(`/${kind}/:id`, async (req, res) => {
      res.json(await getContent(kind, parseId(req.params.id)));
    });

    router.post(`/${kind}`, async (req, res) => {
      const body = req.body ?? {};
      const game = parseGameCode(body.game);
      const input = parse(body, { partial: false });
      res.status(201).json(await createContent(kind, game, input, tournamentLink(body) ?? null));
    });

    router.patch(`/${kind}/:id`, async (req, res) => {
      const id = parseId(req.params.id);
      const body = req.body ?? {};
      res.json(await updateContent(kind, id, parse(body, { partial: true }), tournamentLink(body)));
    });

    router.delete(`/${kind}/:id`, async (req, res) => {
      res.json(await deleteContent(kind, parseId(req.params.id)));
    });
  }

  return router;
}
