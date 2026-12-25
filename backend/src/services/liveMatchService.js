import mongoose from "mongoose";
import {
  Game,
  KillEvent,
  Match,
  MatchPlayerStat,
  MatchTeamStat,
  Player,
  StatusEvent,
  Team,
  Tournament,
} from "../models/index.js";
import { groupBy } from "../utils/groupBy.js";
import { HttpError } from "../utils/http.js";
import {
  canFinish,
  checkKill,
  checkKnock,
  checkPlacement,
  checkRecall,
  checkRevive,
  creditedKiller,
  pickLastAction,
  rebuildMatchStats,
  victimLife,
} from "./liveRules.js";
import { gameRules } from "./gameRules.js";
import { checkFinalResult, finalResultRows } from "./finalResult.js";
import { findMatch, getKillFeed, getMatch } from "./matchService.js";
import { pickMvp } from "./matchTable.js";
import { announceMatchChange } from "../realtime/matchEvents.js";
import { withMatchLock } from "../utils/matchLock.js";
import { checkStartable, resolveMatchTeamIds } from "./manage/tournamentRules.js";

// Every live write goes through this file. The admin panel calls it today; a future
// data API would call the same functions from an adapter in src/adapters/.
// `source` ("admin" or "api") is saved on every write.

const SQUAD_SIZE = 4;
const FEED_LENGTH = 15;
const DUPLICATE_KEY = 11000;

const conflict = (message) => new HttpError(409, message);

// What the admin control screen shows. Every write returns this.
export async function getControlState(matchId) {
  const [match, feed] = await Promise.all([getMatch(matchId), getKillFeed(matchId, FEED_LENGTH)]);
  return { match, feed };
}

// After every write: tell viewers (through Socket.io) and give the admin the new state.
async function afterChange(matchId) {
  const state = await getControlState(matchId);
  announceMatchChange({ matchId, gameCode: state.match.game.code, status: state.match.status });
  return state;
}

const secondsSinceStart = (match) =>
  Math.max(0, Math.floor((Date.now() - match.startTime.getTime()) / 1000));

// The live rules of the game this match belongs to (recall limit, words for messages).
async function rulesOfMatch(match) {
  const tournament = await Tournament.findById(match.tournamentId).select("gameId").populate("gameId", "code").lean();
  return gameRules(tournament?.gameId?.code);
}

async function findLiveMatch(matchId) {
  const match = await findMatch(matchId);
  if (match.status !== "live") throw conflict("This match is not live");
  return match;
}

