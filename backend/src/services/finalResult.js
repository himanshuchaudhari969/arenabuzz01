import { calculateTeamPoints } from "./scoring.js";

// Rules for a result entered from the final points table (placement + kills per team),
// for matches that were not run live. Pure functions, no database.

// teams: [{ teamId, placement, finishPts }], teamIds: who played. Returns the problem, or null.
export function checkFinalResult({ teams, teamIds }) {
  const expected = new Set(teamIds.map(String));
  const sent = new Set(teams.map((row) => String(row.teamId)));
  if (sent.size !== teams.length) return "A team is listed twice";
  if ([...sent].some((id) => !expected.has(id))) return "A team in the list does not play this match";
  if (sent.size !== expected.size) return "Every team of the match needs a placement and kills";

  const placements = new Set(teams.map((row) => row.placement));
  if (placements.size !== teams.length) return "Two teams have the same placement";
  if (Math.max(...placements) > teams.length) return `Placements must go from 1 to ${teams.length}`;
  return null;
}

// MatchTeamStat rows with the points worked out.
export function finalResultRows({ matchId, teams, pointsTable, source }) {
  return teams.map(({ teamId, placement, finishPts }) => ({
    matchId,
    teamId,
    placement,
    ...calculateTeamPoints({ kills: finishPts, placement, pointsTable }),
    source,
  }));
}
