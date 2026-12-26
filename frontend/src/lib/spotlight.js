// The wide picture on the home page's "Next tournament" banner, by tournament name: star players of different
// teams as a cut-out collage. It needs a transparent background and nothing below the players.
const SPOTLIGHT = {
  "BGIS 2027": {
    src: "/images/spotlight/bgis-2027.webp",
    width: 1259,
    height: 472,
    alt: "Goblin, Spower, Jonathan, Aaru and Shadow7",
  },
};

export const spotlightOf = (tournamentName) => SPOTLIGHT[tournamentName] ?? null;
