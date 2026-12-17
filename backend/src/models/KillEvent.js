import mongoose from "mongoose";
import { count, optionalRef, requiredRef, source } from "./fields.js";

// Source of truth for live updates. Also powers the kill feed and Undo.
const killEventSchema = new mongoose.Schema(
  {
    matchId: requiredRef("Match"),
    killerId: optionalRef("Player"), // null = died to the zone
    victimId: requiredRef("Player"),
    time: { ...count, required: true }, // seconds since the match started
    source,
  },
  { timestamps: true },
);

killEventSchema.index({ matchId: 1, time: 1 });

export default mongoose.model("KillEvent", killEventSchema);
