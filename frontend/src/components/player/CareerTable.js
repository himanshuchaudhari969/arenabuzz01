import Link from "next/link";
import { formatAverage } from "@/lib/format";

const average = (value) => (value === null ? "–" : formatAverage(value, 2));

// The player's numbers per tournament. On phones the table scrolls sideways and the names stay in place.
// The scroll box reaches the edges of the card, and the name column is only as wide as its names.
export default function CareerTable({ game, history }) {
  if (history.length === 0) return <p className="py-3 text-[15px] text-muted">Player data coming soon.</p>;
  return (
    <>
      <div className="-mx-3 overflow-x-auto sm:-mx-5">
        <table className="w-full min-w-[560px] border-collapse text-[15px]">
          <thead>
            <tr className="text-right text-xs text-muted">
              <th className="sticky left-0 w-px bg-white py-2.5 pr-2 pl-3 text-left font-medium sm:pl-5">Tournament</th>
              <th className="px-2 font-medium">Matches</th>
              <th className="px-2 font-medium">Finishes</th>
              <th className="px-2 font-medium">Knocks</th>
              <th className="px-2 font-medium">Deaths</th>
              <th className="px-2 font-medium">Avg F</th>
              <th className="px-2 font-medium">Avg K</th>
              <th className="pr-3 pl-2 font-medium sm:pr-5">MVP</th>
            </tr>
          </thead>
          <tbody>
            {history.map((row) => (
              <tr key={row.tournament._id ?? row.tournament.name} className="border-t border-line-soft text-right">
                <th className="sticky left-0 bg-white py-3 pr-2 pl-3 text-left font-semibold sm:pl-5">
                  <span className="block w-max max-w-[130px] sm:max-w-none">
                    {row.tournament._id ? (
                      <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                        {row.tournament.name}
                      </Link>
                    ) : (
                      row.tournament.name // typed in the admin panel, so it has no page
                    )}
                  </span>
                </th>
                <td className="px-2">{row.matches}</td>
                <td className="px-2 font-bold text-brand">{row.kills}</td>
                <td className="px-2">{row.knocks ?? "–"}</td>
                <td className="px-2">{row.deaths}</td>
                <td className="px-2">{average(row.killsPerMatch)}</td>
                <td className="px-2">{average(row.knocksPerMatch)}</td>
                <td className="pr-3 pl-2 font-bold text-gold-text sm:pr-5">{row.mvps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] text-muted">Avg F = finishes per match, Avg K = knocks per match.</p>
    </>
  );
}
