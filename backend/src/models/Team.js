import mongoose from "mongoose";
import { requiredRef, webUrl } from "./fields.js";

const achievementSchema = new mongoose.Schema(
  {
    place: { type: String, required: true }, // e.g. "Champion"
    event: { type: String, required: true },
    date: { type: Date, required: true },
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
    // An archived team no longer plays: it is hidden from the admin's team pickers,
    // but its page, past matches and tables stay.
    archived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

teamSchema.index({ gameId: 1, name: 1 }, { unique: true });

export default mongoose.model("Team", teamSchema);
