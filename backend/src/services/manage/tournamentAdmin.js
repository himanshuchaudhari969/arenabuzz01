import mongoose from "mongoose";
import {
  KillEvent,
  Match,
  MatchPlayerStat,
  MatchTeamStat,
  News,
  Player,
  StatusEvent,
  Team,
  Tournament,
  Video,
} from "../../models/index.js";
import { announceMatchChange } from "../../realtime/matchEvents.js";
import { HttpError, notFound } from "../../utils/http.js";
import { groupBy } from "../../utils/groupBy.js";
import { findGameByCode } from "../gameService.js";
import { getStandings } from "../tournamentService.js";
import {
  deleteProblem,
  pointsTableChange,
  stageChanges,
  stageTeamIds,
  teamRemovalBlock,
  withChampionAchievement,
  withoutChampionAchievement,
} from "./tournamentRules.js";

// Creating and editing tournaments (series) from the admin panel.

const STARTED = { $in: ["live", "finished"] };
const conflict = (message) => new HttpError(409, message);
const ids = (list) => (list ?? []).map(String);

async function findTournament(tournamentId) {
  const tournament = await Tournament.findById(tournamentId).lean();
  if (!tournament) throw notFound("Tournament");
  return tournament;
}

// Stage errors: an unknown stage or day id is bad input, the rest are rules.
function applyStageChanges(result) {
  if (result.error) throw new HttpError(result.error.startsWith("Unknown ") ? 400 : 409, result.error);
  return result.stages;
}

// Teams that played, per stage, from the stats of started matches.
async function playedTeamIdsByStage(tournamentId) {
  const started = await Match.find({ tournamentId, status: STARTED }).select("stageId").lean();
  const stats = await MatchTeamStat.find({ matchId: { $in: started.map((m) => m._id) } })
    .select("matchId teamId")
    .lean();
  const stageOfMatch = new Map(started.map((m) => [String(m._id), String(m.stageId)]));
  const byStage = {};
  for (const stat of stats) {
    const stageId = stageOfMatch.get(String(stat.matchId));
    byStage[stageId] ??= [];
    if (!byStage[stageId].includes(String(stat.teamId))) byStage[stageId].push(String(stat.teamId));
  }
  return byStage;
}

// Everything the admin tournament page needs in one call.
export async function getTournamentAdmin(tournamentId) {
  const tournament = await Tournament.findById(tournamentId).populate("gameId", "code name").lean();
  if (!tournament) throw notFound("Tournament");
  const gameId = tournament.gameId._id;

  const [teams, starters, matches, played] = await Promise.all([
    // Archived teams only show when they are already in this tournament.
    Team.find({ gameId, $or: [{ archived: { $ne: true } }, { _id: { $in: tournament.teamIds } }] })
      .select("name shortName logo archived")
      .sort({ name: 1 })
      .lean(),
    Player.find({ gameId, teamId: { $ne: null }, role: { $ne: "Substitute" } }).select("teamId").lean(),
    Match.find({ tournamentId }).select("stageId dayId number map startTime status teamIds").sort({ startTime: 1, number: 1 }).lean(),
    playedTeamIdsByStage(tournamentId),
  ]);
  const startersByTeam = groupBy(starters, (p) => p.teamId);
  const startedStageIds = [...new Set(matches.filter((m) => m.status !== "upcoming").map((m) => String(m.stageId)))];

  let suggestedChampionId = null;
  if (matches.some((m) => m.status === "finished")) {
    const standings = await getStandings(tournamentId);
    suggestedChampionId = standings.rows[0]?.team._id ?? null;
  }

  // Data saved before stages had team lists and days lacks those fields (lean skips defaults).
  const { gameId: game, ...rest } = tournament;
  const stages = rest.stages.map((stage) => ({ ...stage, teamIds: stage.teamIds ?? [], days: stage.days ?? [] }));
  return {
    tournament: { ...rest, game, stages: stages.sort((a, b) => a.order - b.order) },
    teams: teams.map((team) => ({ ...team, starterCount: startersByTeam.get(String(team._id))?.length ?? 0 })),
    matches: matches.map((match) => ({ ...match, teamIds: match.teamIds ?? [], dayId: match.dayId ?? null })),
    startedStageIds,
    playedTeamIdsByStage: played,
    pointsTableLocked: startedStageIds.length > 0,
    suggestedChampionId,
  };
}

