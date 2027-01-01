// The two games. `slug` is used in URLs (/bgmi, /free-fire), `code` by the backend.
// The match winner is shown with a gold medal; its label is "Chicken dinner" (BGMI) or "Booyah!" (Free Fire).
// `by` is written above the winner's name on the match result page (owner's choice); `short` heads a narrow column on a team's
// Tournaments button. "WWCD" is used only in these two places.
// `tab` is the name in the site header only (owner's choice). `searchName` is in the titles and descriptions
// Google shows for the menu pages. Everywhere else `name` is used.
export const GAMES = [
  {
    slug: "bgmi",
    code: "BGMI",
    name: "BGMI",
    tab: "BGMI",
    searchName: "BGMI",
    winner: { label: "Chicken dinner", plural: "Chicken dinners", by: "WWCD by", short: "WWCD" },
  },
  {
    slug: "free-fire",
    code: "FREE_FIRE",
    name: "Free Fire",
    tab: "FF MAX",
    searchName: "Free Fire MAX",
    winner: { label: "Booyah!", plural: "Booyahs", by: "Booyah by", short: "Booyah" },
  },
];

export const gameBySlug = (slug) => GAMES.find((game) => game.slug === slug) ?? null;

// Menu items. `path` comes after the game, e.g. /bgmi/schedule.
// Players has no menu item: the search box at the top finds them.
// `items`: the button opens a small menu with these pages instead of a page of its own (components/site/NavMenu.js).
export const SECTIONS = [
  { label: "Live Scores", path: "" },
  { label: "Schedule", path: "/schedule" },
  { label: "Tournaments", path: "/tournaments" },
  {
    label: "Rankings",
    path: "/rankings",
    items: [
      { label: "Teams", path: "/rankings", icon: "teams" },
      { label: "Players", path: "/rankings/players", icon: "player" },
    ],
  },
  { label: "News", path: "/news" },
  { label: "Videos", path: "/videos" },
];

// Every page the menu leads to, the ones in its small menus too.
export const MENU_PATHS = SECTIONS.flatMap((section) => [section.path, ...(section.items ?? []).map((item) => item.path)]);
