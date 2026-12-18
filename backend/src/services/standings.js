// Pure calculation of the overall points table of one stage.

/**
 * teams:   team documents ({ _id, name, ... })
 * matches: finished matches of the stage, oldest first
 * stats:   MatchTeamStat rows of those matches (teamId not populated)
 *
 * Order: total points, then wins, then finish points, then team name.
 * lastFive lists placements oldest first, so the last item is the latest match.
 */
export function buildStandings({ teams, matches, stats }) {
  const matchOrder = new Map(matches.map((match, index) => [String(match._id), index]));
  const rows = new Map(
    teams.map((team) => [
      String(team._id),
      { team, matches: 0, wins: 0, finishPts: 0, positionPts: 0, totalPts: 0, placements: [] },
    ]),
  );

  const playedStats = stats
    .filter((stat) => matchOrder.has(String(stat.matchId)))
    .sort((a, b) => matchOrder.get(String(a.matchId)) - matchOrder.get(String(b.matchId)));

  for (const stat of playedStats) {
    const row = rows.get(String(stat.teamId));
    if (!row) continue;
    row.matches += 1;
    if (stat.placement === 1) row.wins += 1;
    row.finishPts += stat.finishPts;
    row.positionPts += stat.positionPts;
    row.totalPts += stat.totalPts;
    row.placements.push(stat.placement);
  }

  return [...rows.values()]
    .sort(
      (a, b) =>
        b.totalPts - a.totalPts ||
        b.wins - a.wins ||
        b.finishPts - a.finishPts ||
        a.team.name.localeCompare(b.team.name),
    )
    .map(({ placements, ...row }, index) => ({
      rank: index + 1,
      ...row,
      lastFive: placements.slice(-5),
    }));
}
