import mongoose from "mongoose";
import { count, requiredRef, webUrl } from "./fields.js";

const achievementSchema = new mongoose.Schema(
  {
    place: { type: String, required: true }, // e.g. "Champion"
    event: { type: String, required: true },
    date: { type: Date, required: true },
  },
  { _id: false },
);

// The team's totals up to a day, typed in the admin panel. Matches on the site after that day are added to them.
const typedTotalsSchema = new mongoose.Schema(
  {
    until: { type: Date, required: true },
    matches: { ...count, min: 1, required: true },
    points: count,
    finishes: count,
    wins: count,
    top5: count,
    avgPlacement: { type: Number, min: 1, required: true },
    // Matches that top5 and avgPlacement cover, when it is not the same as `matches` (null = the same): more when a
    // tournament with wrong data was left out of the totals, fewer when one was added without its placements.
    placedMatches: { type: Number, default: null, min: 1 },
  },
  { _id: false },
);

// A tournament result typed in the admin panel (see mergeResults in services/teamStats.js).
const typedResultSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    playedAs: { type: String, default: "", trim: true }, // the team's name back then, "" = the same as now
    stage: { type: String, default: "" },
    placement: { type: Number, default: null, min: 1 }, // null = not known
    teamCount: { type: Number, default: null, min: 1 },
    prizePool: { type: String, default: "" },
    prizeWon: { type: String, default: "" },
  },
  { _id: false },
);

// The team's numbers in one tournament up to the day of the totals (see playedTournaments in services/teamStats.js).
const typedPlayedSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    stages: { type: String, default: "" }, // e.g. "Grand Finals, Semi Finals"
    matches: { ...count, min: 1, required: true },
    points: count,
    finishes: count,
    knocks: { type: Number, default: null, min: 0 }, // null = not known
    wins: count,
  },
  { _id: false },
);

const teamSchema = new mongoose.Schema(
  {
    gameId: requiredRef("Game"),
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, uppercase: true, maxlength: 4 },
    logo: webUrl,
    country: { type: String, default: "India" },
    foundedYear: Number,
    achievements: [achievementSchema],
    typedStats: {
      totals: { type: typedTotalsSchema, default: null },
      played: [typedPlayedSchema],
      tournaments: [typedResultSchema],
    },
    // An archived team no longer plays: it is hidden from the admin's team pickers,
    // but its page, past matches and tables stay.
    archived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

teamSchema.index({ gameId: 1, name: 1 }, { unique: true });

export default mongoose.model("Team", teamSchema);
