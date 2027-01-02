import { Match, MatchPlayerStat, Player, RankingBase, Team, Tournament } from "../models/index.js";
import { HttpError } from "../utils/http.js";
import { findGameByCode } from "./gameService.js";
import { buildKillRankings, isKillList } from "./killRanking.js";
import { MAJORS, parseMajor } from "./majorRanking.js";
import { buildPlayerRanking, MAX_RANKED } from "./playerRanking.js";
import { isIndian } from "./ranking.js";
import { rankingQuestions } from "./rankingNames.js";
import { countedTournaments, RANKING_LISTS } from "./rankingService.js";
import { PLAYER_FIELDS } from "./selects.js";
import { isFinalStage } from "./teamStats.js";

// The player rankings have the same lists as the team rankings: "india" and "global".
async function findBase(game, list) {
  const doc = await RankingBase.findOne({ gameId: game._id }).select("players").lean();
  return doc?.players?.[list] ?? { startsAt: null, rows: [] };
}

const playerIdsOf = (rows) => rows.map((row) => row.playerId).filter(Boolean);

export async function getPlayerRanking(gameCode, list) {
  const { rows, olderYears, ...ranking } = await fullRanking(gameCode, list);
  const top = (all) => all.slice(0, MAX_RANKED);
  return { ...ranking, rows: top(rows), ...(olderYears && { olderYears: olderYears.map((y) => ({ ...y, rows: top(y.rows) })) }) };
}

// The player's rank in both lists of the game, past the top 100 too; null when not ranked.
export async function findPlayerRanks(gameCode, playerId) {
  const [india, global] = await Promise.all(RANKING_LISTS.map((list) => fullRanking(gameCode, list)));
  return { india: rankOfPlayer(india.rows, playerId), global: rankOfPlayer(global.rows, playerId) };
}

export const rankOfPlayer = (rows, playerId) =>
  rows.find((row) => row.player && String(row.player._id) === String(playerId))?.rank ?? null;

async function fullRanking(gameCode, list) {
  const game = await findGameByCode(gameCode);
  if (isKillList(gameCode, list)) return getKillRanking(game, MAJORS[gameCode][list]);
  const { startsAt, rows } = await findBase(game, list);
  if (rows.length === 0) return { startsAt, rows: [] };

  const played = await playedSince(game._id, startsAt, list);
  const playerIds = [...playerIdsOf(rows), ...played.map((row) => row.playerId)];
  const players = await Player.find({ _id: { $in: playerIds } }).select(`${PLAYER_FIELDS} nationality`).lean();

  // The Indian list adds only players of Indian teams, unless they are in its starting numbers.
  const typed = new Set(playerIdsOf(rows).map(String));
  const counted = list === "global" ? played : played.filter((row) => row.indian || typed.has(String(row.playerId)));
  return { startsAt, rows: buildPlayerRanking({ baseRows: rows, players, played: counted }) };
}

// { year, rows, olderYears: [{ year, rows }] }: the newest year with a finished major, then the ones before.
async function getKillRanking(game, majors) {
  const doc = await RankingBase.findOne({ gameId: game._id }).select("playerFinals").lean();
  const typed = (doc?.playerFinals ?? []).flatMap(({ name, rows }) => {
    const major = parseMajor(name, majors);
    return major ? [{ ...major, rows }] : [];
  });
  // Typed numbers win: they have every match, while a final on the site can have matches without player numbers.
  const isTyped = (major) => typed.some((final) => final.series === major.series && final.year === major.year);
  const finals = [...typed, ...(await finalsOnSite(game, majors, isTyped))];

  const ids = finals.flatMap((final) => playerIdsOf(final.rows));
  const players = await Player.find({ _id: { $in: ids } }).select("photo nationality").lean();
  const [latest, ...olderYears] = buildKillRankings({ finals, players, majors });
  return { year: latest?.year ?? null, rows: latest?.rows ?? [], olderYears };
}

