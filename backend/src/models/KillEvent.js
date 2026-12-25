import mongoose from "mongoose";
import { count, optionalRef, requiredRef, source } from "./fields.js";

// Source of truth for live updates. Also powers the kill feed and Undo.
const killEventSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    killerId: optionalRef("Player"), // null = died to the zone
    victimId: requiredRef("Player"),
    time: { ...count, required: true }, // seconds since the match started
    seq: { ...count, required: true }, // order of actions in the match, for Undo
    // 1 = the victim's first death, 2 = their death after one recall, 3 = after two (Free Fire)…
    life: { type: Number, min: 1, default: 1 },
    source,
  },
  { timestamps: true },
);

killEventSchema.index({ matchId: 1, time: 1 });
killEventSchema.index({ matchId: 1, seq: -1 });
// A player dies at most once per life: so the same kill can never be saved twice.
killEventSchema.index({ matchId: 1, victimId: 1, life: 1 }, { unique: true });

export default mongoose.model("KillEvent", killEventSchema);
