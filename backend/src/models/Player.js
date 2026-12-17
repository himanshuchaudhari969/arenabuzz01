import mongoose from "mongoose";
import { requiredRef } from "./fields.js";

const careerSchema = new mongoose.Schema(
  {
    teamId: requiredRef("Team"),
    role: { type: String, default: "" },
    from: { type: Date, required: true },
    to: { type: Date, default: null }, // null = still in this team
  },
  { _id: false },
);

const playerSchema = new mongoose.Schema(
  {
    teamId: requiredRef("Team"),
    ign: { type: String, required: true, trim: true }, // in-game name
    realName: { type: String, default: "" },
    role: {
      type: String,
      enum: ["IGL", "Assaulter", "Support", "Sniper", "Substitute"],
      required: true,
    },
    photo: { type: String, default: "" },
    dateOfBirth: Date,
    hometown: { type: String, default: "" },
    device: { type: String, default: "" },
    proDebut: Date,
    careerHistory: [careerSchema],
  },
  { timestamps: true },
);

playerSchema.index({ teamId: 1 });

export default mongoose.model("Player", playerSchema);
