import { apiGet } from "./api";
import { gameBySlug } from "./games";

// The site's public address, used for the sitemap, robots.txt and share links.
// NEXT_PUBLIC_SITE_URL can replace it, e.g. if the site moves to another domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://arenabuzz.in").replace(/\/+$/, "");

// Page title and description for a page of one game, e.g. ("Schedule", "…") on /bgmi/schedule.
// The root layout adds " · ArenaBuzz" to every title. `searchName` is the name people search for.
export async function gameMetadata(params, title, description) {
  const game = gameBySlug((await params).game);
  if (!game) return {};
  return {
    title: `${game.searchName} ${title}`,
    description: description.replaceAll("{game}", game.searchName),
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
