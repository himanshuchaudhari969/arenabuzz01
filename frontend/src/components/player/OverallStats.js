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
  return (
    <dl
      aria-label="Overall"
      className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-night-chip bg-night-chip md:grid-cols-6"
    >
      {items.map(([label, value, note]) => (
        <div key={label} className="bg-night-card px-3 py-3.5 sm:px-4">
          <dt className="text-xs font-semibold text-night-muted">{label}</dt>
          <dd className="text-[26px] leading-tight font-extrabold">{value}</dd>
          <dd className="text-xs text-night-muted">{note}</dd>
        </div>
      ))}
    </dl>
  );
}
