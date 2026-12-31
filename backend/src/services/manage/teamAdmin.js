import mongoose from "mongoose";
import { Game, MatchTeamStat, Player, RankingBase, Team, Tournament } from "../../models/index.js";
import { HttpError, notFound } from "../../utils/http.js";
import { findGameByCode } from "../gameService.js";
import { assertIgnsFree, assertTeamNameFree } from "./lookups.js";
import { teamArchiveBlock, teamDeleteBlock, transferCareer } from "./rosterRules.js";

// Creating, editing and deleting teams from the admin panel.

async function findTeam(teamId) {
  const team = await Team.findById(teamId).lean();
  if (!team) throw notFound("Team");
  return team;
}

// A new team, optionally with its squad ([{ ign, role }]). Saved together or not at all.
export async function createTeam(gameCode, input, squad) {
  const game = await findGameByCode(gameCode);
  await assertTeamNameFree(game, input.name);
  if (squad.length > 0) await assertIgnsFree(game, squad.map((p) => p.ign));

  const now = new Date();
  const teamId = new mongoose.Types.ObjectId();
  const players = squad.map(({ ign, role }) => ({
    gameId: game._id,
    teamId,
    ign,
    role,
    careerHistory: [{ teamId, role, from: now, to: null }],
  }));

  await mongoose.connection.transaction(async (session) => {
    await Team.create([{ _id: teamId, gameId: game._id, ...input }], { session });
    if (players.length > 0) await Player.insertMany(players, { session });
  });
  const team = await findTeam(teamId);
  return { ...team, players: await Player.find({ teamId }).lean() };
}

export async function updateTeam(teamId, changes) {
  const team = await findTeam(teamId);
  if (changes.name && changes.name !== team.name) {
    await assertTeamNameFree(await Game.findById(team.gameId).lean(), changes.name, team._id);
  }
  return Team.findByIdAndUpdate(teamId, changes, { returnDocument: "after", runValidators: true }).lean();
}

// Replaces the typed totals and tournament results (see parseTeamStats).
export async function updateTeamStats(teamId, typedStats) {
  await findTeam(teamId);
  return Team.findByIdAndUpdate(teamId, { typedStats }, { returnDocument: "after", runValidators: true }).lean();
}

// Only a team with no players, no tournament and no match history can go.
export async function deleteTeam(teamId) {
  const team = await findTeam(teamId);
  const [playerCount, tournamentCount, statCount, inRanking] = await Promise.all([
    Player.countDocuments({ teamId }),
    Tournament.countDocuments({ teamIds: teamId }),
    MatchTeamStat.countDocuments({ teamId }),
    RankingBase.exists({ $or: [{ "rows.teamId": teamId }, { "global.rows.teamId": teamId }] }),
  ]);
  const block = teamDeleteBlock({ name: team.name, playerCount, tournamentCount, statCount, inRanking });
  if (block) throw new HttpError(409, block);
  await Team.deleteOne({ _id: teamId });
  return { deleted: true };
}

// Archive a team that no longer plays. Its players are released (free agents) in the same step.
export async function archiveTeam(teamId) {
  const team = await findTeam(teamId);
  const open = await Tournament.find({ teamIds: teamId, status: { $in: ["upcoming", "ongoing"] } })
    .select("name")
    .lean();
  const block = teamArchiveBlock({
    name: team.name,
    archived: team.archived,
    openTournamentNames: open.map((t) => t.name),
  });
  if (block) throw new HttpError(409, block);

  const now = new Date();
  const players = await Player.find({ teamId }).select("role careerHistory").lean();
  await mongoose.connection.transaction(async (session) => {
    for (const player of players) {
      const careerHistory = transferCareer(player.careerHistory, { toTeamId: null, role: player.role, now });
      await Player.updateOne({ _id: player._id }, { teamId: null, careerHistory }, { session });
    }
    await Team.updateOne({ _id: teamId }, { archived: true, archivedAt: now }, { session });
  });
  return { ...(await findTeam(teamId)), releasedCount: players.length };
}

// Bring an archived team back into the pickers. Released players stay free agents.
export async function restoreTeam(teamId) {
  const team = await findTeam(teamId);
  if (!team.archived) throw new HttpError(409, `${team.name} is not archived`);
  await Team.updateOne({ _id: teamId }, { archived: false, archivedAt: null });
  return findTeam(teamId);
}
