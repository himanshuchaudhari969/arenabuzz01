import { apiGet } from "./api";
import { gameBySlug } from "./games";

// The site's public address, used for the sitemap, robots.txt and share links.
// Set NEXT_PUBLIC_SITE_URL on Vercel when the site moves to its own domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://arenabuzz.vercel.app").replace(/\/+$/, "");

// Page title and description for a page of one game, e.g. ("Schedule", "…") on /bgmi/schedule.
// The root layout adds " · ArenaBuzz" to every title.
export async function gameMetadata(params, title, description) {
  const game = gameBySlug((await params).game);
  if (!game) return {};
  return {
    title: `${game.name} ${title}`,
    description: description.replaceAll("{game}", game.name),
  };
}

// Metadata from one API item (a match, team, player or tournament). If the item cannot be
// loaded, the page still gets a plain title; the page itself shows the error or "not found".
export async function itemMetadata(path, build) {
  try {
    return build(await apiGet(path));
  } catch {
    return {};
  }
}
