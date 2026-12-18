import mongoose from "mongoose";
import { count, requiredRef, source } from "./fields.js";

// One team's points in one match.
const matchTeamStatSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    teamId: requiredRef("Team"),
    placement: { type: Number, min: 1, default: null }, // null = still playing
    placedSeq: { type: Number, default: null }, // action number of the placement, for Undo
    finishPts: count,
    positionPts: count,
    totalPts: count,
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
