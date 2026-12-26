// The wide picture on the home page's "Next tournament" banner, by tournament name: star players of different
// teams as a cut-out collage. It needs a transparent background and nothing below the players.
// Give a changed picture a new file name: resized images stay cached under the old one.
const SPOTLIGHT = {
  "BGIS 2027": {
    src: "/images/spotlight/bgis-2027-players.webp",
    width: 1259,
    height: 472,
    alt: "Goblin, Spower, Jonathan, Aaru and Shadow7",
  },
  "FFWS India 2027 Spring": {
    src: "/images/spotlight/ffws-india-2027-spring.webp",
    width: 1344,
    height: 476,
    alt: "Shoto, Mafia, Daafiq, Troll and Arjunn",
  },
};

export const spotlightOf = (tournamentName) => SPOTLIGHT[tournamentName] ?? null;
