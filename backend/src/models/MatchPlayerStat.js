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
    // Still in the game: alive or knocked.
    alive: { type: Boolean, default: true },
    status: { type: String, enum: ["alive", "knocked", "down", "out"], default: "alive" },
    recalls: count, // times brought back after dying (BGMI: at most 1, Free Fire: no limit)
    recalled: { type: Boolean, default: false }, // recalls > 0
    source,
  },
  { timestamps: true },
);

matchPlayerStatSchema.index({ matchId: 1, playerId: 1 }, { unique: true });
matchPlayerStatSchema.index({ playerId: 1 });

export default mongoose.model("MatchPlayerStat", matchPlayerStatSchema);
