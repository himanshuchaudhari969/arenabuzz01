// Reads kill-feed text (from OCR) and works out who killed whom.
// Pure functions only, so they are easy to test. No network, no OCR here.

const DEFAULT_MIN_SCORE = 0.8; // how close an OCR word must be to a real IGN
const MAX_WORDS_PER_NAME = 3; // an IGN can be split into up to 3 OCR words
const KNOCK = /knock/i; // a knock is not an elimination, so these lines are skipped

// OCR often mixes up these characters. Map both sides the same way before comparing.
const LOOK_ALIKE = { 0: "o", 1: "i", l: "i", "|": "i", 5: "s", 8: "b" };

export function normalizeName(text) {
  return String(text)
    .toLowerCase()
    .replace(/[01l|58]/g, (ch) => LOOK_ALIKE[ch])
    .replace(/[^a-z0-9]/g, "");
}

function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

// 1 = same name, 0 = nothing alike.
export function similarity(a, b) {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return 0;
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

/**
 * Every player of the match, with team and alive flag.
 * `match` is the shape GET /api/admin/matches/:id returns (match.table[].players[]).
 * Dead players stay in: a feed line stays on screen for a few seconds after the kill.
 */
export function rosterFromMatch(match) {
  return match.table.flatMap((row) =>
    row.players.map((line) => ({
      playerId: String(line.player._id),
      teamId: String(row.team._id),
      ign: line.player.ign,
      alive: line.alive,
    })),
  );
}

// Every player named in one feed line, left to right.
function findPlayers(text, roster, minScore) {
  const words = text.split(/\s+/).filter(Boolean);
  const candidates = [];
  for (const player of roster) {
    for (let start = 0; start < words.length; start += 1) {
      for (let size = 1; size <= MAX_WORDS_PER_NAME && start + size <= words.length; size += 1) {
        const score = similarity(words.slice(start, start + size).join(""), player.ign);
        if (score >= minScore) candidates.push({ player, start, end: start + size, score });
      }
    }
  }

  // Best matches first; one word belongs to one player only.
  candidates.sort((a, b) => b.score - a.score);
  const used = new Set();
  const taken = new Set();
  const found = [];
  for (const candidate of candidates) {
    const span = [];
    for (let i = candidate.start; i < candidate.end; i += 1) span.push(i);
    if (taken.has(candidate.player.playerId) || span.some((i) => used.has(i))) continue;
    span.forEach((i) => used.add(i));
    taken.add(candidate.player.playerId);
    found.push(candidate);
  }
  return found.sort((a, b) => a.start - b.start).map((candidate) => candidate.player);
}

/**
 * Turns OCR lines into kills. The feed shows "killer ... victim" on one line.
 * Returns { kills: [{ killerId, victimId, line }], unsure: [line] }.
 * "unsure" lines name a player but cannot be read safely; a person should check them.
 */
export function parseKillFeed(lines, roster, { minScore = DEFAULT_MIN_SCORE } = {}) {
  const kills = [];
  const unsure = [];
  const victims = new Set();

  for (const raw of lines) {
    const text = String(raw).trim();
    if (!text || KNOCK.test(text)) continue;

    const players = findPlayers(text, roster, minScore);
    if (players.length === 0) continue; // not a feed line (score bar, ads, chat)

    const [killer, victim] = players;
    if (players.length !== 2 || killer.teamId === victim.teamId) {
      unsure.push(text);
      continue;
    }
    if (victims.has(victim.playerId) || !victim.alive) continue; // already saved
    if (!killer.alive) {
      unsure.push(text);
      continue;
    }
    victims.add(victim.playerId);
    kills.push({ killerId: killer.playerId, victimId: victim.playerId, line: text });
  }
  return { kills, unsure };
}
