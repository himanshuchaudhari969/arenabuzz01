// Works out team placements from who is still alive. Pure function, easy to test.

/**
 * `match` is the shape GET /api/admin/matches/:id returns.
 * A wiped team with no placement gets the lowest free place (e.g. 16th of 16).
 * When only one team is left and every other team is placed, it gets #1.
 * Returns the placements to save, in the order to save them.
 */
export function placementsToSet(match) {
  const rows = match.table.map((row) => ({
    teamId: String(row.team._id),
    placement: row.placement,
    alive: row.players.some((line) => line.alive),
  }));
  const total = rows.length;
  const taken = new Set(rows.map((row) => row.placement).filter((p) => p !== null));
  const aliveTeams = rows.filter((row) => row.alive);

  const free = [];
  for (let place = total; place > aliveTeams.length; place -= 1) {
    if (!taken.has(place)) free.push(place);
  }

  const result = [];
  for (const row of rows) {
    if (row.alive || row.placement !== null || free.length === 0) continue;
    const placement = free.shift();
    taken.add(placement);
    result.push({ teamId: row.teamId, placement });
  }

  const placedNow = new Set(result.map((r) => r.teamId));
  const allOthersPlaced = rows.every(
    (row) => row.alive || row.placement !== null || placedNow.has(row.teamId),
  );
  const [lastTeam] = aliveTeams;
  if (aliveTeams.length === 1 && lastTeam.placement === null && allOthersPlaced && !taken.has(1)) {
    result.push({ teamId: lastTeam.teamId, placement: 1 });
  }
  return result;
}
