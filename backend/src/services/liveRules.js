import { gameRules } from "./gameRules.js";
import { calculateTeamPoints } from "./scoring.js";

// Pure rules for live match control. No database code here, so they are easy to test.
// Each check returns an error message, or null when the action is allowed.

const sameId = (a, b) => String(a) === String(b);

// A player is in one of four states:
// alive, knocked, down (eliminated, a teammate can still recall them) or out (gone for this match).
// Rows saved before knocks existed have only the alive flag.
export function statusOf(stat) {
  return stat.status ?? (stat.alive ? "alive" : "out");
}

// What viewers see once a match has ended: nobody can be recalled any more, so "down" is "out";
// a player still knocked when the match ends was on the winning team, so they survived ("alive").
export function finalStatus(stat, isFinished) {
  const status = statusOf(stat);
  if (!isFinished) return status;
  if (status === "down") return "out";
  if (status === "knocked") return "alive";
  return status;
}

// How many times this player was recalled. Rows saved before the count existed have only the flag.
const recallsOf = (stat) => Math.max(stat.recalls ?? 0, stat.recalled ? 1 : 0);

// Which death of this player a kill is: 2 after one recall, 3 after two (Free Fire has no limit).
// Stops the same kill saving twice.
export function victimLife(stat) {
  return recallsOf(stat) + 1;
}

const finder = (playerStats) => (id) => playerStats.find((stat) => sameId(stat.playerId, id));
const isInGame = (stat) => ["alive", "knocked"].includes(statusOf(stat));

// knockerId: who knocked the victim, when the victim is knocked (null otherwise).
// The knocker (or their teammate, or the zone after a bleed-out) finishing a knocked
// player gives the kill to the knocker, who may be knocked or dead by then.
export function checkKill({ playerStats, killerId, victimId, knockerId = null }) {
  const find = finder(playerStats);
  const victim = find(victimId);
  if (!victim) return "The victim is not playing in this match";
  if (!isInGame(victim)) return "The victim is already eliminated";
  if (killerId === null) return null; // zone death or bleed-out

  const killer = find(killerId);
  if (!killer) return "The killer is not playing in this match";
  if (sameId(killer.teamId, victim.teamId)) return "A player cannot kill a teammate";
  if (knockerId !== null && sameId(killerId, knockerId) && statusOf(victim) === "knocked") return null;
  if (statusOf(killer) === "knocked") return "A knocked player cannot be the killer";
  if (statusOf(killer) !== "alive") return "The killer is already eliminated";
  return null;
}

// Who gets the kill. A knocked victim finished by the knocker's team (or bled out)
// counts for the knocker; finished by a third team, for the finisher.
export function creditedKiller({ playerStats, knockerId, killerId, victimId }) {
  const find = finder(playerStats);
  const victim = find(victimId);
  if (!knockerId || !victim || statusOf(victim) !== "knocked") return killerId;
  if (killerId === null) return knockerId;
  const killer = find(killerId);
  const knocker = find(knockerId);
  if (killer && knocker && sameId(killer.teamId, knocker.teamId)) return knockerId;
  return killerId;
}

export function checkKnock({ playerStats, knockerId, victimId }) {
  const find = finder(playerStats);
  const victim = find(victimId);
  if (!victim) return "The victim is not playing in this match";
  if (statusOf(victim) !== "alive") return "Only a player who is alive can be knocked";
  const knocker = find(knockerId);
  if (!knocker) return "The knocker is not playing in this match";
  if (statusOf(knocker) !== "alive") return "The knocker must be alive";
  if (sameId(knocker.teamId, victim.teamId)) return "A player cannot knock a teammate";
  return null;
}

// No teammate is needed: in Free Fire a knocked player with a self-revive injection gets up
// alone, even as the last one of the team (who is still in the game while knocked).
export function checkRevive({ playerStats, playerId }) {
  const stat = finder(playerStats)(playerId);
  if (!stat) return "This player is not playing in this match";
  if (statusOf(stat) !== "knocked") return "Only a knocked player can be revived";
  return null;
}

// A teammate has to walk to the recall machine, so one of them must be alive (not knocked).
export function checkRecall({ playerStats, playerId, recallEnabled, words = gameRules().words }) {
  const stat = finder(playerStats)(playerId);
  if (!stat) return "This player is not playing in this match";
  if (!recallEnabled) return `${words.name} is off for this match`;
  if (statusOf(stat) !== "down") return `This player cannot be ${words.done}`;
  const teammateAlive = playerStats.some(
    (other) => sameId(other.teamId, stat.teamId) && statusOf(other) === "alive",
  );
  if (!teammateAlive) return `A teammate must be alive to ${words.verb}`;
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

// Undo removes the action with the highest number: a kill, a knock/revive/recall or a placement.
export function pickLastAction({ lastEvent, lastStatus, lastPlaced }) {
  const candidates = [
    ["kill", lastEvent?.seq],
    ["status", lastStatus?.seq],
    ["placement", lastPlaced?.placedSeq],
  ].filter(([, seq]) => seq !== undefined && seq !== null);
  if (candidates.length === 0) return null;
  return candidates.reduce((best, next) => (next[1] > best[1] ? next : best))[0];
}

/**
 * Works out every kill count, player state and team total again from the events.
 * Kill events and status events (knock, revive, recall) are replayed in action order,
 * so this is always correct after an add or an undo.
 * maxRecalls: how often one player can come back (1 in BGMI, no limit in Free Fire).
 */
export function rebuildMatchStats({
  events,
  statusEvents = [],
  playerStats,
  teamStats,
  pointsTable,
  recallEnabled = false,
  maxRecalls = 1,
}) {
  const state = new Map(
    playerStats.map((stat) => [String(stat.playerId), { status: "alive", kills: 0, recalls: 0 }]),
  );
  const get = (id) => state.get(String(id));
  const actions = [
    ...events.map((event) => ({ ...event, type: "kill" })),
    ...statusEvents,
  ].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));

  for (const action of actions) {
    if (action.type === "kill") {
      if (action.killerId && get(action.killerId)) get(action.killerId).kills += 1;
      if (get(action.victimId)) get(action.victimId).status = "dead";
      continue;
    }
    const target = get(action.playerId);
    if (!target) continue;
    if (action.type === "knock") target.status = "knocked";
    else if (action.type === "revive") target.status = "alive";
    else if (action.type === "recall") {
      target.status = "alive";
      target.recalls += 1;
    }
  }

  // A dead player can come back only if Recall is on, they have a recall left
  // and the team is still in the game.
  const teamInGame = new Set(
    playerStats
      .filter((stat) => ["alive", "knocked"].includes(get(stat.playerId).status))
      .map((stat) => String(stat.teamId)),
  );
  const players = playerStats.map((stat) => {
    const { kills, recalls } = get(stat.playerId);
    let { status } = get(stat.playerId);
    if (status === "dead") {
      status = recallEnabled && recalls < maxRecalls && teamInGame.has(String(stat.teamId)) ? "down" : "out";
    }
    return {
      _id: stat._id,
      teamId: stat.teamId,
      kills,
      alive: status === "alive" || status === "knocked",
      status,
      recalls,
      recalled: recalls > 0,
    };
  });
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
