import mongoose from "mongoose";
import { count, optionalRef, requiredRef, source } from "./fields.js";

// Knock, revive and recall in a live match. With KillEvent, the source of truth for
// each player's state (alive, knocked, down, out). Undo deletes the latest one.
const statusEventSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    playerId: requiredRef("Player"), // the player who was knocked, revived or recalled
    byPlayerId: optionalRef("Player"), // the knocker (only for a knock)
    type: { type: String, enum: ["knock", "revive", "recall"], required: true },
    time: { ...count, required: true }, // seconds since the match started
    seq: { ...count, required: true }, // order of actions in the match, for Undo
    source,
  },
  { timestamps: true },
);

statusEventSchema.index({ matchId: 1, seq: -1 });

export default mongoose.model("StatusEvent", statusEventSchema);
