// Star players shown on the home page's "Next tournament" banner, by tournament name.
// Pick players from different teams. A photo needs a transparent background.
const SPOTLIGHT = {
  "BGIS 2027": [
    { name: "Goblin", team: "SouL", photo: "/images/players/soul-goblin.webp" },
    { name: "Spower", team: "GodLike", photo: "/images/players/godl-spower.webp" },
    { name: "Jonathan", team: "TAG", photo: "/images/spotlight/tag-jonathan.webp" },
    { name: "AK", team: "Orangutan", photo: "/images/players/og-ak.webp" },
    { name: "Shadow7", team: "RNTX", photo: "/images/players/rntx-shadow7.webp" },
  ],
};

export const spotlightOf = (tournamentName) => SPOTLIGHT[tournamentName] ?? [];
