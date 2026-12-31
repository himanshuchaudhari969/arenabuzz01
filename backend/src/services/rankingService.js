import { Match, MatchTeamStat, RankingBase, Team, Tournament } from "../models/index.js";
import { HttpError } from "../utils/http.js";
import { findGameByCode } from "./gameService.js";
import { buildMajorRankings, MAJORS, parseMajor } from "./majorRanking.js";
import { buildRanking, isIndian, MIN_MATCHES } from "./ranking.js";
import { TEAM_FIELDS } from "./selects.js";
import { isFinalStage } from "./teamStats.js";
import { getStandings } from "./tournamentService.js";

// "india": Indian teams only. "global": teams of the whole world, Indian ones too.
export const RANKING_LISTS = ["india", "global"];

// { startsAt, rows } of one list, or null when the admin has not saved it yet.
async function findBase(game, list) {
  const doc = await RankingBase.findOne({ gameId: game._id }).lean();
  const base = list === "global" ? doc?.global : doc;
  return base?.startsAt ? { startsAt: base.startsAt, rows: base.rows } : null;
}

// One team ranking of a game. The BGMI rankings are by grand final places, see getMajorRanking; every other one
// is by matches, and empty until the admin has saved its starting numbers.
export async function getRanking(gameCode, list) {
  const game = await findGameByCode(gameCode);
  const majors = MAJORS[gameCode]?.[list];
  if (majors) return getMajorRanking(game, list, majors);
  const base = await findBase(game, list);
  if (!base) return { minMatches: MIN_MATCHES, startsAt: null, rows: [] };

  const played = await playedSince(game._id, base.startsAt, list);
  const teamIds = [...base.rows, ...played].map((row) => row.teamId);
  const found = await Team.find({ _id: { $in: teamIds } }).select(TEAM_FIELDS).lean();
  const typed = new Set(base.rows.map((row) => String(row.teamId)));
  const teams = list === "global" ? found : found.filter((t) => isIndian(t) || typed.has(String(t._id)));
  return {
    minMatches: MIN_MATCHES,
    startsAt: base.startsAt,
    rows: buildRanking({ teams, baseRows: base.rows, played }),
  };
}

// { majors, year, rows, olderYears: [{ year, rows }] }: the newest year with a finished major, then the ones before.
async function getMajorRanking(game, list, majors) {
  const [teams, tournaments] = await Promise.all([
    Team.find({ gameId: game._id }).select(`${TEAM_FIELDS} typedStats.tournaments`).lean(),
    Tournament.find({ gameId: game._id, status: "completed" }).select("name stages championTeamId").lean(),
  ]);
  const onSite = await Promise.all(
    tournaments.map(async (tournament) => {
      const major = parseMajor(tournament.name, majors);
      const final = tournament.stages.findLast((stage) => isFinalStage(stage.name));
      if (!major || !final) return [];
      const { rows } = await getStandings(tournament._id, final._id);
      return rows.map(({ team, rank }) => ({
        ...major,
        teamId: team._id,
        placement: tournament.championTeamId?.equals(team._id) ? 1 : rank,
      }));
    }),
  );
  const finals = mergeFinals(onSite.flat(), typedFinals(teams, majors));
  const [latest, ...olderYears] = buildMajorRankings({
    teams: (list === "india" ? teams.filter(isIndian) : teams).map(({ typedStats, ...team }) => team),
    finals,
    majors,
  });
  return { majors, year: latest?.year ?? null, rows: latest?.rows ?? [], olderYears };
}

// Grand final places typed on the teams' admin pages (majors that were not on the site).
export const typedFinals = (teams, majors) =>
  teams.flatMap((team) =>
    (team.typedStats?.tournaments ?? []).flatMap(({ name, playedAs, stage, placement }) => {
      const major = parseMajor(name, majors);
      return major && placement && isFinalStage(stage) ? [{ ...major, teamId: team._id, placement, ...(playedAs && { playedAs }) }] : [];
    }),
  );

// A major that was played on the site counts from there only, so nothing is counted twice. The typed row still
// gives the name the team played it under.
export function mergeFinals(onSite, typed) {
  const keyOf = ({ series, year }) => `${series} ${year}`;
  const played = new Set(onSite.map(keyOf));
  const named = onSite.map((final) => {
    const same = typed.find((t) => keyOf(t) === keyOf(final) && String(t.teamId) === String(final.teamId));
    return same?.playedAs ? { ...final, playedAs: same.playedAs } : final;
  });
  return [...named, ...typed.filter((final) => !played.has(keyOf(final)))];
}

// Tournaments whose matches count for a list of players (or of teams, when they are ranked by matches). The world
// ranking takes only those the admin has turned on: points from an India-only event (e.g. BGIS) say nothing about a team's place in the world.
export const countedTournaments = (gameId, list) => (list === "global" ? { gameId, globalRanking: true } : { gameId });

// Points of the finished matches on the site since the ranking started, per team and stage name.
async function playedSince(gameId, startsAt, list) {
  const tournaments = await Tournament.find(countedTournaments(gameId, list)).select("stages").lean();
  const stageNames = new Map(tournaments.flatMap((t) => t.stages.map((s) => [String(s._id), s.name])));
  const matches = await Match.find({
    tournamentId: { $in: tournaments.map((t) => t._id) },
    status: "finished",
    startTime: { $gte: startsAt },
  })
    .select("stageId")
    .lean();
  const stageOf = new Map(matches.map((m) => [String(m._id), stageNames.get(String(m.stageId)) ?? ""]));
  const stats = await MatchTeamStat.find({ matchId: { $in: matches.map((m) => m._id) } }).lean();
  return sumByStage(stats, stageOf);
}

// stats: MatchTeamStat rows, stageOf: Map of match id to stage name.
export function sumByStage(stats, stageOf) {
  const rows = new Map();
  for (const stat of stats) {
    const stage = stageOf.get(String(stat.matchId));
    const key = `${stat.teamId}|${stage}`;
    const row = rows.get(key) ?? { teamId: stat.teamId, stage, matches: 0, wins: 0, points: 0 };
    row.points += stat.totalPts;
    if (stat.placement !== null) row.matches += 1; // null: the team did not play this match
    if (stat.placement === 1) row.wins += 1;
    rows.set(key, row);
  }
  return [...rows.values()];
}

// The starting numbers, for the admin form.
export async function getRankingBase(gameCode, list) {
  const game = await findGameByCode(gameCode);
  return (await findBase(game, list)) ?? { startsAt: null, rows: [] };
}

// Replaces the starting numbers of one list. The ranking counts the site's matches from the first save on;
// restart: count them from now instead (for numbers that already include the matches so far).
export async function saveRankingBase(gameCode, list, { rows, restart }) {
  const game = await findGameByCode(gameCode);
  const known = await Team.countDocuments({ gameId: game._id, _id: { $in: rows.map((r) => r.teamId) } });
  if (known !== rows.length) throw new HttpError(400, `A team in the list is not a ${game.name} team`);

  const saved = await findBase(game, list);
  const base = { rows, startsAt: saved && !restart ? saved.startsAt : new Date() };
  await RankingBase.updateOne(
    { gameId: game._id },
    { $set: list === "global" ? { global: base } : base },
    { upsert: true, runValidators: true },
  );
  return getRankingBase(gameCode, list);
}
