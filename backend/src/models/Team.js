import mongoose from "mongoose";
import { requiredRef } from "./fields.js";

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
    logo: { type: String, default: "" },
    country: { type: String, default: "India" },
    foundedYear: Number,
    achievements: [achievementSchema],
  },
  { timestamps: true },
);

teamSchema.index({ gameId: 1, name: 1 }, { unique: true });

export default mongoose.model("Team", teamSchema);
