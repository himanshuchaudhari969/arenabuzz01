import mongoose from "mongoose";
import { Game, MatchTeamStat, Player, Team, Tournament } from "../../models/index.js";
import { HttpError, notFound } from "../../utils/http.js";
import { findGameByCode } from "../gameService.js";
import { assertIgnsFree, assertTeamNameFree } from "./lookups.js";
import { teamDeleteBlock } from "./rosterRules.js";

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

// Only a team with no players, no tournament and no match history can go.
export async function deleteTeam(teamId) {
  const team = await findTeam(teamId);
  const [playerCount, tournamentCount, statCount] = await Promise.all([
    Player.countDocuments({ teamId }),
    Tournament.countDocuments({ teamIds: teamId }),
    MatchTeamStat.countDocuments({ teamId }),
  ]);
  const block = teamDeleteBlock({ name: team.name, playerCount, tournamentCount, statCount });
  if (block) throw new HttpError(409, block);
  await Team.deleteOne({ _id: teamId });
  return { deleted: true };
}
