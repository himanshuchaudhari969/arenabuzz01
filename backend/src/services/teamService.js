import { Match, MatchPlayerStat, MatchTeamStat, Player, Team, Tournament } from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { notFound } from "../utils/http.js";
import { hideUnknownJoinDates } from "./manage/rosterRules.js";
import { matchSummary } from "./matchService.js";
import { getRanking, RANKING_LISTS } from "./rankingService.js";
import { PLAYER_FIELDS, TEAM_FIELDS } from "./selects.js";
import { mergeResults, playedTournaments, summarizeTeam, teamTitles } from "./teamStats.js";
import { getStandings } from "./tournamentService.js";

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

  const [squad, teamStats, playerStats, ranks] = await Promise.all([
    Player.find({ teamId }).select(`${PLAYER_FIELDS} careerHistory createdAt`).lean(),
    MatchTeamStat.find({ teamId }).lean(),
    MatchPlayerStat.find({ teamId }).select("matchId knocks").lean(),
    findRanks(team),
  ]);
  const matches = await Match.find({ _id: { $in: teamStats.map((s) => s.matchId) }, status: "finished" })
    .sort({ startTime: -1 })
    .lean();
  const tournaments = await Tournament.find({ _id: { $in: matches.map((m) => m.tournamentId) } })
    .sort({ startDate: -1 })
    .lean();

  const statOf = new Map(teamStats.map((s) => [String(s.matchId), s]));
  const recentMatches = matches.slice(0, RECENT_MATCHES).map((match) => {
    const stat = statOf.get(String(match._id));
    return {
      match: matchSummary(match, tournaments.find((t) => t._id.equals(match.tournamentId))),
      placement: stat.placement,
      finishPts: stat.finishPts,
      positionPts: stat.positionPts,
      penaltyPts: stat.penaltyPts ?? 0,
      totalPts: stat.totalPts,
    };
  });
  const playersOf = groupBy(playerStats, (s) => s.matchId);
  const played = matches.map((match) => {
    const { _id, name, stages } = tournaments.find((t) => t._id.equals(match.tournamentId));
    return {
      ...statOf.get(String(match._id)),
      startTime: match.startTime,
      tournament: { _id, name },
      stage: stages.find((s) => s._id.equals(match.stageId))?.name ?? "",
      // A match entered as a final result has no player numbers.
      knocks: playersOf.get(String(match._id))?.reduce((total, s) => total + (s.knocks ?? 0), 0) ?? null,
    };
  });
  const siteResults = await Promise.all(tournaments.map((t) => tournamentResult(t, matches, team._id)));
  const results = mergeResults(siteResults, team.typedStats?.tournaments);

  const { gameId, ...rest } = team;
  return {
    ...rest,
    game: gameId,
    ranks,
    stats: summarizeTeam(played, team.typedStats?.totals),
    played: playedTournaments(played, team.typedStats?.played, team.typedStats?.totals),
    results,
    titles: teamTitles(team.achievements, results),
    players: squad.map((player) => withJoinDate(player, team._id)),
    recentMatches,
  };
}

// The team's place in both rankings of its game; null when it is not ranked.
async function findRanks({ _id, gameId }) {
  const [india, global] = await Promise.all(RANKING_LISTS.map((list) => getRanking(gameId.code, list)));
  const rankIn = ({ rows }) => rows.find((row) => row.team._id.equals(_id))?.rank ?? null;
  return { india: rankIn(india), global: rankIn(global) };
}

// Where the team finished in the last stage it played. matches: its finished matches, newest first.
async function tournamentResult(tournament, matches, teamId) {
  const { stageId } = matches.find((m) => m.tournamentId.equals(tournament._id));
  const { stage, rows } = await getStandings(tournament._id, stageId);
  const isChampion = tournament.championTeamId?.equals(teamId);
  return {
    tournament: { _id: tournament._id, name: tournament.name },
    stage: stage.name,
    placement: isChampion ? 1 : rows.find((row) => row.team._id.equals(teamId)).rank,
    teamCount: rows.length,
    prizePool: tournament.prizePool,
    ongoing: tournament.status !== "completed",
  };
}

// since: when the player joined, or null when it is not known.
function withJoinDate({ careerHistory, createdAt, ...player }, teamId) {
  const current = hideUnknownJoinDates(careerHistory, createdAt).find((e) => e.to === null && e.teamId.equals(teamId));
  return { ...player, since: current?.from ?? null };
}