// The completed majors on the site that were run live, with every player's kills and matches in the final stage.
async function finalsOnSite(game, majors, isTyped) {
  const tournaments = await Tournament.find({ gameId: game._id, status: "completed" }).select("name stages").lean();
  const finals = await Promise.all(
    tournaments.map(async (tournament) => {
      const major = parseMajor(tournament.name, majors);
      const stage = tournament.stages.findLast(({ name }) => isFinalStage(name));
      if (!major || !stage || isTyped(major)) return [];
      const matchIds = await Match.find({ stageId: stage._id, status: "finished" }).distinct("_id");
      const totals = await MatchPlayerStat.aggregate([
        { $match: { matchId: { $in: matchIds } } },
        { $group: { _id: "$playerId", kills: { $sum: "$kills" }, matches: { $sum: 1 } } },
      ]);
      const players = await Player.find({ _id: { $in: totals.map((total) => total._id) } }).select("ign").lean();
      const ignOf = new Map(players.map((player) => [String(player._id), player.ign]));
      const rows = totals
        .filter((total) => ignOf.has(String(total._id)))
        .map((total) => ({ name: withoutTag(ignOf.get(String(total._id))), playerId: total._id, kills: total.kills, matches: total.matches }));
      return rows.length > 0 ? [{ ...major, rows }] : [];
    }),
  );
  return finals.flat();
}

// "GODL.Spower" → "Spower": no teams in the player ranking (owner's choice).
const withoutTag = (ign) => ign.replace(/^[^.]+\.(?=.)/, "");

// The typed finals, for the admin form. `ign`: the linked player's name on the site, or "".
export async function getPlayerFinals(gameCode) {
  const game = await findGameByCode(gameCode);
  const doc = await RankingBase.findOne({ gameId: game._id }).select("playerFinals").lean();
  const finals = doc?.playerFinals ?? [];
  const players = await Player.find({ _id: { $in: finals.flatMap((final) => playerIdsOf(final.rows)) } }).select("ign").lean();
  const ignOf = new Map(players.map((player) => [String(player._id), player.ign]));
  return finals.map(({ name, rows }) => ({
    name,
    rows: rows.map((row) => ({ name: row.name, kills: row.kills, matches: row.matches ?? 0, ign: ignOf.get(String(row.playerId)) ?? "" })),
  }));
}

// Saves one final, instead of the one with the same name. No rows: the final is removed.
export async function savePlayerFinal(gameCode, { name, rows }) {
  const game = await findGameByCode(gameCode);
  const majors = Object.values(MAJORS[gameCode] ?? {}).flat();
  const major = parseMajor(name, majors);
  if (!major) throw new HttpError(400, "The name must be a major with its year, like BGIS 2026");

  const idOf = await idsOfIgns(game, rows.map((row) => row.ign).filter(Boolean));
  const doc = await RankingBase.findOne({ gameId: game._id }).select("playerFinals").lean();
  const others = (doc?.playerFinals ?? []).filter((final) => {
    const other = parseMajor(final.name, majors);
    return other?.series !== major.series || other?.year !== major.year;
  });
  const final = { name, rows: rows.map(({ ign, ...row }) => ({ ...row, playerId: idOf.get(ign) ?? null })) };
  await RankingBase.updateOne(
    { gameId: game._id },
    { $set: { playerFinals: rows.length > 0 ? [...others, final] : others } },
    { upsert: true, runValidators: true },
  );
  return getPlayerFinals(gameCode);
}

// Every IGN's player id; an IGN that is not on the site is an error.
async function idsOfIgns(game, igns) {
  const players = await Player.find({ gameId: game._id, ign: { $in: igns } }).select("ign").lean();
  const idOf = new Map(players.map((player) => [player.ign, player._id]));
  const unknown = igns.find((ign) => !idOf.has(ign));
  if (unknown) throw new HttpError(400, `${unknown} is not a ${game.name} player on the site`);
  return idOf;
}

// Every player's finished matches since the ranking started. A match entered with the "Final result"
// form has no player numbers, so it is not in here.
async function playedSince(gameId, startsAt, list) {
  const tournaments = await Tournament.find(countedTournaments(gameId, list)).select("stages").lean();
  const stageNames = new Map(tournaments.flatMap((t) => t.stages.map((s) => [String(s._id), s.name])));
  const matches = await Match.find({
    tournamentId: { $in: tournaments.map((t) => t._id) },
    status: "finished",
    startTime: { $gte: startsAt },
  })
    .select("stageId mvpPlayerId")
    .lean();
  const matchById = new Map(matches.map((m) => [String(m._id), m]));
  const stats = await MatchPlayerStat.find({ matchId: { $in: matches.map((m) => m._id) } })
    .select("matchId playerId teamId kills alive")
    .lean();
  const teams = await Team.find({ _id: { $in: stats.map((stat) => stat.teamId) } }).select("country").lean();
  const indianTeams = new Set(teams.filter(isIndian).map((team) => String(team._id)));

  return stats.map((stat) => {
    const match = matchById.get(String(stat.matchId));
    return {
      playerId: stat.playerId,
      kills: stat.kills,
      alive: stat.alive,
      stage: stageNames.get(String(match.stageId)) ?? "",
      mvp: String(match.mvpPlayerId) === String(stat.playerId),
      indian: indianTeams.has(String(stat.teamId)),
    };
  });
}

