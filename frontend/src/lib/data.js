import { notFound } from "next/navigation";
import { apiGet } from "./api";
import { gameBySlug } from "./games";

// For server components: an unknown game in the URL shows the 404 page.
// The layout checks too, but pages render at the same time, so each page checks as well.
export function gameOrNotFound(slug) {
  const game = gameBySlug(slug);
  if (!game) notFound();
  return game;
}

// For server components: a missing or invalid id shows the 404 page.
export async function getOrNotFound(path) {
  try {
    return await apiGet(path);
  } catch (error) {
    if (error.status === 404 || error.status === 400) notFound();
    throw error;
  }
}
