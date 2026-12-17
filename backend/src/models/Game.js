import mongoose from "mongoose";

const gameSchema = new mongoose.Schema({
  code: { type: String, enum: ["BGMI", "FREE_FIRE"], required: true, unique: true },
  name: { type: String, required: true },
});

export default mongoose.model("Game", gameSchema);
