import Link from "next/link";
import WinnerBadge from "@/components/match/WinnerBadge";
import { formatDay, ordinal, stageLabel } from "@/lib/format";
import ScrollTable, { FIRST_COLUMN } from "./ScrollTable";

// The team's last finished matches on the site; each one opens its result.
export default function RecentMatches({ game, matches }) {
  if (matches.length === 0) return <p className="py-3 text-[15px] text-muted">No finished matches yet.</p>;
  return (
    <ScrollTable minWidth={520}>
      <thead>
        <tr className="text-right text-xs text-muted">
          <th className={`${FIRST_COLUMN} py-2.5 text-left font-medium`}>Match</th>
          <th className="px-2 text-left font-medium">Placement</th>
          <th className="px-2 font-medium">Finish</th>
          <th className="px-2 font-medium">Position</th>
          <th className="pr-3 pl-2 font-medium sm:pr-5">Total</th>
        </tr>
      </thead>
      <tbody>
        {matches.map((row) => (
          <tr key={row.match._id} className="border-t border-line-soft text-right">
            <th className={`${FIRST_COLUMN} py-2.5 text-left font-normal`}>
              <Link href={`/${game.slug}/matches/${row.match._id}`} className="block max-w-[170px] hover:text-brand sm:max-w-none">
                <span className="block font-semibold">
                  Match {row.match.number} · {row.match.map}
                </span>
                <span className="block text-xs text-muted">
                  {row.match.tournament.name} · {stageLabel(row.match)} · {formatDay(row.match.startTime)}
                </span>
              </Link>
            </th>
            <td className="px-2">
              <span className="flex items-center gap-1.5">
                {row.placement ? ordinal(row.placement) : "No result"}
                {row.placement === 1 && <WinnerBadge game={game} className="h-5 w-5" />}
              </span>
            </td>
            <td className="px-2">{row.finishPts}</td>
            <td className="px-2">{row.positionPts}</td>
            <td className="pr-3 pl-2 font-extrabold sm:pr-5">{row.totalPts}</td>
          </tr>
        ))}
      </tbody>
    </ScrollTable>
  );
}
