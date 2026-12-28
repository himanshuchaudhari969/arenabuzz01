import mongoose from "mongoose";
import { PLAYER_ROLES } from "../utils/playerRoles.js";
import { optionalRef, requiredRef, webUrl } from "./fields.js";

const careerSchema = new mongoose.Schema(
  {
    teamId: requiredRef("Team"),
    role: { type: String, default: "" },
    from: { type: Date, required: true },
    to: { type: Date, default: null }, // null = still in this team
  },
  { _id: false },
);

// Numbers of a tournament whose matches are not on the site, typed in the admin panel.
const typedTournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    matches: { type: Number, required: true, min: 1 },
    kills: { type: Number, required: true, min: 0 },
    knocks: { type: Number, default: null, min: 0 }, // null = not known
    deaths: { type: Number, required: true, min: 0 },
    mvps: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const playerSchema = new mongoose.Schema(
  {
    gameId: requiredRef("Game"),
    teamId: optionalRef("Team"), // null = free agent (no team right now)
    ign: { type: String, required: true, trim: true }, // in-game name
    realName: { type: String, default: "" },
    role: {
      type: String,
      enum: PLAYER_ROLES,
      required: true,
    },
    photo: webUrl,
    dateOfBirth: Date,
    hometown: { type: String, default: "" },
    device: { type: String, default: "" },
    proDebut: Date,
    nationality: { type: String, default: "" },
    jersey: { type: String, default: "" }, // digits only, shown as #16
    inGameId: { type: String, default: "" }, // only when the player made it public
    instagram: webUrl,
    youtube: webUrl,
    careerHistory: [careerSchema],
    typedStats: {
      tournaments: [typedTournamentSchema],
      // The best single match of these tournaments. bestKills null = not known.
      bestKills: { type: Number, default: null, min: 0 },
      bestKnocks: { type: Number, default: null, min: 0 },
    },
  },
  { timestamps: true },
);

playerSchema.index({ teamId: 1 });
playerSchema.index({ gameId: 1, ign: 1 });

export default mongoose.model("Player", playerSchema);
