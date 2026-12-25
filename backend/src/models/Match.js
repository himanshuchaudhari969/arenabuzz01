import mongoose from "mongoose";
import { count, optionalRef, requiredRef, source } from "./fields.js";

const matchSchema = new mongoose.Schema(
  {
    tournamentId: requiredRef("Tournament"),
    // _id of one of the tournament's stages (a subdocument, so no ref).
    stageId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // _id of one of the stage's days, or null when the stage has no days.
    dayId: { type: mongoose.Schema.Types.ObjectId, default: null },
    number: { type: Number, min: 1, required: true },
    map: { type: String, required: true },
    status: {
      type: String,
      enum: ["upcoming", "live", "finished"],
      default: "upcoming",
    },
    startTime: { type: Date, required: true },
    zonePhase: { type: Number, min: 0, default: 0 },
    // Can a dead player come back? Set when the match starts, from services/gameRules.js:
    // Free Fire on (no limit), BGMI off until the admin turns it on (once per player).
    recallEnabled: { type: Boolean, default: false },
    mvpPlayerId: optionalRef("Player"),
    // Teams that play this match. Empty = all the stage's teams. Fixed once the match starts.
    teamIds: { type: [requiredRef("Team")], default: [] },
    // Counts live actions (kills, knocks, revives, recalls, placements), so Undo can find the latest one.
    actionSeq: count,
    source,
  },
  { timestamps: true },
);

matchSchema.index({ tournamentId: 1, stageId: 1, number: 1 }, { unique: true });
matchSchema.index({ status: 1, startTime: 1 });

export default mongoose.model("Match", matchSchema);
