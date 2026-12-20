// The two games. `slug` is used in URLs (/bgmi, /free-fire), `code` by the backend.
// The match winner is shown with a gold medal; its label is "Chicken dinner" (BGMI) or "Booyah!" (Free Fire).
// Never the text "WWCD".
export const GAMES = [
  {
    slug: "bgmi",
    code: "BGMI",
    name: "BGMI",
    winner: { label: "Chicken dinner", plural: "Chicken dinners" },
  },
  {
    slug: "free-fire",
    code: "FREE_FIRE",
    name: "Free Fire",
    winner: { label: "Booyah!", plural: "Booyahs" },
  },
];

export const gameBySlug = (slug) => GAMES.find((game) => game.slug === slug) ?? null;

// Menu items. `path` comes after the game, e.g. /bgmi/schedule.
export const SECTIONS = [
  { label: "Live Scores", path: "" },
  { label: "Schedule", path: "/schedule" },
  { label: "Tournaments", path: "/tournaments" },
  { label: "Players", path: "/players" },
  { label: "News", path: "/news" },
  { label: "Videos", path: "/videos" },
];
