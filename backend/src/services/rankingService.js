import { Match, MatchTeamStat, RankingBase, Team, Tournament } from "../models/index.js";
import { HttpError } from "../utils/http.js";
import { findGameByCode } from "./gameService.js";
import { buildRanking, MIN_MATCHES } from "./ranking.js";
import { TEAM_FIELDS } from "./selects.js";

// The team ranking of one game. Empty until the admin has saved the starting numbers.
export async function getRanking(gameCode) {
  const game = await findGameByCode(gameCode);
  const base = await RankingBase.findOne({ gameId: game._id }).lean();
  if (!base) return { minMatches: MIN_MATCHES, startsAt: null, rows: [] };

  const played = await playedSince(game._id, base.startsAt);
  const teamIds = [...base.rows, ...played].map((row) => row.teamId);
  const teams = await Team.find({ _id: { $in: teamIds } }).select(TEAM_FIELDS).lean();
  return {
    minMatches: MIN_MATCHES,
    startsAt: base.startsAt,
    rows: buildRanking({ teams, baseRows: base.rows, played }),
  };
}

// Points of the finished matches on the site since the ranking started, per team and stage name.
async function playedSince(gameId, startsAt) {
  const tournaments = await Tournament.find({ gameId }).select("stages").lean();
  const stageNames = new Map(tournaments.flatMap((t) => t.stages.map((s) => [String(s._id), s.name])));
  const matches = await Match.find({
    tournamentId: { $in: tournaments.map((t) => t._id) },
    status: "finished",
    startTime: { $gte: startsAt },
  })
    .select("stageId")
    .lean();
  const stageOf = new Map(matches.map((m) => [String(m._id), stageNames.get(String(m.stageId)) ?? ""]));
  const stats = await MatchTeamStat.find({ matchId: { $in: matches.map((m) => m._id) } }).lean();
  return sumByStage(stats, stageOf);
}

// stats: MatchTeamStat rows, stageOf: Map of match id to stage name.
export function sumByStage(stats, stageOf) {
  const rows = new Map();
  for (const stat of stats) {
    const stage = stageOf.get(String(stat.matchId));
    const key = `${stat.teamId}|${stage}`;
    const row = rows.get(key) ?? { teamId: stat.teamId, stage, matches: 0, wins: 0, points: 0 };
    row.points += stat.totalPts;
    if (stat.placement !== null) row.matches += 1; // null: the team did not play this match
    if (stat.placement === 1) row.wins += 1;
    rows.set(key, row);
  }
  return [...rows.values()];
}

// The starting numbers, for the admin form.
export async function getRankingBase(gameCode) {
  const game = await findGameByCode(gameCode);
  const base = await RankingBase.findOne({ gameId: game._id }).lean();
  return { startsAt: base?.startsAt ?? null, rows: base?.rows ?? [] };
}

// Replaces the starting numbers. The ranking counts the site's matches from the first save on;
// restart: count them from now instead (for numbers that already include the matches so far).
export async function saveRankingBase(gameCode, { rows, restart }) {
  const game = await findGameByCode(gameCode);
  const known = await Team.countDocuments({ gameId: game._id, _id: { $in: rows.map((r) => r.teamId) } });
  if (known !== rows.length) throw new HttpError(400, `A team in the list is not a ${game.name} team`);

  const now = new Date();
  await RankingBase.updateOne(
    { gameId: game._id },
    restart ? { $set: { rows, startsAt: now } } : { $set: { rows }, $setOnInsert: { startsAt: now } },
    { upsert: true, runValidators: true },
  );
  return getRankingBase(gameCode);
}
