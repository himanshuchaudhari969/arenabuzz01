import mongoose from "mongoose";
import { optionalRef, requiredRef, webUrl } from "./fields.js";

// A part of a stage, e.g. "Day 1" of the Grand Finals. Matches point to it through dayId.
// Points still add up over the whole stage; a day only groups matches.
const daySchema = new mongoose.Schema({
  name: { type: String, required: true },
  order: { type: Number, required: true }, // 1 = first day
});

// Each stage gets its own _id. Matches point to it through stageId.
const stageSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g. "Grand Finals"
  order: { type: Number, required: true }, // 1 = first stage played
  // Teams of this stage. Empty = all the tournament's teams.
  teamIds: { type: [requiredRef("Team")], default: [] },
  // Optional. Empty = the stage is not split into days.
  days: { type: [daySchema], default: [] },
  // Champion Rush: a team with this many points becomes champion with its next match win. null = off.
  championRush: { type: Number, min: 1, default: null },
});

const tournamentSchema = new mongoose.Schema(
  {
    gameId: requiredRef("Game"),
    name: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed"],
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    prizePool: { type: String, default: "" },
    stages: [stageSchema],
    teamIds: [requiredRef("Team")],
    championTeamId: optionalRef("Team"),
    championPhoto: webUrl, // photo of the winning team, for the home page banner and the tournament's card
    // wide: melts into the card. poster: a tall picture that fills the card up to its corners.
    championPhotoType: { type: String, enum: ["wide", "poster"], default: "wide" },
    // Do its matches count in the world team ranking? Only for major international events
    // (PMGC, PMWC, PMGO, BMIC). The Indian ranking counts every tournament.
    globalRanking: { type: Boolean, default: false },
    // Position points by placement: index 0 = 1st place. Missing places get 0.
    pointsTable: {
      type: [{ type: Number, min: 0 }],
      required: true,
      validate: {
        validator: (points) => points.length > 0,
        message: "pointsTable cannot be empty",
      },
    },
  },
  { timestamps: true },
);

tournamentSchema.index({ gameId: 1, status: 1 });

export default mongoose.model("Tournament", tournamentSchema);
