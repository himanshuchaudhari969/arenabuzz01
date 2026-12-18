import mongoose from "mongoose";

export const GAME_CODES = ["BGMI", "FREE_FIRE"];

const gameSchema = new mongoose.Schema({
  code: { type: String, enum: GAME_CODES, required: true, unique: true },
  name: { type: String, required: true },
});

export default mongoose.model("Game", gameSchema);
