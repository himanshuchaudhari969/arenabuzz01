// The two games. `slug` is used in URLs (/bgmi, /free-fire), `code` by the backend.
// The match winner is shown with a gold medal; its label is "Chicken dinner" (BGMI) or "Booyah!" (Free Fire).
// `by` is written above the winner's name on the match result page (owner's choice); only there "WWCD" is used.
// `tab` is the name in the site header only (owner's choice). `searchName` is in the titles and descriptions
// Google shows for the menu pages. Everywhere else `name` is used.
export const GAMES = [
  {
    slug: "bgmi",
    code: "BGMI",
    name: "BGMI",
    tab: "BGMI",
    searchName: "BGMI",
    winner: { label: "Chicken dinner", plural: "Chicken dinners", by: "WWCD by" },
  },
  {
    slug: "free-fire",
    code: "FREE_FIRE",
    name: "Free Fire",
    tab: "FF MAX",
    searchName: "Free Fire MAX",
    winner: { label: "Booyah!", plural: "Booyahs", by: "Booyah by" },
  },
];

export const gameBySlug = (slug) => GAMES.find((game) => game.slug === slug) ?? null;

// Menu items. `path` comes after the game, e.g. /bgmi/schedule.
// Players has no menu item: the search box at the top finds them.
// `games`: only these games have the page (none = both).
// `items`: the button opens a small menu with these pages instead of a page of its own (components/site/NavMenu.js).
export const SECTIONS = [
  { label: "Live Scores", path: "" },
  { label: "Schedule", path: "/schedule" },
  { label: "Tournaments", path: "/tournaments" },
  {
    label: "Rankings",
    path: "/rankings",
    games: ["bgmi"],
    items: [
      { label: "Teams", path: "/rankings", icon: "teams" },
      { label: "Players", path: "/rankings/players", icon: "player" },
    ],
  },
  { label: "News", path: "/news" },
  { label: "Videos", path: "/videos" },
];

export const sectionsOf = (slug) => SECTIONS.filter((section) => !section.games || section.games.includes(slug));

export const hasRankings = (game) => sectionsOf(game.slug).some((section) => section.path === "/rankings");
