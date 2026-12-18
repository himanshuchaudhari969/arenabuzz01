import { Match, MatchPlayerStat, Player, Team, Tournament } from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { notFound } from "../utils/http.js";
import { summarizePlayerStats } from "./playerStats.js";
import { TEAM_FIELDS } from "./selects.js";
import { getStandings } from "./tournamentService.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Players of a game or a team, optionally filtered by in-game name.
export async function listPlayers({ gameId, teamId, search, limit }) {
  const teamIds = teamId ? [teamId] : await Team.distinct("_id", { gameId });
  const filter = { teamId: { $in: teamIds } };
  if (search) filter.ign = { $regex: escapeRegex(search), $options: "i" };

  const players = await Player.find(filter)
    .select("ign photo role teamId")
    .sort({ ign: 1 })
    .limit(limit)
    .populate("teamId", TEAM_FIELDS)
    .lean();
  return players.map(({ teamId: team, ...player }) => ({ ...player, team }));
}

export async function getPlayer(playerId) {
  const player = await Player.findById(playerId)
    .populate({
      path: "teamId",
      select: `${TEAM_FIELDS} gameId`,
      populate: { path: "gameId", select: "code name" },
    })
    .populate("careerHistory.teamId", TEAM_FIELDS)
    .lean();
  if (!player) throw notFound("Player");

  // Only finished matches count towards career numbers.
  const allStats = await MatchPlayerStat.find({ playerId }).lean();
  const finished = await Match.find({
    _id: { $in: allStats.map((s) => s.matchId) },
    status: "finished",
  })
    .select("tournamentId startTime")
    .lean();
  const matchById = new Map(finished.map((m) => [String(m._id), m]));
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
        ...summarizePlayerStats(rows),
      };
    }),
  );

  const { teamId: team, careerHistory, ...bio } = player;
  const { gameId: game, ...teamInfo } = team;
  return {
    ...bio,
    team: teamInfo,
    game,
    careerHistory: careerHistory.map(({ teamId: careerTeam, ...entry }) => ({
      ...entry,
      team: careerTeam,
    })),
    stats: summarizePlayerStats(stats),
    tournamentHistory,
  };
}
