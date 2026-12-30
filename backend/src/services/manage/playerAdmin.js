import { Game, KillEvent, Match, MatchPlayerStat, Player, Team } from "../../models/index.js";
import { HttpError, notFound } from "../../utils/http.js";
import { findGameByCode } from "../gameService.js";
import { assertIgnsFree } from "./lookups.js";
import { mayBeSamePlayer } from "../rankingNames.js";
import {
  checkCareer,
  checkStarterLimit,
  playerDeleteBlock,
  setOpenRole,
  transferCareer,
} from "./rosterRules.js";

// Creating, editing, moving and deleting players from the admin panel.

const conflict = (message) => new HttpError(409, message);

async function findPlayer(playerId) {
  const player = await Player.findById(playerId).lean();
  if (!player) throw notFound("Player");
  return player;
}

// The team a player is joining: it must exist, be in the same game and have room for a starter.
async function teamToJoin(teamId, gameId, { playerId, role }) {
  const team = await Team.findById(teamId).lean();
  if (!team) throw notFound("Team");
  if (!team.gameId.equals(gameId)) throw new HttpError(400, "That team is in another game");
  if (team.archived) throw conflict(`${team.name} is archived. Restore it first.`);
  const teamPlayers = await Player.find({ teamId }).select("role").lean();
  const block = checkStarterLimit({ teamName: team.name, teamPlayers, playerId, role });
  if (block) throw conflict(block);
  return team;
}

// Squads are locked while a match is live, so its players cannot move or change role.
async function assertNotInLiveMatch(player) {
  const matchIds = await MatchPlayerStat.distinct("matchId", { playerId: player._id });
  if (await Match.exists({ _id: { $in: matchIds }, status: "live" })) {
    throw conflict(`${player.ign} is playing a live match. Try again after it finishes.`);
  }
}

// Players already on the site whose name fits one of these IGNs, with or without a team tag. The admin is
// asked about them first: a second profile would split one player's matches in two.
export async function findSimilarPlayers(gameCode, igns) {
  const game = await findGameByCode(gameCode);
  const players = await Player.find({ gameId: game._id }).select("ign teamId").sort({ ign: 1 }).populate("teamId", "name").lean();
  return players
    .filter((player) => igns.some((ign) => mayBeSamePlayer(ign, player.ign)))
    .map((player) => ({ _id: player._id, ign: player.ign, team: player.teamId?.name ?? null }));
}

// teamId null = a free agent.
export async function createPlayer(gameCode, input, teamId) {
  const game = await findGameByCode(gameCode);
  await assertIgnsFree(game, [input.ign]);
  const now = new Date();
  const careerHistory = [];
  if (teamId) {
    await teamToJoin(teamId, game._id, { playerId: null, role: input.role });
    careerHistory.push({ teamId, role: input.role, from: now, to: null });
  }
  const player = await Player.create({ ...input, gameId: game._id, teamId, careerHistory });
  return player.toObject();
}

export async function updatePlayer(playerId, changes) {
  const player = await findPlayer(playerId);
  const game = await Game.findById(player.gameId).lean();
  if (changes.ign && changes.ign !== player.ign) await assertIgnsFree(game, [changes.ign], player._id);

  const update = { ...changes };
  if (changes.role && changes.role !== player.role) {
    await assertNotInLiveMatch(player);
    if (player.teamId) await teamToJoin(player.teamId, player.gameId, { playerId, role: changes.role });
    update.careerHistory = setOpenRole(player.careerHistory, changes.role);
  }
  return Player.findByIdAndUpdate(playerId, update, { returnDocument: "after", runValidators: true }).lean();
}

// Move to another team, or release (teamId null). Past matches keep the old team.
export async function transferPlayer(playerId, teamId) {
  const player = await findPlayer(playerId);
  if (teamId === null && !player.teamId) throw conflict(`${player.ign} is already a free agent`);
  await assertNotInLiveMatch(player);
  if (teamId && player.teamId?.equals(teamId)) {
    const team = await Team.findById(teamId).select("name").lean();
    throw conflict(`${player.ign} is already in ${team.name}`);
  }
  if (teamId) await teamToJoin(teamId, player.gameId, { playerId: null, role: player.role });
  const careerHistory = transferCareer(player.careerHistory, {
    toTeamId: teamId,
    role: player.role,
    now: new Date(),
  });
  return Player.findByIdAndUpdate(
    playerId,
    { teamId, careerHistory },
    { returnDocument: "after", runValidators: true },
  ).lean();
}

// Replaces the team history: old teams and the date of joining the current one.
export async function updateCareer(playerId, career) {
  const player = await findPlayer(playerId);
  const block = checkCareer({ career, currentTeamId: player.teamId, now: new Date() });
  if (block) throw new HttpError(400, block);
  const teamIds = [...new Set(career.map((entry) => String(entry.teamId)))];
  const found = await Team.countDocuments({ _id: { $in: teamIds }, gameId: player.gameId });
  if (found !== teamIds.length) throw new HttpError(400, "A team in the list is not in this game");

  // The form has no roles, so a team that was already in the list keeps its role.
  const roleIn = (teamId) => player.careerHistory.find((entry) => entry.teamId.equals(teamId))?.role ?? "";
  const careerHistory = career.map((entry) => ({
    ...entry,
    from: entry.from ?? player.createdAt, // still not known: see hideUnknownJoinDates
    role: entry.to === null ? player.role : roleIn(entry.teamId),
  }));
  return Player.findByIdAndUpdate(playerId, { careerHistory }, { returnDocument: "after", runValidators: true }).lean();
}

// Replaces the typed career numbers (see parseTypedStats).
export async function updateTypedStats(playerId, typedStats) {
  await findPlayer(playerId);
  return Player.findByIdAndUpdate(playerId, { typedStats }, { returnDocument: "after", runValidators: true }).lean();
}

// Only a player who never played a match can be deleted.
export async function deletePlayer(playerId) {
  const player = await findPlayer(playerId);
  await assertNotInLiveMatch(player);
  const [statCount, killCount] = await Promise.all([
    MatchPlayerStat.countDocuments({ playerId }),
    KillEvent.countDocuments({ $or: [{ killerId: playerId }, { victimId: playerId }] }),
  ]);
  const block = playerDeleteBlock({ ign: player.ign, statCount, killCount });
  if (block) throw conflict(block);
  await Player.deleteOne({ _id: playerId });
  return { deleted: true };
}