export async function createTournament(gameCode, input) {
  const game = await findGameByCode(gameCode);
  const stages = applyStageChanges(stageChanges({ current: [], next: input.stages, stageIdsWithMatches: [] }));
  const tournament = await Tournament.create({
    ...input,
    gameId: game._id,
    status: "upcoming",
    stages: stages.map((stage) => ({ ...stage, teamIds: [] })),
    teamIds: [],
  });
  return tournament.toObject();
}

// Details, points table (until a match starts) and stages (a stage with matches stays).
export async function updateTournament(tournamentId, input) {
  const tournament = await findTournament(tournamentId);
  const changes = { ...input };

  const startDate = input.startDate ?? tournament.startDate;
  const endDate = input.endDate ?? tournament.endDate;
  if (endDate < startDate) throw new HttpError(400, "endDate cannot be before startDate");

  const started = Boolean(await Match.exists({ tournamentId, status: STARTED }));
  const tableError = pointsTableChange({ current: tournament.pointsTable, next: input.pointsTable, started });
  if (tableError) throw conflict(tableError);

  if (input.stages) {
    const [stageIdsWithMatches, dayIdsWithMatches] = await Promise.all([
      Match.distinct("stageId", { tournamentId }),
      Match.distinct("dayId", { tournamentId, dayId: { $ne: null } }),
    ]);
    const stages = applyStageChanges(
      stageChanges({ current: tournament.stages, next: input.stages, stageIdsWithMatches, dayIdsWithMatches }),
    );
    const oldById = new Map(tournament.stages.map((s) => [String(s._id), s]));
    changes.stages = stages.map((stage) => {
      const old = oldById.get(String(stage._id));
      return {
        ...stage,
        teamIds: old?.teamIds ?? [],
        days: stage.days ?? old?.days ?? [],
        championRush: stage.championRush === undefined ? (old?.championRush ?? null) : stage.championRush,
      };
    });
  }
  return Tournament.findByIdAndUpdate(tournamentId, changes, { returnDocument: "after", runValidators: true }).lean();
}

// lists: { teamIds (series), stages: [{ stageId, teamIds }] }. Stages not sent keep their list.
// A team that played cannot be removed from the series or from a stage it played in.
export async function setTournamentTeams(tournamentId, lists) {
  const tournament = await findTournament(tournamentId);
  const stageById = new Map(tournament.stages.map((s) => [String(s._id), s]));
  const unknown = lists.stages.find((row) => !stageById.has(row.stageId));
  if (unknown) throw new HttpError(400, "Unknown stage");

  // The series list includes every team picked for a stage.
  const series = [...new Set([...lists.teamIds, ...lists.stages.flatMap((row) => row.teamIds)])];
  const inSeries = new Set(series);
  const sentByStage = new Map(lists.stages.map((row) => [row.stageId, row.teamIds]));
  const newStages = tournament.stages.map((stage) => ({
    ...stage,
    teamIds: (sentByStage.get(String(stage._id)) ?? ids(stage.teamIds)).filter((id) => inSeries.has(id)),
  }));

  const allIds = [...new Set([...series, ...ids(tournament.teamIds)])];
  const teams = await Team.find({ _id: { $in: allIds } }).select("name gameId archived").lean();
  const teamById = new Map(teams.map((t) => [String(t._id), t]));
  const missing = series.find((id) => !teamById.has(id));
  if (missing) throw notFound("Team");
  if (series.some((id) => !teamById.get(id).gameId.equals(tournament.gameId))) {
    throw new HttpError(400, "That team is in another game");
  }
  const teamNames = new Map(teams.map((t) => [String(t._id), t.name]));
  const alreadyIn = new Set(ids(tournament.teamIds));
  const archivedNew = series.find((id) => teamById.get(id).archived && !alreadyIn.has(id));
  if (archivedNew) throw conflict(`${teamNames.get(archivedNew)} is archived. Restore it first.`);

  const played = await playedTeamIdsByStage(tournamentId);
  const seriesBlock = teamRemovalBlock({
    before: tournament.teamIds,
    after: series,
    playedIds: Object.values(played).flat(),
    teamNames,
    where: tournament.name,
  });
  if (seriesBlock) throw conflict(seriesBlock);

  const updated = { ...tournament, teamIds: series };
  for (const stage of tournament.stages) {
    const next = newStages.find((s) => s._id.equals(stage._id));
    const block = teamRemovalBlock({
      before: ids(stageTeamIds(stage, tournament)),
      after: ids(stageTeamIds(next, updated)),
      playedIds: played[String(stage._id)] ?? [],
      teamNames,
      where: stage.name,
    });
    if (block) throw conflict(block);
  }

  return Tournament.findByIdAndUpdate(
    tournamentId,
    { teamIds: series, stages: newStages },
    { returnDocument: "after", runValidators: true },
  ).lean();
}

