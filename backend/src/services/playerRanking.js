import { MIN_MATCHES, stageWeight } from "./ranking.js";

// Pure calculation of the player ranking of one game.
//
// Contribution of a match = stage weight x (finishes + 10 if match MVP) / 20
// Score of a player       = all their contributions / their matches
//
// The rule is an estimate: it was worked out from the owner's list of 100 players (which has the
// scores but not how they are made) and gives most of them within 0.01.

const MVP_BONUS = 10;
const SCALE = 20;
export const MAX_RANKED = 100; // the page shows the top 100 (owner's choice)

export const matchContribution = ({ stage, kills, mvp }) =>
  (stageWeight(stage) * (kills + (mvp ? MVP_BONUS : 0))) / SCALE;

const round = (value, digits) => Number(value.toFixed(digits));
const NO_BASE = { matches: 0, finishes: 0, kd: 0, mvps: 0, score: 0 };

function addMatches(base, played) {
  if (played.length === 0) return base;
  const matches = base.matches + played.length;
  const finishes = base.finishes + played.reduce((total, row) => total + row.kills, 0);
  // The typed list has K/D but no deaths, so they are worked out from it.
  const typedDeaths = base.kd > 0 ? base.finishes / base.kd : base.matches;
  const deaths = typedDeaths + played.filter((row) => !row.alive).length;
  const contributions = played.reduce((total, row) => total + matchContribution(row), base.score * base.matches);
  return {
    matches,
    finishes,
    kd: deaths > 0 ? round(finishes / deaths, 2) : finishes,
    mvps: base.mvps + played.filter((row) => row.mvp).length,
    score: round(contributions / matches, 4),
  };
}

/**
 * baseRows: starting numbers in rank order, [{ name, playerId, matches, finishes, kd, mvps, score }]
 * players:  documents of the linked players and of everyone in `played`
 * played:   one row per player and match on the site since then, [{ playerId, stage, kills, alive, mvp }]
 *
 * Returns the best MAX_RANKED players; the same score keeps the typed order. A player who is not in
 * the starting numbers joins after MIN_MATCHES matches, so one good day cannot put them on top.
 */
export function buildPlayerRanking({ baseRows, players, played }) {
  const playerById = new Map(players.map((player) => [String(player._id), player]));
  const playedBy = new Map();
  for (const row of played) {
    const id = String(row.playerId);
    playedBy.set(id, [...(playedBy.get(id) ?? []), row]);
  }
  const profile = (player) => player && { _id: player._id, photo: player.photo ?? "", nationality: player.nationality ?? "" };

  const typed = baseRows.map(({ name, playerId, matches, finishes, kd, mvps, score }) => {
    const player = (playerId && playerById.get(String(playerId))) || null;
    const mine = (player && playedBy.get(String(playerId))) || [];
    return { name, player: profile(player), ...addMatches({ matches, finishes, kd, mvps, score }, mine) };
  });

  const typedIds = new Set(baseRows.map((row) => String(row.playerId)));
  const joined = [...playedBy]
    .filter(([id, rows]) => !typedIds.has(id) && playerById.has(id) && rows.length >= MIN_MATCHES)
    .map(([id, rows]) => {
      const player = playerById.get(id);
      return { name: player.ign, player: profile(player), ...addMatches(NO_BASE, rows) };
    });

  return [...typed, ...joined]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RANKED)
    .map((row, index) => ({ rank: index + 1, ...row }));
}
