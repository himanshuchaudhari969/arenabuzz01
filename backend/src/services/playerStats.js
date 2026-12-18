// Pure summary of a player's MatchPlayerStat rows.
export function summarizePlayerStats(rows) {
  const kills = rows.reduce((sum, row) => sum + row.kills, 0);
  const deaths = rows.filter((row) => !row.alive).length;
  const damageRows = rows.filter((row) => row.damage !== null && row.damage !== undefined);
  const totalDamage = damageRows.reduce((sum, row) => sum + row.damage, 0);

  return {
    matches: rows.length,
    kills,
    deaths,
    kd: deaths > 0 ? Math.round((kills / deaths) * 100) / 100 : kills,
    avgDamage: damageRows.length > 0 ? Math.round(totalDamage / damageRows.length) : null,
  };
}
