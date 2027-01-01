// The BGMI and PUBG Global player rankings (owner's rule): all kills of a player in the grand finals of the majors in one calendar
// year, added up. Pure calculation; services/playerRankingService.js collects the finals.
import { majorName } from "./majorRanking.js";

// Lists that go by this rule, with the same majors as the team ranking. The others have the ranking of playerRanking.js.
const KILL_LISTS = { BGMI: ["india", "global"] };
export const isKillList = (gameCode, list) => KILL_LISTS[gameCode]?.includes(list) ?? false;

const MAX_RANKED = 100; // the page shows the top 100 (owner's choice)

// A player with a profile is the same person under any name; one without a profile goes by the name.
const keyOf = (row) => (row.playerId ? String(row.playerId) : `name:${row.name.trim().toLowerCase()}`);

/**
 * finals:  [{ series, year, rows: [{ name, playerId, kills, matches }] }], at most one per series and year
 * players: documents of the linked players
 *
 * Returns [{ year, rows: [{ rank, name, player, kills, matches, kd, results: [{ name, kills, matches }] }] }], the
 * newest year first. K/D is kills per match, as in the official PUBG Mobile esports statistics.
 * Same kills: whoever needed fewer matches is higher. `results` has the finals of that year, in the order of
 * `majors`; kills and matches are null in a final the player did not play.
 */
export function buildKillRankings({ finals, players, majors }) {
  const playerById = new Map(players.map((player) => [String(player._id), player]));
  const years = [...new Set(finals.map((final) => final.year))].sort((a, b) => b - a);
  return years.map((year) => {
    const played = majors.flatMap((series) => finals.find((final) => final.year === year && final.series === series) ?? []);
    const totals = new Map();
    for (const { series, rows } of played) {
      for (const row of rows) {
        const total = totals.get(keyOf(row)) ?? { kills: 0, matches: 0, finals: new Map() };
        total.name = row.name; // the newest spelling
        total.playerId = row.playerId;
        total.kills += row.kills;
        total.matches += row.matches ?? 0;
        total.finals.set(series, row);
        totals.set(keyOf(row), total);
      }
    }
    const sorted = [...totals.values()].sort(
      (a, b) => b.kills - a.kills || a.matches - b.matches || a.name.localeCompare(b.name),
    );
    const rankOf = (row) => 1 + sorted.findIndex((other) => other.kills === row.kills && other.matches === row.matches);
    const rows = sorted.slice(0, MAX_RANKED).map((row) => ({
      rank: rankOf(row),
      name: row.name,
      player: profileOf(playerById.get(String(row.playerId))),
      kills: row.kills,
      matches: row.matches,
      kd: row.matches > 0 ? Number((row.kills / row.matches).toFixed(2)) : null,
      results: played.map(({ series }) => {
        const { kills = null, matches = null } = row.finals.get(series) ?? {};
        return { name: majorName(series, year), kills, matches };
      }),
    }));
    return { year, rows };
  });
}

const profileOf = (player) =>
  player ? { _id: player._id, photo: player.photo ?? "", nationality: player.nationality ?? "" } : null;
