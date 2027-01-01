// The BGMI player ranking (owner's rule): all kills of a player in the grand finals of the majors in one calendar
// year, added up. Pure calculation; services/playerRankingService.js collects the finals.
import { majorName } from "./majorRanking.js";

// Lists that go by this rule, with the same majors as the team ranking. The others have the ranking of playerRanking.js.
const KILL_LISTS = { BGMI: ["india"] };
export const isKillList = (gameCode, list) => KILL_LISTS[gameCode]?.includes(list) ?? false;

const MAX_RANKED = 100; // the page shows the top 100 (owner's choice)

// A player with a profile is the same person under any name; one without a profile goes by the name.
const keyOf = (row) => (row.playerId ? String(row.playerId) : `name:${row.name.trim().toLowerCase()}`);

/**
 * finals:  [{ series, year, rows: [{ name, playerId, kills }] }], at most one per series and year
 * players: documents of the linked players
 *
 * Returns [{ year, rows: [{ rank, name, player, kills, results: [{ name, kills }] }] }], the newest year first.
 * Same kills: whoever needed fewer finals is higher. `results` has the finals of that year, in the order of
 * `majors`; kills is null in a final the player did not play.
 */
export function buildKillRankings({ finals, players, majors }) {
  const playerById = new Map(players.map((player) => [String(player._id), player]));
  const years = [...new Set(finals.map((final) => final.year))].sort((a, b) => b - a);
  return years.map((year) => {
    const played = majors.flatMap((series) => finals.find((final) => final.year === year && final.series === series) ?? []);
    const totals = new Map();
    for (const { series, rows } of played) {
      for (const row of rows) {
        const total = totals.get(keyOf(row)) ?? { kills: 0, finals: new Map() };
        total.name = row.name; // the newest spelling
        total.playerId = row.playerId;
        total.kills += row.kills;
        total.finals.set(series, row.kills);
        totals.set(keyOf(row), total);
      }
    }
    const sorted = [...totals.values()].sort(
      (a, b) => b.kills - a.kills || a.finals.size - b.finals.size || a.name.localeCompare(b.name),
    );
    const rankOf = (row) => 1 + sorted.findIndex((other) => other.kills === row.kills && other.finals.size === row.finals.size);
    const rows = sorted.slice(0, MAX_RANKED).map((row) => ({
      rank: rankOf(row),
      name: row.name,
      player: profileOf(playerById.get(String(row.playerId))),
      kills: row.kills,
      results: played.map(({ series }) => ({ name: majorName(series, year), kills: row.finals.get(series) ?? null })),
    }));
    return { year, rows };
  });
}

const profileOf = (player) =>
  player ? { _id: player._id, photo: player.photo ?? "", nationality: player.nationality ?? "" } : null;
