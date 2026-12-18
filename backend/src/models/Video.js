import mongoose from "mongoose";
import { count, optionalRef, requiredRef, source, webUrl } from "./fields.js";

export const VIDEO_CATEGORIES = ["highlights", "full-match", "interview"];

// A video, usually on YouTube (`url`). It can belong to a tournament.
const videoSchema = new mongoose.Schema(
  {
    gameId: requiredRef("Game"),
    tournamentId: optionalRef("Tournament"),
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: VIDEO_CATEGORIES, required: true },
    durationSeconds: count,
    thumbnail: webUrl,
    url: webUrl,
    publishedAt: { type: Date, required: true },
    source,
  },
  { timestamps: true },
);

videoSchema.index({ gameId: 1, publishedAt: -1 });

export default mongoose.model("Video", videoSchema);
