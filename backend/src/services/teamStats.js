// Pure calculation of the numbers on a team's profile.
import { groupBy } from "../utils/groupBy.js";

const DAY = 86_400_000;
const INDIA_OFFSET = 5.5 * 3_600_000;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// "Grand Finals", "Pro Grand Finals", "Finals", but not "Semi-Finals" or "Quarter-Finals".
export const isFinalStage = (name) => /\bfinals?\b/i.test(name) && !/semi|quarter|qualif/i.test(name);

// The typed totals include every match up to the end of this day (India time), so only later ones are added.
export const countsAfter = (until) => new Date(new Date(until).getTime() + DAY - INDIA_OFFSET);

// The matches on the site that the typed totals do not include yet.
const notInTotals = (rows, typed) =>
  typed ? rows.filter((row) => new Date(row.startTime) >= countsAfter(typed.until)) : rows;

/**
 * rows:  the team's finished matches on the site, [{ placement, finishPts, totalPts, startTime }]
 * typed: totals typed in the admin panel, { until, matches, points, finishes, wins, top5, avgPlacement, placedMatches? },
 *        or null. placedMatches: the matches that top5 and avgPlacement cover (see models/Team.js).
 * Returns null when the team has no matches.
 */
export function summarizeTeam(rows, typed) {
  const counted = notInTotals(rows, typed);
  const played = counted.filter((row) => row.placement !== null); // null: the team did not play this match
  const base = typed ?? { matches: 0, points: 0, finishes: 0, wins: 0, top5: 0, avgPlacement: 0 };

  const matches = base.matches + played.length;
  if (matches === 0) return null;
  const basePlaced = base.placedMatches ?? base.matches;
  const placedMatches = basePlaced + played.length;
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
    avgPlacement: (base.avgPlacement * basePlaced + sum(played, "placement")) / placedMatches,
    placedMatches,
  };
}

/**
 * The team's numbers per tournament.
 * rows:  as in summarizeTeam, each also with { tournament: { _id, name }, stage, knocks (null = not known) }
 * typed: rows from the admin panel, [{ name, stages, matches, points, finishes, knocks, wins }]; like the totals,
 *        they include every match up to the day of the totals. The same tournament played on after it adds up.
 */
export function playedTournaments(rows, typed = [], totals = null) {
  const played = notInTotals(rows, totals).filter((row) => row.placement !== null);
  const onSite = [...groupBy(played, (row) => row.tournament._id).values()].map((matches) => ({
    tournament: matches[0].tournament,
    stages: [...new Set(matches.map((row) => row.stage))].join(", "),
    matches: matches.length,
    points: sum(matches, "totalPts"),
    finishes: sum(matches, "finishPts"),
    knocks: addKnocks(matches.map((row) => row.knocks)),
    wins: matches.filter((row) => row.placement === 1).length,
  }));
  const merged = onSite.map((row) => {
    const before = typed.find(({ name }) => sameName(name, row.tournament.name));
    if (!before) return row;
    const stages = [...new Set([...before.stages.split(", "), ...row.stages.split(", ")])].filter(Boolean).join(", ");
    const added = Object.fromEntries(["matches", "points", "finishes", "wins"].map((f) => [f, before[f] + row[f]]));
    return { ...row, ...added, stages, knocks: addKnocks([before.knocks, row.knocks]) };
  });
  const others = typed
    .filter(({ name }) => !onSite.some(({ tournament }) => sameName(tournament.name, name)))
    .map(({ name, ...row }) => ({ tournament: { _id: null, name }, ...row }));
  return [...merged, ...others];
}

// Knocks are known only when every part is.
const addKnocks = (parts) => (parts.includes(null) ? null : parts.reduce((total, knocks) => total + knocks, 0));

/**
 * site:  results of tournaments on the site, [{ tournament, stage, placement, teamCount, prizePool, ongoing }]
 * typed: rows from the admin panel, [{ name, playedAs, stage, placement, teamCount, prizePool, prizeWon }]
 * A typed row with the name of a tournament on the site only adds what the site does not know (the prize won
 * and the name the team played under).
 */
export function mergeResults(site, typed = []) {
  const typedOf = (name) => typed.find((row) => sameName(row.name, name));
  const onSite = site.map((row) => {
    const extra = typedOf(row.tournament.name);
    return { ...row, prizePool: row.prizePool || extra?.prizePool || "", prizeWon: extra?.prizeWon ?? "", playedAs: extra?.playedAs ?? "" };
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