// The starting numbers, for the admin form. `ign`: the linked player's name on the site, or "".
export async function getPlayerRankingBase(gameCode, list) {
  const game = await findGameByCode(gameCode);
  const { startsAt, rows } = await findBase(game, list);
  const players = await Player.find({ _id: { $in: playerIdsOf(rows) } }).select("ign").lean();
  const ignOf = new Map(players.map((p) => [String(p._id), p.ign]));
  return { startsAt, rows: rows.map(({ playerId, notPlayerIds, ...row }) => ({ ...row, ign: ignOf.get(String(playerId)) ?? "" })) };
}

// Replaces the starting numbers of one list. Matches count from the first save on, or from now with restart.
export async function savePlayerRankingBase(gameCode, list, { rows, restart }) {
  const game = await findGameByCode(gameCode);
  const idOf = await idsOfIgns(game, rows.map((row) => row.ign).filter(Boolean));

  const saved = await findBase(game, list);
  const refusedOf = new Map(saved.rows.map((row) => [row.name, row.notPlayerIds]));
  const base = {
    startsAt: saved.startsAt && !restart ? saved.startsAt : new Date(),
    rows: rows.map(({ ign, ...row }) => ({
      ...row,
      playerId: idOf.get(ign) ?? null,
      notPlayerIds: refusedOf.get(row.name),
    })),
  };
  await RankingBase.updateOne(
    { gameId: game._id },
    { $set: { [`players.${list}`]: base } },
    { upsert: true, runValidators: true },
  );
  return getPlayerRankingBase(gameCode, list);
}

// "Is this player the one in the ranking?" for every pair of names that fits, in the lists that go by matches.
export async function getRankingQuestions(gameCode) {
  const game = await findGameByCode(gameCode);
  const [doc, players] = await Promise.all([
    RankingBase.findOne({ gameId: game._id }).select("players").lean(),
    Player.find({ gameId: game._id }).select("ign teamId").sort({ ign: 1 }).populate("teamId", "name").lean(),
  ]);
  return RANKING_LISTS.filter((list) => !isKillList(gameCode, list)).flatMap((list) =>
    rankingQuestions(doc?.players?.[list]?.rows ?? [], players).map(({ player, ...row }) => ({
      list,
      ...row,
      player: { _id: player._id, ign: player.ign, team: player.teamId?.name ?? null },
    })),
  );
}

// The admin's answer. Yes: the player's matches since the ranking started count for that row, earlier ones
// on the site too. No: the pair is not asked about again.
export async function answerRankingQuestion(gameCode, { list, name, playerId, same }) {
  const game = await findGameByCode(gameCode);
  const { rows } = await findBase(game, list);
  const players = await Player.find({ gameId: game._id }).select("ign").lean();
  const question = rankingQuestions(rows, players).find((q) => q.name === name && q.player._id.equals(playerId));
  if (!question) throw new HttpError(409, "This question was already answered. Load the page again.");

  const known = new Set(players.map((p) => String(p._id)));
  const index = rows.findIndex((row) => row.name === name && !(row.playerId && known.has(String(row.playerId))));
  const row = `players.${list}.rows.${index}`;
  // The name in the filter: nothing is written if the list was saved again in the meantime.
  const { matchedCount } = await RankingBase.updateOne(
    { gameId: game._id, [`${row}.name`]: name },
    same ? { $set: { [`${row}.playerId`]: playerId } } : { $addToSet: { [`${row}.notPlayerIds`]: playerId } },
  );
  if (matchedCount === 0) throw new HttpError(409, "The ranking was changed just now. Load the page again.");
  return { saved: true };
}
