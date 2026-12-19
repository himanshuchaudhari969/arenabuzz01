import { News, Video } from "../models/index.js";

// Newest first. The featured story (if any) comes first.
// With a tournamentId, only that tournament's news, newest first.
export async function listNews({ gameId, tournamentId = null, limit }) {
  const filter = { gameId };
  if (tournamentId) filter.tournamentId = tournamentId;
  const news = await News.find(filter)
    .sort(tournamentId ? { publishedAt: -1 } : { featured: -1, publishedAt: -1 })
    .limit(limit)
    .select("-gameId -source -createdAt -updatedAt -__v")
    .populate("tournamentId", "name")
    .lean();
  return news.map(({ tournamentId: tournament, ...story }) => ({ ...story, tournament }));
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
