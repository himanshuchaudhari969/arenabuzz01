import { connection } from "next/server";
import { apiGet } from "@/lib/api";
import { GAMES, SECTIONS } from "@/lib/games";
import { SITE_PAGES } from "@/lib/infoPages";
import { rankingLists } from "@/lib/rankings";
import { SITE_URL } from "@/lib/seo";

// sitemap.xml: the pages search engines should know about.
// Built on each request, so a new tournament or team shows up without a new deploy.
export default async function sitemap() {
  await connection();
  const page = (path, priority) => ({ url: `${SITE_URL}${path}`, priority });

  const entries = [];
  for (const game of GAMES) {
    entries.push(page(`/${game.slug}`, 1));
    for (const section of SECTIONS.filter((s) => s.path)) entries.push(page(`/${game.slug}${section.path}`, 0.8));
    entries.push(page(`/${game.slug}/tournaments/archive`, 0.5));
    if (rankingLists(game).some((list) => list.key === "global")) entries.push(page(`/${game.slug}/rankings/global`, 0.8));
    entries.push(...(await gameItems(game, page)));
  }
  entries.push(...SITE_PAGES.map((p) => page(`/info/${p.slug}`, 0.3)));
  return entries;
}

// Tournaments and teams of one game. If the API is down, the sitemap still lists the main pages.
async function gameItems(game, page) {
  try {
    const [{ tournaments }, { teams }] = await Promise.all([
      apiGet(`/tournaments?game=${game.code}`),
      apiGet(`/teams?game=${game.code}`),
    ]);
    return [
      ...tournaments.map((t) => page(`/${game.slug}/tournaments/${t._id}`, t.status === "completed" ? 0.5 : 0.9)),
      // Archived teams are mostly old teams from players' histories, with an empty page.
      ...teams.filter((t) => !t.archived).map((t) => page(`/${game.slug}/teams/${t._id}`, 0.4)),
    ];
  } catch {
    return [];
  }
}