// Marks the series completed and gives the champion team its achievement (once).
export async function completeTournament(tournamentId, championTeamId) {
  const tournament = await findTournament(tournamentId);
  if (await Match.exists({ tournamentId, status: "live" })) {
    throw conflict("A match is live. Finish it before completing the tournament.");
  }
  if (!ids(tournament.teamIds).includes(championTeamId)) {
    throw new HttpError(400, "The champion must be one of the tournament's teams");
  }
  const team = await Team.findById(championTeamId).lean();
  if (!team) throw notFound("Team");
  const achievements = withChampionAchievement(team.achievements, {
    event: tournament.name,
    date: tournament.endDate,
  });

  await mongoose.connection.transaction(async (session) => {
    await Tournament.updateOne({ _id: tournamentId }, { status: "completed", championTeamId }, { session });
    await Team.updateOne({ _id: championTeamId }, { achievements }, { session });
  });
  return findTournament(tournamentId);
}

// Deletes the series with its matches, results, player stats and kill feeds. Teams and players stay.
// Once a match has started, the admin must also send the tournament's name (confirmName).
export async function deleteTournament(tournamentId, { confirmName } = {}) {
  const tournament = await Tournament.findById(tournamentId).populate("gameId", "code").lean();
  if (!tournament) throw notFound("Tournament");
  const matches = await Match.find({ tournamentId }).select("status").lean();
  const started = matches.some((match) => match.status !== "upcoming");
  const error = deleteProblem({ name: tournament.name, started, confirmName });
  if (error) throw conflict(error);

  const ofMatches = { matchId: { $in: matches.map((match) => match._id) } };
  await mongoose.connection.transaction(async (session) => {
    for (const Model of [KillEvent, StatusEvent, MatchPlayerStat, MatchTeamStat]) {
      await Model.deleteMany(ofMatches, { session });
    }
    await Match.deleteMany({ tournamentId }, { session });
    await Video.updateMany({ tournamentId }, { tournamentId: null }, { session });
    await News.updateMany({ tournamentId }, { tournamentId: null }, { session });
    if (tournament.championTeamId) {
      const champion = await Team.findById(tournament.championTeamId).session(session).lean();
      const achievements = withoutChampionAchievement(champion?.achievements, { event: tournament.name });
      await Team.updateOne({ _id: tournament.championTeamId }, { achievements }, { session });
    }
    await Tournament.deleteOne({ _id: tournamentId }, { session });
  });

  // Viewers who have one of its live matches open get the news.
  for (const match of matches.filter((m) => m.status === "live")) {
    announceMatchChange({ matchId: match._id, gameCode: tournament.gameId.code, status: "deleted" });
  }
  return { deleted: true };
}
