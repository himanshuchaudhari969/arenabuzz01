// The BGMI and PUBG Global team rankings (owner's rule): every team that finishes in the grand final of a major gets
// points for its place, and the points of one calendar year add up to its rank score.
// Pure calculation; services/rankingService.js collects the finals.

// The majors of each game and list, in the order they are played in a year. A list without majors has the match
// ranking of services/ranking.js. BMIC is in neither list (owner's choice).
// PMGO had one season in 2025 and has two since 2026; both seasons count (owner's rule).
export const MAJORS = {
  BGMI: { india: ["BGIS", "BMPS", "BMSD"], global: ["PMGO", "PMGO S1", "PMWC", "PMGO S2", "PMGC"] },
};

// The results before this year are not complete on the site, so there is no ranking for them.
const FIRST_YEAR = 2025;

// 1st place first, 16th place last.
const PLACE_POINTS = [35, 29, 24, 20, 17, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1];
export const placePoints = (placement) => PLACE_POINTS[placement - 1] ?? 0;

// "BGIS 2026" → { series: "BGIS", year: 2026 }, "PMGO 2026 Season 1" (or S1) → { series: "PMGO S1", year: 2026 };
// null for any other tournament.
export function parseMajor(name, majors) {
  const [, event, year, season] = name.trim().match(/^([a-z]+)\s+(\d{4})(?:\s+(?:season\s*|s)(\d))?$/i) ?? [];
  const series = event && event.toUpperCase() + (season ? ` S${season}` : "");
  if (!majors.includes(series) || Number(year) < FIRST_YEAR) return null;
  return { series, year: Number(year) };
}

// The other way round: "PMGO S1" of 2026 → "PMGO 2026 S1".
export const majorName = (series, year) => series.replace(/^\S+/, (event) => `${event} ${year}`);

// Better score first. Same score: the better best place, then the better second best, and so on.
function compare(a, b) {
  if (a.rankScore !== b.rankScore) return b.rankScore - a.rankScore;
  for (let i = 0; i < Math.max(a.places.length, b.places.length); i += 1) {
    const difference = (a.places[i] ?? Infinity) - (b.places[i] ?? Infinity);
    if (difference) return difference; // both Infinity never happens inside the loop
  }
  return 0;
}

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// The team as it was called then, with the _id of today's team, so the link opens the page with the latest name
// (owner's choice). An old name that is an (archived) team on the site gets that team's logo, any other keeps today's.
function teamAs(team, playedAs, teams) {
  if (!playedAs || sameName(playedAs, team.name)) return team;
  const old = teams.find(({ name }) => sameName(name, playedAs));
  const shortName = old?.shortName ?? playedAs.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
  return { ...team, name: playedAs, shortName, logo: old ? old.logo : team.logo, nameNow: team.name };
}

/**
 * teams:  team documents; a final of a team that is not in the list is left out
 * finals: [{ teamId, series, year, placement, playedAs? }], at most one per team, series and year
 * Returns [{ year, rows }], the newest year first. A year appears with its first finished major, so on
 * 1 January the last year's ranking stays. Teams without points are not listed. A team has the name of its last
 * final of that year; a result under another name has that name as `playedAs`. `results` has the majors that are
 * finished in that year.
 */
export function buildMajorRankings({ teams, finals, majors }) {
  const years = [...new Set(finals.map((final) => final.year))].sort((a, b) => b - a);
  return years
    .map((year) => {
      const finished = majors.filter((series) => finals.some((final) => final.year === year && final.series === series));
      const rows = teams
        .map((team) => {
          const own = finals.filter((final) => final.year === year && String(final.teamId) === String(team._id));
          const inOrder = finished.map((series) => own.find((final) => final.series === series));
          const shown = teamAs(team, inOrder.findLast(Boolean)?.playedAs, teams);
          const results = finished.map((series, i) => {
            const placement = inOrder[i]?.placement ?? null; // null: not in the final
            const name = inOrder[i]?.playedAs || team.name;
            return {
              name: majorName(series, year),
              placement,
              points: placement ? placePoints(placement) : 0,
              ...(placement && !sameName(name, shown.name) && { playedAs: name }),
            };
          });
          return {
            team: shown,
            rankScore: results.reduce((total, result) => total + result.points, 0),
            results,
            places: own.map((final) => final.placement).sort((a, b) => a - b),
          };
        })
        .filter((row) => row.rankScore > 0)
        .sort((a, b) => compare(a, b) || a.team.name.localeCompare(b.team.name));

      // Teams that are equal in everything share a rank: 1, 2, 2, 4.
      const ranks = rows.map((row) => 1 + rows.findIndex((other) => compare(other, row) === 0));
      return { year, rows: rows.map(({ places, ...row }, i) => ({ rank: ranks[i], ...row })) };
    })
    .filter(({ rows }) => rows.length > 0);
}
