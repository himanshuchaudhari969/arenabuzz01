// The rankings of each game, for teams and for players. `key` is the list in the backend.
// `path` comes after /rankings or /rankings/players. BGMI also has a world ranking (owner's choice).
const LISTS = {
  BGMI: [
    { key: "india", path: "", label: "BGMI Ranking", name: "BGMI" },
    { key: "global", path: "/global", label: "PUBG Global Ranking", name: "PUBG global" },
  ],
  FREE_FIRE: [{ key: "india", path: "", label: "Free Fire Ranking", name: "Free Fire" }],
};

// The majors whose Grand Finals make the BGMI rankings, as text. The backend has the list (services/majorRanking.js).
export const MAJOR_NAMES = { india: "BGIS, BMPS and BMSD", global: "PMGO (both seasons), PMWC and PMGC" };

export const rankingLists = (game) => LISTS[game.code];

// A rank on a profile: "–" when out of the ranking.
export const rankLabel = (rank) => (rank ? `#${rank}` : "–");
