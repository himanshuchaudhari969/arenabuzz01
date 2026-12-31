import Link from "next/link";
import WinnerBadge from "@/components/match/WinnerBadge";
import { formatDay, ordinal, stageLabel } from "@/lib/format";

// The team's place in every tournament, then its last matches on the site.
export default function TeamResults({ game, results, recentMatches }) {
  return (
    <>
      {results.length === 0 ? (
        <p className="py-3 text-[15px] text-muted">No tournament results yet.</p>
      ) : (
        <ScrollTable minWidth={560}>
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className={`${FIRST} py-2.5 font-medium`}>Tournament</th>
              <th className="px-2 font-medium">Stage</th>
              <th className="px-2 text-center font-medium">Placement</th>
              <th className="px-2 text-right font-medium">Prize pool</th>
              <th className="pr-3 pl-2 text-right font-medium sm:pr-5">Prize won</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row) => (
              <tr key={row.tournament._id ?? row.tournament.name} className="border-t border-line-soft">
                <th className={`${FIRST} py-3 text-left font-semibold`}>
                  <span className="block w-max max-w-[130px] sm:max-w-none">
                    {row.tournament._id ? (
                      <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                        {row.tournament.name}
                      </Link>
                    ) : (
                      row.tournament.name // typed in the admin panel, so it has no page
                    )}
                  </span>
                  {row.ongoing && <span className="block text-xs font-medium text-brand">Ongoing</span>}
                </th>
                <td className="px-2 text-ink-soft">{row.stage || "–"}</td>
                <td className="px-2 text-center font-bold whitespace-nowrap">{placeOf(row)}</td>
                <td className="px-2 text-right whitespace-nowrap">{row.prizePool || "–"}</td>
                <td className="pr-3 pl-2 text-right font-bold whitespace-nowrap sm:pr-5">{row.prizeWon || "–"}</td>
              </tr>
            ))}
          </tbody>
        </ScrollTable>
      )}

      {recentMatches.length > 0 && (
        <>
          <h2 className="mt-6 mb-1 text-lg font-bold">Recent matches</h2>
          <ScrollTable minWidth={520}>
            <thead>
              <tr className="text-right text-xs text-muted">
                <th className={`${FIRST} py-2.5 text-left font-medium`}>Match</th>
                <th className="px-2 text-left font-medium">Placement</th>
                <th className="px-2 font-medium">Finish</th>
                <th className="px-2 font-medium">Position</th>
                <th className="pr-3 pl-2 font-medium sm:pr-5">Total</th>
              </tr>
            </thead>
            <tbody>
              {recentMatches.map((row) => (
                <tr key={row.match._id} className="border-t border-line-soft text-right">
                  <th className={`${FIRST} py-2.5 text-left font-normal`}>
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
        </>
      )}
    </>
  );
}

// The first column stays in place while the table scrolls sideways on phones.
const FIRST = "sticky left-0 bg-white pr-2 pl-3 sm:pl-5";

// "#4 / 16"
function placeOf({ placement, teamCount }) {
  if (!placement) return "–";
  return teamCount ? `#${placement} / ${teamCount}` : `#${placement}`;
}

// The scroll box reaches the edges of the card.
function ScrollTable({ minWidth, children }) {
  return (
    <div className="-mx-3 overflow-x-auto sm:-mx-5">
      <table className="w-full border-collapse text-[15px]" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}
