// Pure helper for the one-time "players belong to a game" migration.
// Returns the players whose gameId is missing, with the game of their team.
export function playerGameUpdates(players, teams) {
  const gameOfTeam = new Map(teams.map((team) => [String(team._id), team.gameId]));
  return players
    .filter((player) => !player.gameId && player.teamId && gameOfTeam.has(String(player.teamId)))
    .map((player) => ({ playerId: player._id, gameId: gameOfTeam.get(String(player.teamId)) }));
}
