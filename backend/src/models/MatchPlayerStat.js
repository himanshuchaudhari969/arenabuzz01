import mongoose from "mongoose";
import { count, requiredRef, source } from "./fields.js";

// One player's numbers in one match.
const matchPlayerStatSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    playerId: requiredRef("Player"),
    // Saved here too, because a player can change teams later.
    teamId: requiredRef("Team"),
    kills: count,
    // Entered after the match. null = not entered yet.
    damage: { type: Number, min: 0, default: null },
    knocks: { type: Number, min: 0, default: null },
    alive: { type: Boolean, default: true },
    source,
  },
  { timestamps: true },
);

matchPlayerStatSchema.index({ matchId: 1, playerId: 1 }, { unique: true });
matchPlayerStatSchema.index({ playerId: 1 });

export default mongoose.model("MatchPlayerStat", matchPlayerStatSchema);
