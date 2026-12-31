import StatStrip from "@/components/ui/StatStrip";
import { formatAverage } from "@/lib/format";

// The team's numbers over all its matches. Shown only when the team has matches.
export default function TeamOverall({ game, stats, tournamentCount }) {
  // "5.5% of matches", "35% of matches": short enough for one line on phones
  const share = (value) => {
    const percent = (value / stats.matches) * 100;
    return `${formatAverage(percent, percent < 10 ? 1 : 0)}% of matches`;
  };
  const events = `${tournamentCount} ${tournamentCount === 1 ? "tournament" : "tournaments"}`;
  return (
    <StatStrip
      items={[
        ["Matches", stats.matches, tournamentCount > 0 ? events : ""],
        ["Points", stats.points, `${formatAverage(stats.pointsPerMatch, 1)} per match`],
        ["Finishes", stats.finishes, `${formatAverage(stats.finishesPerMatch, 1)} per match`],
        [game.winner.plural, stats.wins, share(stats.wins)],
        ["Top 5", stats.top5, share(stats.top5)],
        ["Avg placement", formatAverage(stats.avgPlacement, 1), "lower is better"],
      ]}
    />
  );
}
