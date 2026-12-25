// The two games. `slug` is used in URLs (/bgmi, /free-fire), `code` by the backend.
// The match winner is shown with a gold medal; its label is "Chicken dinner" (BGMI) or "Booyah!" (Free Fire).
// `by` is written above the winner's name on the match result page (owner's choice); only there "WWCD" is used.
// `tab` is the name in the site header only (owner's choice): PUBG covers global events too, BGMI is
// India's version. Everywhere else, page titles for Google included, `name` is used.
export const GAMES = [
  {
    slug: "bgmi",
    code: "BGMI",
    name: "BGMI",
    tab: "PUBG",
    winner: { label: "Chicken dinner", plural: "Chicken dinners", by: "WWCD by" },
  },
  {
    slug: "free-fire",
    code: "FREE_FIRE",
    name: "Free Fire",
    tab: "FF MAX",
    winner: { label: "Booyah!", plural: "Booyahs", by: "Booyah by" },
  },
];

export const gameBySlug = (slug) => GAMES.find((game) => game.slug === slug) ?? null;

// Menu items. `path` comes after the game, e.g. /bgmi/schedule.
// Players has no menu item: the search box at the top finds them.
export const SECTIONS = [
  { label: "Live Scores", path: "" },
  { label: "Schedule", path: "/schedule" },
  { label: "Tournaments", path: "/tournaments" },
  { label: "News", path: "/news" },
  { label: "Videos", path: "/videos" },
];
