import {
  KillEvent,
  Match,
  MatchPlayerStat,
  MatchTeamStat,
  StatusEvent,
  Tournament,
} from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { notFound } from "../utils/http.js";
import { statusOf } from "./liveRules.js";
import { buildKillFeed, pickMvp, sortMatchTable } from "./matchTable.js";
import { PLAYER_FIELDS, TEAM_FIELDS } from "./selects.js";

export async function findMatch(matchId) {
  const match = await Match.findById(matchId).lean();
  if (!match) throw notFound("Match");
  return match;
}

// Short match info, used in lists and in other pages.
export function matchSummary(match, tournament) {
  const stage = tournament.stages.find((s) => s._id.equals(match.stageId));
  return {
    _id: match._id,
    number: match.number,
    map: match.map,
    status: match.status,
    startTime: match.startTime,
    zonePhase: match.zonePhase,
    tournament: { _id: tournament._id, name: tournament.name },
    stage: stage ? { _id: stage._id, name: stage.name } : null,
  };
}

const teamPoints = (row) => ({
  team: row.teamId,
  placement: row.placement,
  finishPts: row.finishPts,
  positionPts: row.positionPts,
  totalPts: row.totalPts,
});

// After a match ends nobody can be recalled, so "down" shows as "out".
const finalStatus = (stat, isFinished) => {
  const status = statusOf(stat);
  return isFinished && status === "down" ? "out" : status;
};

const playerLine = (stat, isFinished = false) => ({
  player: stat.playerId,
  kills: stat.kills,
  damage: stat.damage,
  knocks: stat.knocks,
  alive: stat.alive,
  status: finalStatus(stat, isFinished),
});

// Match cards: top 3 teams, winner with points (finished) and teams alive (live).
export async function listMatches({ gameId, status, tournamentId, limit }) {
  const tournaments = await Tournament.find(tournamentId ? { _id: tournamentId, gameId } : { gameId })
    .select("name stages")
    .lean();

  const filter = { tournamentId: { $in: tournaments.map((t) => t._id) } };
  if (status) filter.status = status;
  const matches = await Match.find(filter)
    .sort({ startTime: status === "upcoming" ? 1 : -1 })
    .limit(limit)
    .populate("mvpPlayerId", "ign")
    .lean();

  const liveIds = matches.filter((m) => m.status === "live").map((m) => m._id);
  const [teamStats, alivePlayers] = await Promise.all([
    MatchTeamStat.find({ matchId: { $in: matches.map((m) => m._id) } })
      .populate("teamId", TEAM_FIELDS)
      .lean(),
    MatchPlayerStat.find({ matchId: { $in: liveIds }, alive: true }).select("matchId teamId").lean(),
  ]);

  const statsByMatch = groupBy(teamStats, (stat) => stat.matchId);
  const aliveByMatch = groupBy(alivePlayers, (stat) => stat.matchId);
  const tournamentById = new Map(tournaments.map((t) => [String(t._id), t]));

  return matches.map((match) => {
    const key = String(match._id);
    const rows = sortMatchTable(statsByMatch.get(key) ?? []);
    const alive = aliveByMatch.get(key) ?? [];
    const winnerRow = match.status === "finished" ? rows.find((row) => row.placement === 1) : null;
    return {
      ...matchSummary(match, tournamentById.get(String(match.tournamentId))),
      mvp: match.mvpPlayerId,
      topTeams: rows.slice(0, 3).map(teamPoints),
      winner: winnerRow ? teamPoints(winnerRow) : null,
      teamsAlive: match.status === "live" ? new Set(alive.map((p) => String(p.teamId))).size : null,
    };
  });
}

// Everything the live match and match result pages need.
export async function getMatch(matchId) {
  const match = await findMatch(matchId);
  const [tournament, teamStats, playerStats] = await Promise.all([
    Tournament.findById(match.tournamentId)
      .select("name stages gameId pointsTable")
      .populate("gameId", "code name")
      .lean(),
    MatchTeamStat.find({ matchId }).populate("teamId", TEAM_FIELDS).lean(),
    MatchPlayerStat.find({ matchId }).populate("playerId", PLAYER_FIELDS).lean(),
  ]);

  const isFinished = match.status === "finished";
  const playersByTeam = groupBy(playerStats, (stat) => stat.teamId);
  const table = sortMatchTable(teamStats).map((row, index) => {
    const players = (playersByTeam.get(String(row.teamId._id)) ?? []).map((stat) => playerLine(stat, isFinished));
    return {
      rank: index + 1,
      ...teamPoints(row),
      aliveCount: players.filter((p) => p.alive).length,
      players,
    };
  });

  // A finished match has a saved MVP. A live match shows the best player so far.
  const mvpStat = match.mvpPlayerId
    ? playerStats.find((stat) => stat.playerId?._id.equals(match.mvpPlayerId))
    : match.status === "live"
      ? pickMvp(playerStats)
      : null;
  const mvpTeam = mvpStat && teamStats.find((row) => row.teamId._id.equals(mvpStat.teamId));

  return {
    ...matchSummary(match, tournament),
    game: tournament.gameId,
    recallEnabled: Boolean(match.recallEnabled),
    pointsTable: tournament.pointsTable,
    mvp: mvpStat ? { ...playerLine(mvpStat, isFinished), team: mvpTeam?.teamId ?? null } : null,
    teamsAlive: table.filter((row) => row.aliveCount > 0).length,
    totalTeams: table.length,
    playersAlive: playerStats.filter((stat) => stat.alive).length,
    totalPlayers: playerStats.length,
    table,
  };
}

export async function getKillFeed(matchId, limit) {
  await findMatch(matchId);
  const [events, knocks, teamStats, playerStats] = await Promise.all([
    KillEvent.find({ matchId }).sort({ time: 1, _id: 1 }).lean(),
    StatusEvent.find({ matchId, type: "knock" }).lean(),
    MatchTeamStat.find({ matchId }).populate("teamId", TEAM_FIELDS).lean(),
    MatchPlayerStat.find({ matchId }).populate("playerId", "ign").lean(),
  ]);
  return buildKillFeed({ events, knocks, teamStats, playerStats }).slice(0, limit);
}
