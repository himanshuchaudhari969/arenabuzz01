import { Match, MatchPlayerStat, MatchTeamStat, Player, Team, Tournament } from "../models/index.js";
import { HttpError, notFound } from "../utils/http.js";
import { buildStandings } from "./standings.js";
import { announcedTeamIds } from "./manage/tournamentRules.js";
import { PLAYER_FIELDS, TEAM_FIELDS } from "./selects.js";

const byOrder = (stages) => [...stages].sort((a, b) => a.order - b.order);
const dayInfo = (day) => ({ _id: day._id, name: day.name, order: day.order });
const stageInfo = (stage) => ({
  _id: stage._id,
  name: stage.name,
  order: stage.order,
  days: byOrder(stage.days ?? []).map(dayInfo),
  championRush: stage.championRush ?? null,
});

async function findTournament(tournamentId) {
  const tournament = await Tournament.findById(tournamentId).lean();
  if (!tournament) throw notFound("Tournament");
  return tournament;
}

export async function listTournaments({ gameId, status }) {
  const filter = { gameId };
  if (status) filter.status = status;
  const tournaments = await Tournament.find(filter)
    .sort({ startDate: -1 })
    .populate("championTeamId", TEAM_FIELDS)
    .lean();

  return tournaments.map((t) => ({
    _id: t._id,
    name: t.name,
    status: t.status,
    startDate: t.startDate,
    endDate: t.endDate,
    prizePool: t.prizePool,
    stages: byOrder(t.stages).map(stageInfo),
    teamCount: t.teamIds.length,
    champion: t.championTeamId,
    championPhoto: t.championPhoto ?? "",
    championPhotoType: t.championPhotoType ?? "wide",
  }));
}

export async function getTournament(tournamentId) {
  const tournament = await Tournament.findById(tournamentId)
    .populate("gameId", "code name")
    .populate("teamIds", TEAM_FIELDS)
    .populate("championTeamId", TEAM_FIELDS)
    .lean();
  if (!tournament) throw notFound("Tournament");

  const { gameId, teamIds, championTeamId, stages, ...rest } = tournament;
  return {
    ...rest,
    game: gameId,
    stages: byOrder(stages).map(stageInfo),
    teams: teamIds,
    champion: championTeamId,
  };
}

// Given stage, or else the latest stage that has started, or else the first stage.
async function pickStage(tournament, stageId) {
  if (tournament.stages.length === 0) {
    throw new HttpError(404, "This tournament has no stages yet");
  }
  if (stageId) {
    const stage = tournament.stages.find((s) => s._id.equals(stageId));
    if (!stage) throw new HttpError(400, "stageId is not a stage of this tournament");
    return stage;
  }
  const startedIds = await Match.distinct("stageId", {
    tournamentId: tournament._id,
    status: { $in: ["live", "finished"] },
  });
  const started = new Set(startedIds.map(String));
  const stages = byOrder(tournament.stages);
  return stages.findLast((s) => started.has(String(s._id))) ?? stages[0];
}

function pickDay(stage, dayId) {
  if (!dayId) return null;
  const day = (stage.days ?? []).find((d) => d._id.equals(dayId));
  if (!day) throw new HttpError(400, "dayId is not a day of this stage");
  return day;
}

// Overall points table of one stage: all its days together, or one day with dayId. Only finished matches count, unless withLive.
// withLive: also add the points of the stage's live match so far (the public overall table).
export async function getStandings(tournamentId, stageId = null, { withLive = false, dayId = null } = {}) {
  const tournament = await findTournament(tournamentId);
  const stage = await pickStage(tournament, stageId);
  const day = pickDay(stage, dayId);
  const scope = { tournamentId: tournament._id, stageId: stage._id, ...(day ? { dayId: day._id } : {}) };

  const matches = await Match.find({ ...scope, status: "finished" })
    .sort({ startTime: 1 })
    .select("_id")
    .lean();
  const liveMatches = withLive
    ? await Match.find({ ...scope, status: "live" })
        .sort({ startTime: 1 })
        .select("_id number")
        .lean()
    : [];
  const matchIds = [...matches, ...liveMatches].map((m) => m._id);
  const [stats, matchCount, stageMatch] = await Promise.all([
    MatchTeamStat.find({ matchId: { $in: matchIds } }).lean(),
    Match.countDocuments(scope),
    Match.exists({ tournamentId: tournament._id, stageId: stage._id }),
  ]);

  // The stage's teams (or all the tournament's; none while they are not known), plus any team that played in it.
  const announced = announcedTeamIds(stage, tournament, { hasMatches: Boolean(stageMatch) });
  const teamIds = new Set([...announced, ...stats.map((s) => s.teamId)].map(String));
  const teams = await Team.find({ _id: { $in: [...teamIds] } }).select(TEAM_FIELDS).lean();

  return {
    tournament: { _id: tournament._id, name: tournament.name },
    stage: stageInfo(stage),
    day: day ? dayInfo(day) : null, // null = the whole stage
    stages: byOrder(tournament.stages).map(stageInfo),
    matchesPlayed: matches.length,
    matchCount, // all matches of the stage (or day), also the upcoming ones
    liveMatches: liveMatches.map((m) => ({ _id: m._id, number: m.number })),
    rows: buildStandings({
      teams,
      matches,
      stats,
      liveMatchIds: liveMatches.map((m) => m._id),
      championRush: day ? null : (stage.championRush ?? null), // counted over the whole stage
    }),
  };
}

// Players with the most kills in finished matches (one stage, or the whole tournament).
export async function getTopFraggers(tournamentId, { stageId, limit }) {
  const tournament = await findTournament(tournamentId);
  const filter = { tournamentId: tournament._id, status: "finished" };
  if (stageId) filter.stageId = (await pickStage(tournament, stageId))._id;
  const matchIds = await Match.distinct("_id", filter);

  const rows = await MatchPlayerStat.aggregate([
    { $match: { matchId: { $in: matchIds } } },
    {
      $group: {
        _id: "$playerId",
        teamId: { $last: "$teamId" },
        matches: { $sum: 1 },
        kills: { $sum: "$kills" },
        totalDamage: { $sum: "$damage" },
        damageMatches: { $sum: { $cond: [{ $eq: ["$damage", null] }, 0, 1] } },
        knocks: { $sum: "$knocks" },
        knockMatches: { $sum: { $cond: [{ $eq: ["$knocks", null] }, 0, 1] } },
      },
    },
    { $sort: { kills: -1, totalDamage: -1, _id: 1 } },
    { $limit: limit },
  ]);

  const [players, teams] = await Promise.all([
    Player.find({ _id: { $in: rows.map((r) => r._id) } }).select(PLAYER_FIELDS).lean(),
    Team.find({ _id: { $in: rows.map((r) => r.teamId) } }).select(TEAM_FIELDS).lean(),
  ]);
  const find = (list, id) => list.find((doc) => doc._id.equals(id)) ?? null;

  return rows.map((row, index) => ({
    rank: index + 1,
    player: find(players, row._id),
    team: find(teams, row.teamId),
    matches: row.matches,
    kills: row.kills,
    avgDamage: row.damageMatches > 0 ? Math.round(row.totalDamage / row.damageMatches) : null,
    knocks: row.knockMatches > 0 ? row.knocks : null, // null until knocks are entered
  }));
}
