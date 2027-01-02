import { Match, MatchPlayerStat, Player, Tournament } from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { notFound } from "../utils/http.js";
import { hideUnknownJoinDates } from "./manage/rosterRules.js";
import { findPlayerRanks } from "./playerRankingService.js";
import { searchPlayers } from "./playerSearch.js";
import { summarizeOverall, summarizePlayerStats, summarizeTypedStats } from "./playerStats.js";
import { TEAM_FIELDS } from "./selects.js";
import { getStandings } from "./tournamentService.js";

// Players of a game (free agents too) or of one team, by in-game name.
// With `search`: the best matches first (see playerSearch.js). A free agent has team: null.
export async function listPlayers({ gameId, teamId, search, limit }) {
  const query = Player.find(teamId ? { teamId } : { gameId })
    .select("ign photo role teamId realName")
    .sort({ ign: 1 })
    .populate("teamId", TEAM_FIELDS);
  if (!search) query.limit(limit);

  const players = (await query.lean()).map(({ teamId: team, ...player }) => ({ ...player, team }));
  const found = search ? searchPlayers(players, search).slice(0, limit) : players;
  return found.map(({ realName, ...player }) => player);
}

export async function getPlayer(playerId) {
  const player = await Player.findById(playerId)
    .populate("gameId", "code name")
    .populate("teamId", TEAM_FIELDS)
    .populate("careerHistory.teamId", TEAM_FIELDS)
    .lean();
  if (!player) throw notFound("Player");

  // Only finished matches count towards career numbers.
  const allStats = await MatchPlayerStat.find({ playerId }).lean();
  const finished = await Match.find({
    _id: { $in: allStats.map((s) => s.matchId) },
    status: "finished",
  })
    .select("tournamentId startTime mvpPlayerId")
    .lean();
  const matchById = new Map(finished.map((m) => [String(m._id), m]));
  const mvpMatchIds = new Set(finished.filter((m) => m.mvpPlayerId?.equals(playerId)).map((m) => String(m._id)));
  const startOf = (stat) => matchById.get(String(stat.matchId)).startTime;
  const stats = allStats
    .filter((stat) => matchById.has(String(stat.matchId)))
    .sort((a, b) => startOf(a) - startOf(b));

  const statsByTournament = groupBy(stats, (s) => matchById.get(String(s.matchId)).tournamentId);
  const tournaments = await Tournament.find({ _id: { $in: [...statsByTournament.keys()] } })
    .select("name status startDate")
    .sort({ startDate: -1 })
    .lean();

  const tournamentHistory = await Promise.all(
    tournaments.map(async (tournament) => {
      const rows = statsByTournament.get(String(tournament._id));
      const teamId = rows.at(-1).teamId; // the team in the player's latest match
      const standings = await getStandings(tournament._id);
      const teamRow = standings.rows.find((row) => row.team._id.equals(teamId));
      return {
        tournament,
        stage: standings.stage,
        teamRank: teamRow?.rank ?? null,
        ...summarizePlayerStats(rows, { mvpMatchIds }),
      };
    }),
  );

  // Tournaments typed in the admin panel have no page on the site: _id null, only a name.
  const typedHistory = (player.typedStats?.tournaments ?? []).map((row) => ({
    tournament: { _id: null, name: row.name },
    stage: null,
    teamRank: null,
    ...summarizeTypedStats(row),
  }));

  const { teamId: team, gameId: game, careerHistory, ...bio } = player;
  return {
    ...bio,
    ranks: await findPlayerRanks(game.code, player._id),
    team, // null = free agent
    game,
    // A team that was deleted later has no page any more, so its entry is left out.
    // from: null = the joining date is not known.
    careerHistory: hideUnknownJoinDates(
      careerHistory.filter((entry) => entry.teamId),
      player.createdAt,
    ).map(({ teamId: careerTeam, ...entry }) => ({ ...entry, team: careerTeam })),
    stats: summarizeOverall(stats, player.typedStats, { mvpMatchIds }),
    tournamentHistory: [...tournamentHistory, ...typedHistory],
  };
}
