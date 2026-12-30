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

// The site stamps the moment a team is given to a player. For a player's first team that says nothing about
// when they really joined it, so that date is null until the admin types the real one.
// A typed date has no time of day (midnight UTC), so it is always shown.
const isStamped = (from) => new Date(from).getTime() % 86_400_000 !== 0;
const isAddedMoment = (from, createdAt) => Math.abs(new Date(from) - new Date(createdAt)) < 60_000;

export function hideUnknownJoinDates(careerHistory, createdAt) {
  const first = Math.min(...careerHistory.map((entry) => new Date(entry.from).getTime()));
  const isUnknown = ({ from }) =>
    isStamped(from) && (new Date(from).getTime() === first || isAddedMoment(from, createdAt));
  return careerHistory.map((entry) => (isUnknown(entry) ? { ...entry, from: null } : entry));
}

// May the admin save this team history? Moving to another team is a transfer, not an edit here.
export function checkCareer({ career, currentTeamId, now }) {
  const isCurrent = (entry) => currentTeamId !== null && String(entry.teamId) === String(currentTeamId);
  const open = career.filter((entry) => entry.to === null);
  if (open.some((entry) => !isCurrent(entry)) || open.length > 1) {
    return "Only the current team can be without a leaving date";
  }
  if (currentTeamId !== null && open.length === 0) {
    return "The current team must stay in the list, without a leaving date";
  }
  if (career.some((entry) => entry.from > now || entry.to > now)) return "Dates cannot be in the future";
  return null;
}

export function playerDeleteBlock({ ign, statCount, killCount }) {
  if (statCount > 0 || killCount > 0) {
    return `${ign} has match history, so it cannot be deleted. Release the player instead.`;
  }
  return null;
}

export function teamDeleteBlock({ name, playerCount, tournamentCount, statCount, inRanking = false }) {
  if (playerCount > 0) return `${name} still has players. Move or release them first.`;
  if (tournamentCount > 0) return `${name} is in a tournament, so it cannot be deleted.`;
  if (statCount > 0) return `${name} has match history, so it cannot be deleted.`;
  if (inRanking) return `${name} is in the team ranking, so it cannot be deleted.`;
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
