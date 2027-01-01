import mongoose from "mongoose";
import { count, optionalRef, requiredRef } from "./fields.js";

// One team's numbers when the ranking started: matches that are not on the site.
const baseRowSchema = new mongoose.Schema(
  {
    teamId: requiredRef("Team"),
    matches: { ...count, min: 1, required: true },
    wins: count,
    points: count,
    score: { type: Number, min: 0, required: true }, // weighted points per match, see services/ranking.js
  },
  { _id: false },
);

// The world ranking's own starting numbers (an Indian team can be in both rankings).
const globalSchema = new mongoose.Schema(
  { startsAt: { type: Date, required: true }, rows: { type: [baseRowSchema], default: [] } },
  { _id: false },
);

// One player's numbers when the ranking started. A player without a profile on the site has playerId null.
const playerRowSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    playerId: optionalRef("Player"),
    // Players with a similar name that the admin said are someone else, so they are not asked about again.
    notPlayerIds: { type: [mongoose.Schema.Types.ObjectId], default: undefined },
    matches: { ...count, min: 1, required: true },
    finishes: count,
    kd: { type: Number, min: 0, required: true },
    mvps: count,
    score: { type: Number, min: 0, required: true },
  },
  { _id: false },
);

const playerListSchema = new mongoose.Schema(
  { startsAt: { type: Date, required: true }, rows: { type: [playerRowSchema], default: [] } },
  { _id: false },
);

// Every player's kills in one grand final that was not run live on the site, see services/killRanking.js.
const playerFinalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // "BGIS 2026"
    rows: [
      {
        _id: false,
        name: { type: String, required: true, trim: true },
        playerId: optionalRef("Player"),
        kills: count,
        matches: count,
      },
    ],
  },
  { _id: false },
);

// The starting numbers of a game's team rankings, one document per game: the Indian ranking in
// startsAt and rows, the world ranking in global. The player rankings are in players.
// Each can be missing until the admin saves it.
// Matches that start on or after startsAt are added automatically.
const rankingBaseSchema = new mongoose.Schema(
  {
    gameId: { ...requiredRef("Game"), unique: true },
    startsAt: { type: Date, default: null },
    rows: { type: [baseRowSchema], default: [] },
    global: { type: globalSchema, default: null },
    players: { india: playerListSchema, global: playerListSchema },
    playerFinals: { type: [playerFinalSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model("RankingBase", rankingBaseSchema);
