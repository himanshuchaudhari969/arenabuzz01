import mongoose from "mongoose";
import { Match, Tournament } from "../../models/index.js";
import { HttpError, notFound } from "../../utils/http.js";
import { buildSchedule, dayProblem, numberClashes, stageTeamIds } from "./tournamentRules.js";

// Scheduling matches, and editing or deleting a match until it starts.

const conflict = (message) => new HttpError(409, message);

async function findTournament(tournamentId) {
  const tournament = await Tournament.findById(tournamentId).lean();
  if (!tournament) throw notFound("Tournament");
  return tournament;
}

function findStage(tournament, stageId) {
  const stage = tournament.stages.find((s) => s._id.equals(stageId));
  if (!stage) throw new HttpError(400, "Unknown stage");
  return stage;
}

async function findUpcomingMatch(matchId, action) {
  const match = await Match.findById(matchId).lean();
  if (!match) throw notFound("Match");
  if (match.status !== "upcoming") throw conflict(`Only an upcoming match can be ${action}`);
  return match;
}

// Many matches at once: numbers in a row, a fixed gap, maps in turn. All saved or none.
export async function scheduleMatches(tournamentId, schedule) {
  const tournament = await findTournament(tournamentId);
  if (tournament.status === "completed") throw conflict("This tournament is completed");
  const stage = findStage(tournament, schedule.stageId);

  const dayError = dayProblem(stage, schedule.dayId);
  if (dayError) throw new HttpError(400, dayError);

  const rows = buildSchedule(schedule);
  const existing = await Match.distinct("number", { tournamentId, stageId: stage._id });
  const clashes = numberClashes(existing, rows.map((row) => row.number));
  if (clashes.length > 0) {
    throw conflict(`Match numbers ${clashes.join(", ")} already exist in ${stage.name}`);
  }

  const docs = rows.map((row) => ({
    ...row,
    tournamentId,
    stageId: stage._id,
    dayId: schedule.dayId,
    status: "upcoming",
    source: "admin",
  }));
  let matches;
  await mongoose.connection.transaction(async (session) => {
    matches = await Match.insertMany(docs, { session });
  });
  return { matches: matches.map((match) => match.toObject()) };
}

// changes: { number?, map?, startTime?, teamIds? } — teamIds [] = all the stage's teams.
export async function updateScheduledMatch(matchId, changes) {
  const match = await findUpcomingMatch(matchId, "edited");
  const tournament = await findTournament(match.tournamentId);
  const stage = findStage(tournament, match.stageId);

  if (changes.number !== undefined && changes.number !== match.number) {
    const taken = await Match.exists({ tournamentId: tournament._id, stageId: stage._id, number: changes.number });
    if (taken) throw conflict(`Match ${changes.number} already exists in ${stage.name}`);
  }
  if (changes.teamIds) {
    const allowed = new Set(stageTeamIds(stage, tournament).map(String));
    if (changes.teamIds.some((id) => !allowed.has(id))) {
      throw new HttpError(400, `A team in this match is not in ${stage.name}`);
    }
  }
  return Match.findByIdAndUpdate(matchId, changes, { returnDocument: "after", runValidators: true }).lean();
}

// The day only groups matches (points do not change), so it can be set at any time,
// also on a finished match of a stage that was split into days later.
export async function setMatchDay(matchId, dayId) {
  const match = await Match.findById(matchId).lean();
  if (!match) throw notFound("Match");
  const tournament = await findTournament(match.tournamentId);
  const error = dayProblem(findStage(tournament, match.stageId), dayId);
  if (error) throw new HttpError(400, error);
  return Match.findByIdAndUpdate(matchId, { dayId }, { returnDocument: "after" }).lean();
}

export async function deleteScheduledMatch(matchId) {
  await findUpcomingMatch(matchId, "deleted");
  await Match.deleteOne({ _id: matchId });
  return { deleted: true };
}
