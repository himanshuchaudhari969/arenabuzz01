import Link from "next/link";

const average = (value) => (value === null ? "–" : value.toFixed(2));

// The player's numbers per tournament. On phones the table scrolls sideways and the names stay in place.
export default function CareerTable({ game, history }) {
  if (history.length === 0) return <p className="py-3 text-[15px] text-muted">Player data coming soon.</p>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[15px]">
          <thead>
            <tr className="text-right text-xs text-muted">
              <th className="sticky left-0 w-[26%] bg-white py-2.5 pr-2 text-left font-medium">Tournament</th>
              <th className="px-1.5 font-medium">Matches</th>
              <th className="px-1.5 font-medium">Finishes</th>
              <th className="px-1.5 font-medium">Knocks</th>
              <th className="px-1.5 font-medium">Deaths</th>
              <th className="px-1.5 font-medium">Avg F</th>
              <th className="px-1.5 font-medium">Avg K</th>
              <th className="pl-1.5 font-medium">MVP</th>
            </tr>
          </thead>
          <tbody>
            {history.map((row) => (
              <tr key={row.tournament._id ?? row.tournament.name} className="border-t border-line-soft text-right">
                <th className="sticky left-0 bg-white py-3 pr-2 text-left font-semibold">
                  {row.tournament._id ? (
                    <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                      {row.tournament.name}
                    </Link>
                  ) : (
                    row.tournament.name // typed in the admin panel, so it has no page
                  )}
                </th>
                <td className="px-1.5">{row.matches}</td>
                <td className="px-1.5 font-bold text-brand">{row.kills}</td>
                <td className="px-1.5">{row.knocks ?? "–"}</td>
                <td className="px-1.5">{row.deaths}</td>
                <td className="px-1.5">{average(row.killsPerMatch)}</td>
                <td className="px-1.5">{average(row.knocksPerMatch)}</td>
                <td className="pl-1.5 font-bold text-gold-text">{row.mvps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] text-muted">Avg F = finishes per match, Avg K = knocks per match.</p>
    </>
  );
}
