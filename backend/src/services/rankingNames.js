import { typoDistance } from "./playerSearch.js";

// Pure rules for "is this player on the site the one in the ranking?". The admin always decides:
// these only find the names worth asking about.

// "8BIT.Harsh" → "harsh": without the team tag, capitals and signs.
export const nickKey = (ign) =>
  ign
    .slice(ign.indexOf(".") + 1)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

// "Yash" and "Yash18", "Kratos" and "KratosOP", "Zereff" and "Zeref". Short names must be the same.
export function mayBeSamePlayer(name, ign) {
  const [short, long] = [nickKey(name), nickKey(ign)].sort((a, b) => a.length - b.length);
  if (short === long) return true;
  if (short.length < 4) return false;
  return long.startsWith(short) || (short.length >= 5 && typoDistance(short, long) === 1);
}

/**
 * rows:    one ranking's rows, [{ name, matches, finishes, playerId, notPlayerIds }]
 * players: every player of the game
 * Returns [{ name, matches, finishes, player }]: a row without a player on the site, and a player
 * without a row whose name fits. A pair the admin said no to is not asked again.
 */
export function rankingQuestions(rows, players) {
  const ids = new Set(players.map((player) => String(player._id)));
  const isLinked = (row) => row.playerId && ids.has(String(row.playerId));
  const taken = new Set(rows.filter(isLinked).map((row) => String(row.playerId)));
  const free = players.filter((player) => !taken.has(String(player._id)));
  return rows
    .filter((row) => !isLinked(row))
    .flatMap(({ name, matches, finishes, notPlayerIds = [] }) => {
      const refused = new Set(notPlayerIds.map(String));
      return free
        .filter((player) => !refused.has(String(player._id)) && mayBeSamePlayer(name, player.ign))
        .map((player) => ({ name, matches, finishes, player }));
    });
}
