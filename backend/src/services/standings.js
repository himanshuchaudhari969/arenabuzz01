// Pure calculation of the overall points table of one stage.

/**
 * Champion Rush: once a team has `threshold` points, its next match win makes it the champion.
 * The points must be there BEFORE that match. Returns the champion's id and every team that
 * reached the threshold (Set of ids). stats: rows of finished matches, oldest match first.
 */
export function findRushChampion({ stats, threshold }) {
  const points = new Map();
  const reached = new Set();
  let championId = null;
  for (const matchStats of groupInOrder(stats, (stat) => String(stat.matchId))) {
    const winner = matchStats.find((stat) => stat.placement === 1);
    if (winner && reached.has(String(winner.teamId))) championId = String(winner.teamId);
    for (const stat of matchStats) {
      const id = String(stat.teamId);
      points.set(id, (points.get(id) ?? 0) + stat.totalPts);
      if (points.get(id) >= threshold) reached.add(id);
    }
    if (championId) break;
  }
  return { championId, reached };
}

const groupInOrder = (rows, keyOf) => {
  const groups = new Map();
  for (const row of rows) groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), row]);
  return groups.values();
};

/**
 * teams:   team documents ({ _id, name, ... })
 * matches: finished matches of the stage, oldest first
 * stats:   MatchTeamStat rows of those matches (teamId not populated)
 * liveMatchIds: matches being played now. Their points count at once (livePts shows how many),
 *          but a live match adds no match, win or placement until it is finished.
 *
 * championRush: the stage's Champion Rush points, or null (see findRushChampion).
 *
 * Order: the Champion Rush winner, then total points, then wins, then position points, then team name.
 * lastFive lists placements oldest first, so the last item is the latest match.
 */
export function buildStandings({ teams, matches, stats, liveMatchIds = [], championRush = null }) {
  const matchOrder = new Map(matches.map((match, index) => [String(match._id), index]));
  const rows = new Map(
    teams.map((team) => [
      String(team._id),
      { team, matches: 0, wins: 0, finishPts: 0, positionPts: 0, penaltyPts: 0, totalPts: 0, livePts: 0, placements: [] },
    ]),
  );

  const playedStats = stats
    .filter((stat) => matchOrder.has(String(stat.matchId)))
    .sort((a, b) => matchOrder.get(String(a.matchId)) - matchOrder.get(String(b.matchId)));

  for (const stat of playedStats) {
    const row = rows.get(String(stat.teamId));
    if (!row) continue;
    row.finishPts += stat.finishPts;
    row.positionPts += stat.positionPts;
    row.penaltyPts += stat.penaltyPts ?? 0;
    row.totalPts += stat.totalPts;
    if (stat.placement === null) continue; // no result: the team did not play this match
    row.matches += 1;
    if (stat.placement === 1) row.wins += 1;
    row.placements.push(stat.placement);
  }

  const live = new Set(liveMatchIds.map(String));
  for (const stat of stats) {
    const row = live.has(String(stat.matchId)) && rows.get(String(stat.teamId));
    if (!row) continue;
    row.finishPts += stat.finishPts;
    row.positionPts += stat.positionPts;
    row.totalPts += stat.totalPts;
    row.livePts += stat.totalPts;
  }

  const rush = championRush ? findRushChampion({ stats: playedStats, threshold: championRush }) : null;
  const isChampion = (row) => (rush?.championId === String(row.team._id) ? 1 : 0);

  return [...rows.values()]
    .sort(
      (a, b) =>
        isChampion(b) - isChampion(a) ||
        b.totalPts - a.totalPts ||
        b.wins - a.wins ||
        b.positionPts - a.positionPts ||
        a.team.name.localeCompare(b.team.name),
    )
    .map(({ placements, ...row }, index) => ({
      rank: index + 1,
      ...row,
      lastFive: placements.slice(-5),
      ...(rush && {
        rushReached: rush.reached.has(String(row.team._id)),
        rushChampion: isChampion(row) === 1,
      }),
    }));
}
