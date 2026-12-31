// The BGMI team ranking (owner's rule): every team that finishes in the grand final of a major gets
// points for its place, and the points of one calendar year add up to its rank score.
// Pure calculation; services/rankingService.js collects the finals.

// The majors of each game. BMIC is not one of them (owner's choice): foreign teams play in it too. A game without majors has the match ranking of services/ranking.js.
export const MAJORS = { BGMI: ["BGIS", "BMPS", "BMSD"] };

// The results before this year are not complete on the site, so there is no ranking for them.
const FIRST_YEAR = 2026;

// 1st place first, 16th place last.
const PLACE_POINTS = [35, 29, 24, 20, 17, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1];
export const placePoints = (placement) => PLACE_POINTS[placement - 1] ?? 0;

// "BGIS 2026" → { series: "BGIS", year: 2026 }; null for any other tournament.
export function parseMajor(name, majors) {
  const [, series, year] = name.trim().match(/^([a-z]+)\s+(\d{4})$/i) ?? [];
  if (!majors.includes(series?.toUpperCase()) || Number(year) < FIRST_YEAR) return null;
  return { series: series.toUpperCase(), year: Number(year) };
}

// Better score first. Same score: the better best place, then the better second best, and so on.
function compare(a, b) {
  if (a.rankScore !== b.rankScore) return b.rankScore - a.rankScore;
  for (let i = 0; i < Math.max(a.places.length, b.places.length); i += 1) {
    const difference = (a.places[i] ?? Infinity) - (b.places[i] ?? Infinity);
    if (difference) return difference; // both Infinity never happens inside the loop
  }
  return 0;
}

/**
 * teams:  team documents; a final of a team that is not in the list is left out
 * finals: [{ teamId, series, year, placement }], at most one per team, series and year
 * Returns [{ year, rows }], the newest year first. A year appears with its first finished major, so on
 * 1 January the last year's ranking stays. Teams without points are not listed.
 */
export function buildMajorRankings({ teams, finals, majors }) {
  const years = [...new Set(finals.map((final) => final.year))].sort((a, b) => b - a);
  return years
    .map((year) => {
      const rows = teams
        .map((team) => {
          const own = finals.filter((final) => final.year === year && String(final.teamId) === String(team._id));
          const results = majors.map((series) => {
            const placement = own.find((final) => final.series === series)?.placement ?? null; // null: not in the final
            return { series, placement, points: placement ? placePoints(placement) : 0 };
          });
          return {
            team,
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
