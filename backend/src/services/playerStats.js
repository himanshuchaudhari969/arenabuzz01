const round2 = (value) => Math.round(value * 100) / 100;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const entered = (field) => (row) => row[field] !== null && row[field] !== undefined;

// The match with the most kills (the same kills → more knocks), or null without matches.
function bestMatch(rows) {
  const [best] = [...rows].sort((a, b) => b.kills - a.kills || (b.knocks ?? -1) - (a.knocks ?? -1));
  return best ? { kills: best.kills, knocks: best.knocks ?? null } : null;
}

// Pure summary of a player's MatchPlayerStat rows. Damage and knocks are entered after the match,
// so their averages use only the matches that have them. mvpMatchIds: ids of the matches this player was MVP of.
export function summarizePlayerStats(rows, { mvpMatchIds = new Set() } = {}) {
  const kills = sum(rows, "kills");
  const deaths = rows.filter((row) => !row.alive).length;
  const damageRows = rows.filter(entered("damage"));
  const knockRows = rows.filter(entered("knocks"));
  const perMatch = (total, count) => (count > 0 ? round2(total / count) : null);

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
