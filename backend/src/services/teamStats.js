// Pure calculation of the numbers on a team's profile.

const DAY = 86_400_000;
const INDIA_OFFSET = 5.5 * 3_600_000;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// "Grand Finals", "Pro Grand Finals", "Finals", but not "Semi-Finals" or "Quarter-Finals".
export const isFinalStage = (name) => /\bfinals?\b/i.test(name) && !/semi|quarter|qualif/i.test(name);

// The typed totals include every match up to the end of this day (India time), so only later ones are added.
export const countsAfter = (until) => new Date(new Date(until).getTime() + DAY - INDIA_OFFSET);

/**
 * rows:  the team's finished matches on the site, [{ placement, finishPts, totalPts, startTime }]
 * typed: totals typed in the admin panel, { until, matches, points, finishes, wins, top5, avgPlacement }, or null
 * Returns null when the team has no matches.
 */
export function summarizeTeam(rows, typed) {
  const counted = typed ? rows.filter((row) => new Date(row.startTime) >= countsAfter(typed.until)) : rows;
  const played = counted.filter((row) => row.placement !== null); // null: the team did not play this match
  const base = typed ?? { matches: 0, points: 0, finishes: 0, wins: 0, top5: 0, avgPlacement: 0 };

  const matches = base.matches + played.length;
  if (matches === 0) return null;
  const points = base.points + sum(counted, "totalPts");
  const finishes = base.finishes + sum(counted, "finishPts");
  return {
    matches,
    points,
    pointsPerMatch: points / matches,
    finishes,
    finishesPerMatch: finishes / matches,
    wins: base.wins + played.filter((row) => row.placement === 1).length,
    top5: base.top5 + played.filter((row) => row.placement <= 5).length,
    avgPlacement: (base.avgPlacement * base.matches + sum(played, "placement")) / matches,
  };
}

/**
 * site:  results of tournaments on the site, [{ tournament, stage, placement, teamCount, prizePool, ongoing }]
 * typed: rows from the admin panel, [{ name, stage, placement, teamCount, prizePool, prizeWon }]
 * A typed row with the name of a tournament on the site only adds what the site does not know (the prize won).
 */
export function mergeResults(site, typed = []) {
  const typedOf = (name) => typed.find((row) => sameName(row.name, name));
  const onSite = site.map((row) => {
    const extra = typedOf(row.tournament.name);
    return { ...row, prizePool: row.prizePool || extra?.prizePool || "", prizeWon: extra?.prizeWon ?? "" };
  });
  const others = typed
    .filter((row) => !site.some(({ tournament }) => sameName(tournament.name, row.name)))
    .map(({ name, ...row }) => ({ tournament: { _id: null, name }, ongoing: false, ...row }));
  return [...onSite, ...others];
}

// Only titles: finals the team has won. A final won in a typed result is a title too (its date is not known).
export function teamTitles(achievements = [], results = []) {
  const titles = achievements
    .filter(({ place }) => /^(champions?|winners?|1st|1)$/i.test(place.trim()))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map(({ event, date }) => ({ event, date }));
  const won = results.filter(
    (row) => !row.ongoing && row.placement === 1 && isFinalStage(row.stage) && !titles.some((t) => sameName(t.event, row.tournament.name)),
  );
  return [...titles, ...won.map((row) => ({ event: row.tournament.name, date: null }))];
}
