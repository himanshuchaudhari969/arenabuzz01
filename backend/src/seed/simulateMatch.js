import { pickMvp } from "../services/matchTable.js";
import { calculateTeamPoints } from "../services/scoring.js";

const ZONE_DEATH_CHANCE = 0.06;

// Small seeded random generator, so every seed run gives the same results.
export function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/**
 * Plays a fake match kill by kill, so kills, placements and points always agree.
 *
 * squads: [{ teamId, playerIds }]
 * stopAtTeams: 1 plays to the end, a higher number leaves the match live.
 * lastKillTime: time of the final kill, in seconds since the match started.
 */
export function simulateMatch({ squads, pointsTable, random, stopAtTeams = 1, lastKillTime }) {
  const isFinished = stopAtTeams === 1;
  const pick = (list) => list[Math.floor(random() * list.length)];

  const players = squads.flatMap(({ teamId, playerIds }) =>
    playerIds.map((playerId) => ({ playerId, teamId, kills: 0, alive: true })),
  );
  const teams = squads.map(({ teamId }) => ({ teamId, placement: null, placedSeq: null }));
  const deaths = [];
  let teamsAlive = teams.length;
  let seq = 0; // action counter, as in the admin panel

  while (teamsAlive > stopAtTeams) {
    const alive = players.filter((player) => player.alive);
    const victim = pick(alive);
    const enemies = alive.filter((player) => player.teamId !== victim.teamId);
    const killer = random() < ZONE_DEATH_CHANCE ? null : pick(enemies);

    victim.alive = false;
    if (killer) killer.kills += 1;
    seq += 1;
    deaths.push({ killerId: killer?.playerId ?? null, victimId: victim.playerId, seq });

    const isTeamWiped = !players.some((p) => p.alive && p.teamId === victim.teamId);
    if (isTeamWiped) {
      const team = teams.find((t) => t.teamId === victim.teamId);
      seq += 1;
      team.placement = teamsAlive;
      team.placedSeq = seq;
      teamsAlive -= 1;
    }
  }

  if (isFinished) {
    const winner = teams.find((team) => team.placement === null);
    seq += 1;
    winner.placement = 1;
    winner.placedSeq = seq;
  }

  // Spread the deaths evenly over the match.
  const killEvents = deaths.map((death, index) => ({
    ...death,
    time: Math.round((lastKillTime * (index + 1)) / deaths.length),
  }));

  const teamStats = teams.map(({ teamId, placement, placedSeq }) => {
    const kills = players
      .filter((player) => player.teamId === teamId)
      .reduce((sum, player) => sum + player.kills, 0);
    return { teamId, placement, placedSeq, ...calculateTeamPoints({ kills, placement, pointsTable }) };
  });

  // Damage and knocks are only known after the match.
  const playerStats = players.map((player) => ({
    ...player,
    damage: isFinished ? player.kills * 140 + Math.floor(random() * 200) : null,
    knocks: isFinished ? player.kills + Math.floor(random() * 2) : null,
  }));

  const mvp = isFinished ? pickMvp(playerStats) : null;

  return {
    killEvents,
    teamStats,
    playerStats,
    mvpPlayerId: mvp?.playerId ?? null,
    actionSeq: seq,
  };
}
