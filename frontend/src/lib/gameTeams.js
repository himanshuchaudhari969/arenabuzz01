// The teams loaded for one game: loaded = { game, teams } or null (nothing loaded yet).
// Returns null while nothing is loaded, or when the teams are for another game. The game can
// be undefined at first (the player page knows it only after the player loads).
export function teamsForGame(loaded, game) {
  return loaded && loaded.game === game ? loaded.teams : null;
}
