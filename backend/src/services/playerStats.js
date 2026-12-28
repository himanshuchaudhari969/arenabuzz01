const round2 = (value) => Math.round(value * 100) / 100;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const entered = (field) => (row) => row[field] !== null && row[field] !== undefined;

// The match with the most kills (the same kills → more knocks), or null without matches.
function bestMatch(rows) {
  const [best] = [...rows].sort((a, b) => b.kills - a.kills || (b.knocks ?? -1) - (a.knocks ?? -1));
  return best ? { kills: best.kills, knocks: best.knocks ?? null } : null;
}

// Per-match averages are exact: the page rounds them, once, to the decimals it shows.
// Pure summary of a player's MatchPlayerStat rows. Damage and knocks are entered after the match,
// so their averages use only the matches that have them. mvpMatchIds: ids of the matches this player was MVP of.
export function summarizePlayerStats(rows, { mvpMatchIds = new Set() } = {}) {
  const kills = sum(rows, "kills");
  const deaths = rows.filter((row) => !row.alive).length;
  const damageRows = rows.filter(entered("damage"));
  const knockRows = rows.filter(entered("knocks"));
  const perMatch = (total, count) => (count > 0 ? total / count : null);

  return {
    matches: rows.length,
    kills,
    killsPerMatch: perMatch(kills, rows.length),
    knocks: knockRows.length > 0 ? sum(knockRows, "knocks") : null,
    knocksPerMatch: perMatch(sum(knockRows, "knocks"), knockRows.length),
    deaths,
    deathsPerMatch: perMatch(deaths, rows.length),
    mvps: rows.filter((row) => mvpMatchIds.has(String(row.matchId))).length,
    best: bestMatch(rows),
    kd: deaths > 0 ? round2(kills / deaths) : kills,
    avgDamage: damageRows.length > 0 ? Math.round(sum(damageRows, "damage") / damageRows.length) : null,
  };
}

// One typed tournament in the shape of summarizePlayerStats.
export function summarizeTypedStats({ matches, kills, knocks = null, deaths, mvps }) {
  return {
    matches,
    kills,
    killsPerMatch: kills / matches,
    knocks,
    knocksPerMatch: knocks === null ? null : knocks / matches,
    deaths,
    deathsPerMatch: deaths / matches,
    mvps,
    best: null,
    kd: deaths > 0 ? round2(kills / deaths) : kills,
    avgDamage: null,
  };
}

// The overall numbers: the player's matches on the site plus the typed tournaments.
export function summarizeOverall(rows, typedStats, { mvpMatchIds } = {}) {
  const site = summarizePlayerStats(rows, { mvpMatchIds });
  const typed = typedStats?.tournaments ?? [];
  if (typed.length === 0) return site;

  const total = (field) => site[field] + sum(typed, field);
  const [matches, kills, deaths, mvps] = ["matches", "kills", "deaths", "mvps"].map(total);
  // Knocks can be unknown, so their average uses only the matches that have them.
  const typedKnocks = typed.filter(entered("knocks"));
  const knockMatches = rows.filter(entered("knocks")).length + sum(typedKnocks, "matches");
  const knocks = knockMatches > 0 ? (site.knocks ?? 0) + sum(typedKnocks, "knocks") : null;
  const typedBest = { kills: typedStats.bestKills, knocks: typedStats.bestKnocks };

  return {
    ...site,
    matches,
    kills,
    killsPerMatch: kills / matches,
    knocks,
    knocksPerMatch: knocks === null ? null : knocks / knockMatches,
    deaths,
    deathsPerMatch: deaths / matches,
    mvps,
    best: bestMatch([site.best, typedBest].filter((best) => entered("kills")(best ?? {}))),
    kd: deaths > 0 ? round2(kills / deaths) : kills,
  };
}
