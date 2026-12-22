import Link from "next/link";
import WinnerBadge from "@/components/match/WinnerBadge";

// Top of the overall table, for the Home sidebar.
export default function StandingsMini({ standings, game, limit = 8 }) {
  const { tournament, stage, matchesPlayed, rows, liveMatches = [] } = standings;
  const live = liveMatches.map((m) => `Match ${m.number}`).join(", ");
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Overall standings</h2>
        <Link href={`/${game.slug}/tournaments/${tournament._id}`} className="text-[13px] font-semibold text-brand">
          Full table
        </Link>
      </div>
      <p className="mt-1 mb-2 text-xs text-muted">
        {tournament.name} · {stage.name} · after {matchesPlayed} {matchesPlayed === 1 ? "match" : "matches"}
        {live && <span className="font-semibold text-live"> + {live} live</span>}
      </p>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1.5 font-semibold">#</th>
            <th className="font-semibold">Team</th>
            <th className="text-right font-semibold">
              <WinnerBadge game={game} className="h-5 w-5" />
            </th>
            <th className="text-right font-semibold">Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((row) => (
            <tr key={row.team._id} className="border-t border-line-soft">
              <td className="py-2 text-muted">{row.rank}</td>
              <td className="font-semibold">
                <Link href={`/${game.slug}/teams/${row.team._id}`} className="hover:text-brand">
                  {row.team.name}
                </Link>
              </td>
              <td className="text-right">{row.wins}</td>
              <td className="text-right font-bold">{row.totalPts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
