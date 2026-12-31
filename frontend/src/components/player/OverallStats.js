import StatStrip from "@/components/ui/StatStrip";
import { formatAverage } from "@/lib/format";

const perMatch = (value) => (value === null ? "not entered yet" : `${formatAverage(value, 1)} per match`);

// The player's career numbers in one strip. Shown only when the player has career numbers.
export default function OverallStats({ stats, tournamentCount }) {
  const { best } = stats;
  const items = [
    ["Matches", stats.matches, `${tournamentCount} ${tournamentCount === 1 ? "tournament" : "tournaments"}`],
    ["Finishes", stats.kills, perMatch(stats.killsPerMatch)],
    ["Knocks", stats.knocks ?? "–", perMatch(stats.knocksPerMatch)],
    ["Deaths", stats.deaths, perMatch(stats.deathsPerMatch)],
    ["MVP", stats.mvps, `${Math.round((stats.mvps / stats.matches) * 100)}% of matches`],
    ["Career best", best ? `${best.kills}/${best.knocks ?? "–"}` : "–", "finishes / knocks"],
  ];
  return <StatStrip items={items} />;
}
