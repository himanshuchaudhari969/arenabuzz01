import { calculateTeamPoints } from "./scoring.js";

// Pure rules for live match control. No database code here, so they are easy to test.
// Each check returns an error message, or null when the action is allowed.

const sameId = (a, b) => String(a) === String(b);

export function checkKill({ playerStats, killerId, victimId }) {
  const find = (id) => playerStats.find((stat) => sameId(stat.playerId, id));
  const victim = find(victimId);
  if (!victim) return "The victim is not playing in this match";
  if (!victim.alive) return "The victim is already eliminated";
  if (killerId === null) return null; // zone death

  const killer = find(killerId);
  if (!killer) return "The killer is not playing in this match";
  if (!killer.alive) return "The killer is already eliminated";
  if (sameId(killer.teamId, victim.teamId)) return "A player cannot kill a teammate";
  return null;
}

export function checkPlacement({ teamStats, playerStats, teamId, placement }) {
  if (!Number.isInteger(placement) || placement < 1 || placement > teamStats.length) {
    return `Placement must be from 1 to ${teamStats.length}`;
  }
  const team = teamStats.find((stat) => sameId(stat.teamId, teamId));
  if (!team) return "This team is not playing in this match";
  if (team.placement !== null) return "This team already has a placement. Undo it first";
  if (teamStats.some((stat) => stat.placement === placement)) {
    return `Another team is already #${placement}`;
  }

  const aliveTeamIds = new Set(playerStats.filter((p) => p.alive).map((p) => String(p.teamId)));
  if (placement === 1) {
    const othersAlive = [...aliveTeamIds].some((id) => id !== String(teamId));
    return othersAlive ? "Other teams are still alive" : null;
  }
  if (aliveTeamIds.has(String(teamId))) return "This team still has players alive";
  return null;
}

export function canFinish(teamStats) {
  return teamStats.length > 0 && teamStats.every((stat) => stat.placement !== null);
}

// Undo removes the action with the highest number: a kill or a placement.
export function pickLastAction({ lastEvent, lastPlaced }) {
  if (!lastEvent && !lastPlaced) return null;
  if (!lastPlaced) return "kill";
  if (!lastEvent) return "placement";
  return lastPlaced.placedSeq > lastEvent.seq ? "placement" : "kill";
}

/**
 * Works out every kill count, alive flag and team total again from the kill events.
 * KillEvents are the source of truth, so this is always correct after an add or an undo.
 */
export function rebuildMatchStats({ events, playerStats, teamStats, pointsTable }) {
  const kills = new Map();
  const dead = new Set();
  for (const event of events) {
    if (event.killerId) {
      const killer = String(event.killerId);
      kills.set(killer, (kills.get(killer) ?? 0) + 1);
    }
    dead.add(String(event.victimId));
  }

  const players = playerStats.map((stat) => ({
    _id: stat._id,
    teamId: stat.teamId,
    kills: kills.get(String(stat.playerId)) ?? 0,
    alive: !dead.has(String(stat.playerId)),
  }));

  const teams = teamStats.map((stat) => {
    const teamKills = players
      .filter((player) => sameId(player.teamId, stat.teamId))
      .reduce((sum, player) => sum + player.kills, 0);
    return {
      _id: stat._id,
      ...calculateTeamPoints({ kills: teamKills, placement: stat.placement, pointsTable }),
    };
  });

  return { players, teams };
}
