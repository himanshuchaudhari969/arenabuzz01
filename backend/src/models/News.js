import mongoose from "mongoose";
import { optionalRef, requiredRef, source, webUrl } from "./fields.js";

// A news story. There is no article page yet: `url` can point to the full story elsewhere.
const newsSchema = new mongoose.Schema(
  {
    gameId: requiredRef("Game"),
    tournamentId: optionalRef("Tournament"), // the series this story is about, if any
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: "" },
    tag: { type: String, default: "" }, // e.g. "Transfers", "Interviews"
    image: webUrl,
    url: webUrl,
    featured: { type: Boolean, default: false }, // shown big at the top
    publishedAt: { type: Date, required: true },
    source,
  },
  { timestamps: true },
);

newsSchema.index({ gameId: 1, publishedAt: -1 });

export default mongoose.model("News", newsSchema);
