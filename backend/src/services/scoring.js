// The only place where match points are calculated.

const POINTS_PER_KILL = 1;

// placement is null while the team is still playing, so it gets 0 position points.
export function calculateTeamPoints({ kills, placement, pointsTable }) {
  const finishPts = kills * POINTS_PER_KILL;
  const positionPts = placement ? (pointsTable[placement - 1] ?? 0) : 0;
  return { finishPts, positionPts, totalPts: finishPts + positionPts };
}
