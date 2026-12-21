// Pure helpers for one match. No database code here, so they are easy to test.

// A team that is still playing (no placement yet) ranks above eliminated teams.
const placementOrder = (row) => row.placement ?? 0;

// Match points table order: total, then finish points, then placement.
export function sortMatchTable(rows) {
  return [...rows].sort(
    (a, b) =>
      b.totalPts - a.totalPts ||
      b.finishPts - a.finishPts ||
      placementOrder(a) - placementOrder(b),
  );
}

// Most kills, then most damage. Returns null if nobody has a kill yet.
export function pickMvp(playerStats) {
  const [best] = [...playerStats].sort(
    (a, b) => b.kills - a.kills || (b.damage ?? 0) - (a.damage ?? 0),
  );
  return best && best.kills > 0 ? best : null;
}

/**
 * Turns kill events into kill feed lines, newest first.
 * playerStats need playerId populated with ign; teamStats need teamId populated.
 * A team's last death is marked as its elimination once it has a placement.
 */
// Kills and knocks (status events of type "knock"), newest first.
export function buildKillFeed({ events, knocks = [], teamStats, playerStats }) {
  const statByPlayer = new Map(playerStats.map((stat) => [String(stat.playerId._id), stat]));
  const statByTeam = new Map(teamStats.map((stat) => [String(stat.teamId._id), stat]));
  const sorted = [...events].sort((a, b) => a.time - b.time || (a.seq ?? 0) - (b.seq ?? 0));

  const person = (playerId) => {
    const stat = statByPlayer.get(String(playerId));
    if (!stat) return { _id: playerId, ign: "Unknown player", team: null };
    const team = statByTeam.get(String(stat.teamId))?.teamId ?? null;
    return { _id: stat.playerId._id, ign: stat.playerId.ign, team };
  };

  const lastDeathOfTeam = new Map();
  sorted.forEach((event, index) => {
    const stat = statByPlayer.get(String(event.victimId));
    if (stat) lastDeathOfTeam.set(String(stat.teamId), index);
  });

  const feed = sorted.map((event, index) => {
    const victim = person(event.victimId);
    const teamStat = victim.team && statByTeam.get(String(victim.team._id));
    const isTeamWiped =
      teamStat?.placement > 1 && lastDeathOfTeam.get(String(victim.team._id)) === index;

    return {
      _id: event._id,
      type: "kill",
      time: event.time,
      seq: event.seq ?? 0,
      killer: event.killerId ? person(event.killerId) : null, // null = zone
      victim,
      teamEliminated: isTeamWiped
        ? { team: teamStat.teamId, placement: teamStat.placement }
        : null,
    };
  });

  const knockLines = knocks.map((knock) => ({
    _id: knock._id,
    type: "knock",
    time: knock.time,
    seq: knock.seq ?? 0,
    killer: knock.byPlayerId ? person(knock.byPlayerId) : null,
    victim: person(knock.playerId),
    teamEliminated: null,
  }));
  return [...feed, ...knockLines]
    .sort((a, b) => b.time - a.time || b.seq - a.seq)
    .map(({ seq, ...line }) => line);
}
