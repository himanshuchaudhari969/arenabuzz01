// Pure rules for managing teams and players. No database here, so they are easy to test.
// The admin services (teamAdmin.js, playerAdmin.js) load the data and apply these.

export const MAX_STARTERS = 4; // a live match takes these 4 players of each team

const isStarter = (role) => role !== "Substitute";

// IGNs are compared without outer spaces and without caring about capitals.
export const ignKey = (ign) => ign.trim().toLowerCase();

// The first IGN that appears twice, or null.
export function findDuplicateIgn(igns) {
  const seen = new Set();
  for (const ign of igns) {
    const key = ignKey(ign);
    if (seen.has(key)) return ign;
    seen.add(key);
  }
  return null;
}

// Would giving `playerId` (null = a new player) this role on this team make more than 4 starters?
export function checkStarterLimit({ teamName, teamPlayers, playerId, role }) {
  const others = teamPlayers.filter((p) => String(p._id) !== String(playerId) && isStarter(p.role));
  if (isStarter(role) && others.length >= MAX_STARTERS) {
    return `${teamName} already has ${MAX_STARTERS} starters. Make someone a Substitute first.`;
  }
  return null;
}

// Career after a move. The open entry (to = null) ends now; a new one starts if there is a new team.
// toTeamId null = released (free agent). Returns a new array.
export function transferCareer(careerHistory, { toTeamId, role, now }) {
  const next = careerHistory.map((entry) => (entry.to == null ? { ...entry, to: now } : entry));
  if (toTeamId) next.push({ teamId: toTeamId, role, from: now, to: null });
  return next;
}

// A role change on the current team shows in the open career entry.
export function setOpenRole(careerHistory, role) {
  return careerHistory.map((entry) => (entry.to == null ? { ...entry, role } : entry));
}

export function playerDeleteBlock({ ign, statCount, killCount }) {
  if (statCount > 0 || killCount > 0) {
    return `${ign} has match history, so it cannot be deleted. Release the player instead.`;
  }
  return null;
}

export function teamDeleteBlock({ name, playerCount, tournamentCount, statCount }) {
  if (playerCount > 0) return `${name} still has players. Move or release them first.`;
  if (tournamentCount > 0) return `${name} is in a tournament, so it cannot be deleted.`;
  if (statCount > 0) return `${name} has match history, so it cannot be deleted.`;
  return null;
}

// A team leaves the site's pickers when archived. It must not be in a tournament that is still
// to be played, because its matches would have no players.
export function teamArchiveBlock({ name, archived, openTournamentNames }) {
  if (archived) return `${name} is already archived`;
  const count = openTournamentNames.length;
  if (count === 0) return null;
  const names = openTournamentNames.join(", ");
  return count === 1
    ? `${name} is in ${names}, which is not finished. Remove it there first, or wait until it ends.`
    : `${name} is in ${names}, which are not finished. Remove it there first, or wait until they end.`;
}
