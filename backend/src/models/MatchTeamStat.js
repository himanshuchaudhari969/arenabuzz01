import mongoose from "mongoose";
import { count, requiredRef, source } from "./fields.js";

// One team's points in one match.
const matchTeamStatSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    teamId: requiredRef("Team"),
    placement: { type: Number, min: 1, default: null }, // null = still playing, or no result (did not play)
    placedSeq: { type: Number, default: null }, // action number of the placement, for Undo
    finishPts: count,
    positionPts: count,
    penaltyPts: count, // points taken away by the organizer
    // finish + position - penalty, so it can be below 0.
    totalPts: { type: Number, default: 0, validate: Number.isInteger },
    source,
  },
  { timestamps: true },
);

matchTeamStatSchema.index({ matchId: 1, teamId: 1 }, { unique: true });
matchTeamStatSchema.index({ teamId: 1 });
// Two teams cannot get the same placement in one match.
matchTeamStatSchema.index(
  { matchId: 1, placement: 1 },
  { unique: true, partialFilterExpression: { placement: { $type: "number" } } },
);

export default mongoose.model("MatchTeamStat", matchTeamStatSchema);
