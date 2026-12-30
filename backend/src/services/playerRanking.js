// Pure calculation of the player ranking of one game.
const round2 = (value) => Math.round(value * 100) / 100;

/**
 * baseRows: starting numbers in rank order, [{ name, playerId, matches, finishes, kd, mvps, score }]
 * players:  documents of the linked players (playerId null = no profile on the site)
 * played:   one row per player and match on the site since then, [{ playerId, kills, alive, mvp }]
 *
 * Matches, finishes, K/D and MVPs grow with every match. The score stays as typed: how it is
 * calculated is not known yet. Best score first; the same score keeps the typed order.
 */
export function buildPlayerRanking({ baseRows, players, played }) {
  const playerById = new Map(players.map((player) => [String(player._id), player]));
  const rows = baseRows.map(({ name, playerId, matches, finishes, kd, mvps, score }) => {
    const player = (playerId && playerById.get(String(playerId))) || null;
    const mine = player ? played.filter((row) => String(row.playerId) === String(playerId)) : [];
    const kills = mine.reduce((total, row) => total + row.kills, 0);
    // The list has K/D but no deaths, so they are worked out from it.
    const deaths = (kd > 0 ? finishes / kd : matches) + mine.filter((row) => !row.alive).length;
    return {
      name,
      player: player && { _id: player._id, photo: player.photo ?? "" },
      matches: matches + mine.length,
      finishes: finishes + kills,
      kd: mine.length > 0 ? round2((finishes + kills) / deaths) : kd,
      mvps: mvps + mine.filter((row) => row.mvp).length,
      score,
    };
  });
  return rows.sort((a, b) => b.score - a.score).map((row, index) => ({ rank: index + 1, ...row }));
}
