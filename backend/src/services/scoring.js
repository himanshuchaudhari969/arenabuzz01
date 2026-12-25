// The only place where match points are calculated.

const POINTS_PER_KILL = 1;

// placement is null while the team is still playing, so it gets 0 position points.
// penaltyPts: points the organizer took away. The total can go below 0.
export function calculateTeamPoints({ kills, placement, pointsTable, penaltyPts = 0 }) {
  const finishPts = kills * POINTS_PER_KILL;
  const positionPts = placement ? (pointsTable[placement - 1] ?? 0) : 0;
  return { finishPts, positionPts, totalPts: finishPts + positionPts - penaltyPts };
}
