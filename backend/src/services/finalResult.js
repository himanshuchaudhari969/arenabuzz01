import { calculateTeamPoints } from "./scoring.js";

// Rules for a result entered from the final points table (placement + kills per team),
// for matches that were not run live. Pure functions, no database.

// teams: [{ teamId, placement, finishPts, penaltyPts? }], teamIds: who played. Returns the problem, or null.
// placement null = the team has no result in this match (did not play); its place stays empty.
export function checkFinalResult({ teams, teamIds }) {
  const expected = new Set(teamIds.map(String));
  const sent = new Set(teams.map((row) => String(row.teamId)));
  if (sent.size !== teams.length) return "A team is listed twice";
  if ([...sent].some((id) => !expected.has(id))) return "A team in the list does not play this match";
  if (sent.size !== expected.size) return "Every team of the match needs a placement and kills";

  const placed = teams.filter((row) => row.placement !== null);
  if (teams.some((row) => row.placement === null && row.finishPts > 0)) return "A team with no result cannot have kills";
  if (!placed.some((row) => row.placement === 1)) return "One team must be 1st";
  const placements = new Set(placed.map((row) => row.placement));
  if (placements.size !== placed.length) return "Two teams have the same placement";
  if (Math.max(...placements) > teams.length) return `Placements must go from 1 to ${teams.length}`;
  return null;
}

// MatchTeamStat rows with the points worked out.
export function finalResultRows({ matchId, teams, pointsTable, source }) {
  return teams.map(({ teamId, placement, finishPts, penaltyPts = 0 }) => ({
    matchId,
    teamId,
    placement,
    penaltyPts,
    ...calculateTeamPoints({ kills: finishPts, placement, pointsTable, penaltyPts }),
    source,
  }));
}
