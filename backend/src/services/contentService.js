import { News, Video } from "../models/index.js";

// Newest first. The featured story (if any) comes first.
export async function listNews({ gameId, limit }) {
  return News.find({ gameId })
    .sort({ featured: -1, publishedAt: -1 })
    .limit(limit)
    .select("-gameId -source -createdAt -updatedAt -__v")
    .lean();
}

export async function listVideos({ gameId, category, limit }) {
  const filter = { gameId };
  if (category) filter.category = category;
  const videos = await Video.find(filter)
    .sort({ publishedAt: -1 })
    .limit(limit)
    .select("-gameId -source -createdAt -updatedAt -__v")
    .populate("tournamentId", "name")
    .lean();
  return videos.map(({ tournamentId, ...video }) => ({ ...video, tournament: tournamentId }));
}
