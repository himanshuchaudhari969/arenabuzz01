import { Match, MatchPlayerStat, Player, RankingBase, Tournament } from "../models/index.js";
import { HttpError } from "../utils/http.js";
import { findGameByCode } from "./gameService.js";
import { buildPlayerRanking } from "./playerRanking.js";
import { countedTournaments } from "./rankingService.js";
import { PLAYER_FIELDS } from "./selects.js";

// The player rankings have the same lists as the team rankings: "india" and "global".
async function findBase(game, list) {
  const doc = await RankingBase.findOne({ gameId: game._id }).select("players").lean();
  return doc?.players?.[list] ?? { startsAt: null, rows: [] };
}

const playerIdsOf = (rows) => rows.map((row) => row.playerId).filter(Boolean);

export async function getPlayerRanking(gameCode, list) {
  const game = await findGameByCode(gameCode);
  const { startsAt, rows } = await findBase(game, list);
  if (rows.length === 0) return { startsAt, rows: [] };

  const playerIds = playerIdsOf(rows);
  const [players, played] = await Promise.all([
    Player.find({ _id: { $in: playerIds } }).select(PLAYER_FIELDS).lean(),
    playedSince(game._id, startsAt, list, playerIds),
  ]);
  return { startsAt, rows: buildPlayerRanking({ baseRows: rows, players, played }) };
}

// Finished matches of these players since the ranking started. A match entered with the "Final result"
// form has no player numbers, so it is not in here.
async function playedSince(gameId, startsAt, list, playerIds) {
  const tournaments = await Tournament.find(countedTournaments(gameId, list)).select("_id").lean();
  const matches = await Match.find({
    tournamentId: { $in: tournaments.map((t) => t._id) },
    status: "finished",
    startTime: { $gte: startsAt },
  })
    .select("mvpPlayerId")
    .lean();
  const mvpOf = new Map(matches.map((m) => [String(m._id), String(m.mvpPlayerId)]));
  const stats = await MatchPlayerStat.find({ matchId: { $in: matches.map((m) => m._id) }, playerId: { $in: playerIds } })
    .select("matchId playerId kills alive")
    .lean();
  return stats.map((stat) => ({ ...stat, mvp: mvpOf.get(String(stat.matchId)) === String(stat.playerId) }));
}

// The starting numbers, for the admin form. `ign`: the linked player's name on the site, or "".
export async function getPlayerRankingBase(gameCode, list) {
  const game = await findGameByCode(gameCode);
  const { startsAt, rows } = await findBase(game, list);
  const players = await Player.find({ _id: { $in: playerIdsOf(rows) } }).select("ign").lean();
  const ignOf = new Map(players.map((p) => [String(p._id), p.ign]));
  return { startsAt, rows: rows.map(({ playerId, ...row }) => ({ ...row, ign: ignOf.get(String(playerId)) ?? "" })) };
}

// Replaces the starting numbers of one list. Matches count from the first save on, or from now with restart.
export async function savePlayerRankingBase(gameCode, list, { rows, restart }) {
  const game = await findGameByCode(gameCode);
  const igns = rows.map((row) => row.ign).filter(Boolean);
  const players = await Player.find({ gameId: game._id, ign: { $in: igns } }).select("ign").lean();
  const idOf = new Map(players.map((p) => [p.ign, p._id]));
  const unknown = igns.find((ign) => !idOf.has(ign));
  if (unknown) throw new HttpError(400, `${unknown} is not a ${game.name} player on the site`);

  const saved = await findBase(game, list);
  const base = {
    startsAt: saved.startsAt && !restart ? saved.startsAt : new Date(),
    rows: rows.map(({ ign, ...row }) => ({ ...row, playerId: idOf.get(ign) ?? null })),
  };
  await RankingBase.updateOne(
    { gameId: game._id },
    { $set: { [`players.${list}`]: base } },
    { upsert: true, runValidators: true },
  );
  return getPlayerRankingBase(gameCode, list);
}
