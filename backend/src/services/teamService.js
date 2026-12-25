import { Match, MatchTeamStat, Player, Team, Tournament } from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { notFound } from "../utils/http.js";
import { matchSummary } from "./matchService.js";
import { PLAYER_FIELDS, TEAM_FIELDS } from "./selects.js";

const RECENT_MATCHES = 5;

// Teams of a game, or the squads of one tournament, each with its players.
export async function listTeams({ gameId, tournamentId }) {
  let filter = { gameId };
  if (tournamentId) {
    const tournament = await Tournament.findById(tournamentId).select("teamIds").lean();
    if (!tournament) throw notFound("Tournament");
    filter = { _id: { $in: tournament.teamIds } };
  }

  const teams = await Team.find(filter).select(`${TEAM_FIELDS} archived`).sort({ name: 1 }).lean();
  const players = await Player.find({ teamId: { $in: teams.map((t) => t._id) } })
    .select(`${PLAYER_FIELDS} teamId`)
    .lean();
  const playersByTeam = groupBy(players, (p) => p.teamId);

  return teams.map((team) => ({
    ...team,
    players: (playersByTeam.get(String(team._id)) ?? []).map(({ teamId, ...player }) => player),
  }));
}

export async function getTeam(teamId) {
  const team = await Team.findById(teamId).populate("gameId", "code name").lean();
  if (!team) throw notFound("Team");

  const [players, teamStats] = await Promise.all([
    Player.find({ teamId }).select(PLAYER_FIELDS).lean(),
    MatchTeamStat.find({ teamId }).lean(),
  ]);

  const matches = await Match.find({
    _id: { $in: teamStats.map((s) => s.matchId) },
    status: "finished",
  })
    .sort({ startTime: -1 })
    .limit(RECENT_MATCHES)
    .lean();
  const tournaments = await Tournament.find({ _id: { $in: matches.map((m) => m.tournamentId) } })
    .select("name stages")
    .lean();

  const recentMatches = matches.map((match) => {
    const tournament = tournaments.find((t) => t._id.equals(match.tournamentId));
    const stat = teamStats.find((s) => s.matchId.equals(match._id));
    return {
      match: matchSummary(match, tournament),
      placement: stat.placement,
      finishPts: stat.finishPts,
      positionPts: stat.positionPts,
      penaltyPts: stat.penaltyPts ?? 0,
      totalPts: stat.totalPts,
    };
  });

  const { gameId, ...rest } = team;
  return { ...rest, game: gameId, players, recentMatches };
}