// Gives the next action number. Fails if the match stopped being live meanwhile.
async function nextActionSeq(matchId) {
  const match = await Match.findOneAndUpdate(
    { _id: matchId, status: "live" },
    { $inc: { actionSeq: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!match) throw conflict("This match is not live");
  return match.actionSeq;
}

// Saves kills, player states and points again from the kill and status events.
async function rebuildMatch(match, source) {
  const matchId = match._id;
  const [current, events, statusEvents, playerStats, teamStats, tournament] = await Promise.all([
    Match.findById(matchId).select("recallEnabled").lean(), // fresh: the switch may have just changed
    KillEvent.find({ matchId }).lean(),
    StatusEvent.find({ matchId }).lean(),
    MatchPlayerStat.find({ matchId }).lean(),
    MatchTeamStat.find({ matchId }).lean(),
    Tournament.findById(match.tournamentId).select("pointsTable gameId").populate("gameId", "code").lean(),
  ]);
  const { players, teams } = rebuildMatchStats({
    events,
    statusEvents,
    playerStats,
    teamStats,
    pointsTable: tournament.pointsTable,
    recallEnabled: Boolean(current?.recallEnabled),
    maxRecalls: gameRules(tournament.gameId?.code).maxRecalls,
  });

  const update = (rows, pick) =>
    rows.map((row) => ({
      updateOne: { filter: { _id: row._id }, update: { $set: { ...pick(row), source } } },
    }));
  await Promise.all([
    MatchPlayerStat.bulkWrite(update(players, ({ kills, alive, status, recalls, recalled }) => ({ kills, alive, status, recalls, recalled }))),
    MatchTeamStat.bulkWrite(
      update(teams, ({ finishPts, positionPts, totalPts }) => ({ finishPts, positionPts, totalPts })),
    ),
  ]);
}

// upcoming → live. Adds the match's teams (match → stage → tournament list), each with
// up to 4 non-substitute players. Refuses if a team has no such player.
async function startMatchUnlocked(matchId, source) {
  const planned = await findMatch(matchId); // 404 if it does not exist
  if (planned.status !== "upcoming") throw conflict("Only an upcoming match can be started");
  const tournament = await Tournament.findById(planned.tournamentId).lean();
  const stage = tournament.stages.find((s) => s._id.equals(planned.stageId));
  const teamIds = resolveMatchTeamIds({ match: planned, stage, tournament });

  const [game, teams, players] = await Promise.all([
    Game.findById(tournament.gameId).select("code").lean(),
    Team.find({ _id: { $in: teamIds } }).select("name").lean(),
    Player.find({ teamId: { $in: teamIds }, role: { $ne: "Substitute" } })
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
  ]);
  const playersByTeam = groupBy(players, (player) => player.teamId);
  const startError = checkStartable({
    teams: teams.map((team) => ({
      _id: team._id,
      name: team.name,
      starterCount: playersByTeam.get(String(team._id))?.length ?? 0,
    })),
  });
  if (startError) throw conflict(startError);

  const match = await Match.findOneAndUpdate(
    { _id: matchId, status: "upcoming" },
    {
      status: "live",
      startTime: new Date(),
      zonePhase: 1,
      actionSeq: 0,
      recallEnabled: gameRules(game?.code).recallByDefault, // Free Fire: on. BGMI: the admin turns it on.
      source,
    },
    { returnDocument: "after" },
  ).lean();
  if (!match) throw conflict("Only an upcoming match can be started");

  const playing = teams.map((team) => team._id);
  await MatchTeamStat.insertMany(playing.map((teamId) => ({ matchId, teamId, source })));
  await MatchPlayerStat.insertMany(
    playing.flatMap((teamId) =>
      (playersByTeam.get(String(teamId)) ?? [])
        .slice(0, SQUAD_SIZE)
        .map((player) => ({ matchId, playerId: player._id, teamId, source })),
    ),
  );
  // The first match to start makes the tournament "ongoing".
  await Tournament.updateOne({ _id: tournament._id, status: "upcoming" }, { status: "ongoing" });
  return afterChange(matchId);
}

// One click on the killer, one on the victim. killerId null = died to the zone (or bled out).
// A knocked victim finished by the knocker's team, or bled out, counts for the knocker.
async function recordKillUnlocked(matchId, { killerId: finisherId, victimId }, source) {
  const match = await findLiveMatch(matchId);
  const [playerStats, lastKnock] = await Promise.all([
    MatchPlayerStat.find({ matchId }).lean(),
    StatusEvent.findOne({ matchId, playerId: victimId, type: "knock" }).sort({ seq: -1 }).lean(),
  ]);
  const knockerId = lastKnock?.byPlayerId ? String(lastKnock.byPlayerId) : null;
  const error = checkKill({ playerStats, killerId: finisherId, victimId, knockerId });
  if (error) throw conflict(error);
  const killerId = creditedKiller({ playerStats, knockerId, killerId: finisherId, victimId });

  const victim = playerStats.find((stat) => String(stat.playerId) === String(victimId));
  const seq = await nextActionSeq(matchId);
  const time = secondsSinceStart(match);
  try {
    await KillEvent.create({ matchId, killerId, victimId, life: victimLife(victim), time, seq, source });
  } catch (createError) {
    if (createError.code === DUPLICATE_KEY) throw conflict("The victim is already eliminated");
    throw createError;
  }
  await rebuildMatch(match, source);
  return afterChange(matchId);
}

// Knock (with the knocker), revive and recall. Each is one status event.
async function recordStatus(matchId, { type, playerId, byPlayerId = null }, check, source) {
  const match = await findLiveMatch(matchId);
  const [playerStats, { words }] = await Promise.all([
    MatchPlayerStat.find({ matchId }).lean(),
    rulesOfMatch(match),
  ]);
  const error = check({ playerStats, recallEnabled: Boolean(match.recallEnabled), words });
  if (error) throw conflict(error);

  const seq = await nextActionSeq(matchId);
  await StatusEvent.create({ matchId, playerId, byPlayerId, type, time: secondsSinceStart(match), seq, source });
  await rebuildMatch(match, source);
  return afterChange(matchId);
}

function recordKnockUnlocked(matchId, { knockerId, victimId }, source) {
  return recordStatus(
    matchId,
    { type: "knock", playerId: victimId, byPlayerId: knockerId },
    ({ playerStats }) => checkKnock({ playerStats, knockerId, victimId }),
    source,
  );
}

function recordReviveUnlocked(matchId, { playerId }, source) {
  return recordStatus(
    matchId,
    { type: "revive", playerId },
    ({ playerStats }) => checkRevive({ playerStats, playerId }),
    source,
  );
}

function recordRecallUnlocked(matchId, { playerId }, source) {
  return recordStatus(
    matchId,
    { type: "recall", playerId },
    ({ playerStats, recallEnabled, words }) => checkRecall({ playerStats, playerId, recallEnabled, words }),
    source,
  );
}

// Recall (Free Fire: revive) on or off for this match. Not an undo-able action.
async function setRecallEnabledUnlocked(matchId, recallEnabled, source) {
  const match = await Match.findOneAndUpdate(
    { _id: matchId, status: "live" },
    { $set: { recallEnabled, source } },
    { returnDocument: "after" },
  ).lean();
  if (!match) {
    await findMatch(matchId);
    throw conflict("This match is not live");
  }
  await rebuildMatch(match, source);
  return afterChange(matchId);
}

async function setPlacementUnlocked(matchId, { teamId, placement }, source) {
  const match = await findLiveMatch(matchId);
  const [teamStats, playerStats] = await Promise.all([
    MatchTeamStat.find({ matchId }).lean(),
    MatchPlayerStat.find({ matchId }).lean(),
  ]);
  const error = checkPlacement({ teamStats, playerStats, teamId, placement });
  if (error) throw conflict(error);

  const seq = await nextActionSeq(matchId);
  try {
    const result = await MatchTeamStat.updateOne(
      { matchId, teamId, placement: null },
      { $set: { placement, placedSeq: seq, source } },
    );
    if (result.modifiedCount === 0) throw conflict("This team already has a placement");
  } catch (updateError) {
    if (updateError.code === DUPLICATE_KEY) throw conflict(`Another team is already #${placement}`);
    throw updateError;
  }
  await rebuildMatch(match, source);
  return afterChange(matchId);
}

async function ignFinder(ids) {
  const players = await Player.find({ _id: { $in: ids.filter(Boolean) } }).select("ign").lean();
  return (id) => players.find((p) => p._id.equals(id))?.ign ?? "Unknown player";
}

// Removes the latest kill, knock/revive/recall or placement, whichever came last.
async function undoLastActionUnlocked(matchId, source) {
  const match = await findLiveMatch(matchId);
  const [lastEvent, lastStatus, lastPlaced] = await Promise.all([
    KillEvent.findOne({ matchId }).sort({ seq: -1 }).lean(),
    StatusEvent.findOne({ matchId }).sort({ seq: -1 }).lean(),
    MatchTeamStat.findOne({ matchId, placedSeq: { $ne: null } }).sort({ placedSeq: -1 }).lean(),
  ]);
  const action = pickLastAction({ lastEvent, lastStatus, lastPlaced });
  if (!action) throw conflict("Nothing to undo");

  let undone;
  if (action === "kill") {
    await KillEvent.deleteOne({ _id: lastEvent._id });
    const ign = await ignFinder([lastEvent.killerId, lastEvent.victimId]);
    const killer = lastEvent.killerId ? ign(lastEvent.killerId) : "Zone";
    undone = `Undid kill: ${killer} → ${ign(lastEvent.victimId)}`;
  } else if (action === "status") {
    await StatusEvent.deleteOne({ _id: lastStatus._id });
    const [ign, { words }] = await Promise.all([
      ignFinder([lastStatus.byPlayerId, lastStatus.playerId]),
      rulesOfMatch(match),
    ]);
    const statusName = { revive: words.getUp, recall: words.verb }[lastStatus.type];
    undone =
      lastStatus.type === "knock"
        ? `Undid knock: ${ign(lastStatus.byPlayerId)} → ${ign(lastStatus.playerId)}`
        : `Undid ${statusName}: ${ign(lastStatus.playerId)}`;
  } else {
    await MatchTeamStat.updateOne(
      { _id: lastPlaced._id },
      { $set: { placement: null, placedSeq: null, source } },
    );
    const team = await Team.findById(lastPlaced.teamId).select("name").lean();
    undone = `Undid placement: ${team?.name ?? "Team"} #${lastPlaced.placement}`;
  }

  await rebuildMatch(match, source);
  return { ...(await afterChange(matchId)), undone };
}

async function setZonePhaseUnlocked(matchId, zonePhase, source) {
  const result = await Match.updateOne(
    { _id: matchId, status: "live" },
    { $set: { zonePhase, source } },
  );
  if (result.matchedCount === 0) {
    await findMatch(matchId);
    throw conflict("This match is not live");
  }
  return afterChange(matchId);
}

// live → finished. Every team needs a placement first.
async function finishMatchUnlocked(matchId, source) {
  await findLiveMatch(matchId);
  const [teamStats, playerStats] = await Promise.all([
    MatchTeamStat.find({ matchId }).lean(),
    MatchPlayerStat.find({ matchId }).lean(),
  ]);
  if (!canFinish(teamStats)) throw conflict("Give every team a placement first");

  const mvp = pickMvp(playerStats);
  const result = await Match.updateOne(
    { _id: matchId, status: "live" },
    { $set: { status: "finished", mvpPlayerId: mvp?.playerId ?? null, source } },
  );
  if (result.modifiedCount === 0) throw conflict("This match is not live");
  return afterChange(matchId);
}

// After the match: damage and knocks from the final results screen.
async function savePlayerResultsUnlocked(matchId, entries, source) {
  const match = await findMatch(matchId);
  if (match.status !== "finished") {
    throw conflict("Damage can be entered only after the match is finished");
  }
  const playerStats = await MatchPlayerStat.find({ matchId }).lean();
  const inMatch = new Set(playerStats.map((stat) => String(stat.playerId)));
  const stranger = entries.find((entry) => !inMatch.has(entry.playerId));
  if (stranger) throw new HttpError(400, "A player in the list did not play this match");

  if (entries.length > 0) {
    await MatchPlayerStat.bulkWrite(
      entries.map(({ playerId, damage, knocks }) => ({
        updateOne: { filter: { matchId, playerId }, update: { $set: { damage, knocks, source } } },
      })),
    );
  }

  // Damage breaks MVP ties, so pick the MVP again.
  const updated = await MatchPlayerStat.find({ matchId }).lean();
  const mvp = pickMvp(updated);
  await Match.updateOne({ _id: matchId }, { $set: { mvpPlayerId: mvp?.playerId ?? null, source } });
  return afterChange(matchId);
}

// A match that was not run live: every team's placement and kills at once → finished.
// No player numbers are saved (they are not known), so the match has no MVP or kill feed.
// startTime puts back the real time of a match that was started late by mistake; map corrects the map.
async function saveFinalResultUnlocked(matchId, { teams, startTime, map }, source) {
  const match = await findMatch(matchId);
  const [tournament, teamStats, hasPlayers, hasKills, hasStatusEvents] = await Promise.all([
    Tournament.findById(match.tournamentId).lean(),
    MatchTeamStat.find({ matchId }).select("teamId").lean(),
    MatchPlayerStat.exists({ matchId }),
    KillEvent.exists({ matchId }),
    StatusEvent.exists({ matchId }),
  ]);
  if (hasKills || hasStatusEvents || (match.status === "finished" && hasPlayers)) {
    throw conflict("This match has kill-by-kill data, so its result comes from live control");
  }

  const stage = tournament.stages.find((s) => s._id.equals(match.stageId));
  const teamIds =
    match.status === "upcoming"
      ? resolveMatchTeamIds({ match, stage, tournament })
      : teamStats.map((stat) => stat.teamId);
  const error = checkFinalResult({ teams, teamIds });
  if (error) throw new HttpError(400, error);

  const rows = finalResultRows({ matchId, teams, pointsTable: tournament.pointsTable, source });
  const changes = {
    status: "finished",
    mvpPlayerId: null,
    source,
    ...(startTime && { startTime }),
    ...(map && { map }),
  };
  await mongoose.connection.transaction(async (session) => {
    const result = await Match.updateOne({ _id: matchId, status: match.status }, { $set: changes }, { session });
    if (result.matchedCount === 0) throw conflict("This match just changed. Reload and try again.");
    await MatchPlayerStat.deleteMany({ matchId }, { session });
    await MatchTeamStat.deleteMany({ matchId }, { session });
    await MatchTeamStat.insertMany(rows, { session });
    await Tournament.updateOne({ _id: tournament._id, status: "upcoming" }, { status: "ongoing" }, { session });
  });
  return afterChange(matchId);
}

// Every write runs alone for its match (see utils/matchLock.js): check, save and rebuild
// finish before the next write to the same match starts.
const locked =
  (write) =>
  (matchId, ...args) =>
    withMatchLock(matchId, () => write(matchId, ...args));

export const startMatch = locked(startMatchUnlocked);
export const recordKill = locked(recordKillUnlocked);
export const recordKnock = locked(recordKnockUnlocked);
export const recordRevive = locked(recordReviveUnlocked);
export const recordRecall = locked(recordRecallUnlocked);
export const setRecallEnabled = locked(setRecallEnabledUnlocked);
export const setPlacement = locked(setPlacementUnlocked);
export const undoLastAction = locked(undoLastActionUnlocked);
export const setZonePhase = locked(setZonePhaseUnlocked);
export const finishMatch = locked(finishMatchUnlocked);
export const savePlayerResults = locked(savePlayerResultsUnlocked);
export const saveFinalResult = locked(saveFinalResultUnlocked);
