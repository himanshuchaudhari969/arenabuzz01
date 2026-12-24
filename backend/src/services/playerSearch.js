// Forgiving player search. Pure functions, no database.
// Matches the in-game name, real name and team ("xzy", "ns xzy", "nongshim"), ignores capitals,
// dots and accents ("guizao" finds Guizão), and allows a small typo ("xyz" finds XZY).

const plain = (text) =>
  (text ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
const words = (text) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const joined = (text) => words(text).join("");

// How many typos a word may have. Short words get none, or everything would match.
const allowedTypos = (word) => (word.length < 3 ? 0 : word.length < 6 ? 1 : 2);

// Edits to turn a into b: add, remove or change a letter, or swap two neighbours.
export function typoDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + change);
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      if (swapped) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

// "NS.XZY" → full "nsxzy", nick "xzy"
function searchable({ ign, realName, team }) {
  const parts = words(ign.includes(".") ? ign.slice(ign.indexOf(".") + 1) : ign);
  const tag = words(team?.shortName);
  return {
    full: joined(ign),
    nick: parts.join(""),
    names: [joined(ign), joined(realName)],
    tag: tag.join(""),
    teamName: joined(team?.name),
  };
}

// Lower is better; null = no match.
function directRank(target, queryWords) {
  const query = queryWords.join("");
  if (query === target.nick || query === target.full) return 0;
  if (query === target.tag) return 1;
  if (target.nick.startsWith(query)) return 2;
  if (target.names.some((name) => name.includes(query))) return 3;
  if (target.teamName.includes(query)) return 4;
  const everyWord = queryWords.every(
    (word) => word === target.tag || [...target.names, target.teamName].some((text) => text.includes(word)),
  );
  return everyWord ? 5 : null;
}

const sameLetters = (a, b) => [...a].sort().join("") === [...b].sort().join("");

// Letters in the wrong order ("xyz" for XZY) are a likelier slip than a wrong letter, so they come first.
function typoRank(target, queryWords) {
  const close = (word, text) => typoDistance(word, text) <= allowedTypos(word);
  const query = queryWords.join("");
  if ([target.nick, target.full].some((name) => close(query, name))) {
    return [target.nick, target.full].some((name) => sameLetters(query, name)) ? 0 : 1;
  }
  if (queryWords.length < 2) return null;
  // "ns xyz": the team must be right, the name may have a typo.
  const everyWord = queryWords.every(
    (word) => word === target.tag || target.teamName.includes(word) || close(word, target.nick),
  );
  return everyWord ? 2 : null;
}

// players: [{ ign, realName, team: { name, shortName } | null }]. Best matches first.
// Typo matches are used only when nothing matches as typed.
export function searchPlayers(players, search) {
  const queryWords = words(search);
  if (queryWords.length === 0) return [];
  const targets = players.map((player) => ({ player, target: searchable(player) }));
  for (const rankOf of [directRank, typoRank]) {
    const found = targets
      .map(({ player, target }) => ({ player, rank: rankOf(target, queryWords) }))
      .filter((row) => row.rank !== null);
    if (found.length > 0) {
      return found
        .sort((a, b) => a.rank - b.rank || a.player.ign.localeCompare(b.player.ign))
        .map((row) => row.player);
    }
  }
  return [];
}
