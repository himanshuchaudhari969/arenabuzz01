import mongoose from "mongoose";
import { content } from "./data.js";

const HOUR = 60 * 60 * 1000;
const newId = () => new mongoose.Types.ObjectId();

/**
 * Sample news and videos.
 * games:       [{ _id, code }]
 * tournaments: [{ _id, gameId, name }]  used to link news and videos to their tournament
 */
export function buildContent({ games, tournaments, now = new Date() }) {
  const news = [];
  const videos = [];
  const ago = (hours) => new Date(now.getTime() - hours * HOUR);

  for (const game of games) {
    const sample = content[game.code];
    if (!sample) continue;
    const tournamentId = (name) =>
      tournaments.find((t) => String(t.gameId) === String(game._id) && t.name === name)?._id ?? null;

    for (const item of sample.news) {
      news.push({
        _id: newId(),
        gameId: game._id,
        tournamentId: item.tournament ? tournamentId(item.tournament) : null,
        title: item.title,
        summary: item.summary ?? "",
        tag: item.tag,
        featured: item.featured ?? false,
        publishedAt: ago(item.hoursAgo),
        source: "admin",
      });
    }
    for (const item of sample.videos) {
      videos.push({
        _id: newId(),
        gameId: game._id,
        tournamentId: item.tournament ? tournamentId(item.tournament) : null,
        title: item.title,
        category: item.category,
        durationSeconds: Math.round(item.minutes * 60),
        publishedAt: ago(item.hoursAgo),
        source: "admin",
      });
    }
  }
  return { news, videos };
}
