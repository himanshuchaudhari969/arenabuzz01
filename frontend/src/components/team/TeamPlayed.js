import Link from "next/link";
import ScrollTable, { FIRST_COLUMN } from "./ScrollTable";

// The team's numbers in every tournament it has played.
export default function TeamPlayed({ game, played }) {
  if (played.length === 0) return <p className="py-3 text-[15px] text-muted">No matches yet.</p>;
  return (
    <ScrollTable minWidth={600}>
      <thead>
        <tr className="text-right text-xs text-muted">
          <th className={`${FIRST_COLUMN} py-2.5 text-left font-medium`}>Tournament</th>
          <th className="px-2 font-medium">Matches</th>
          <th className="px-2 font-medium">Points</th>
          <th className="px-2 font-medium">Finishes</th>
          <th className="px-2 font-medium">Knocks</th>
          <th className="pr-3 pl-2 font-medium sm:pr-5">{game.winner.short}</th>
        </tr>
      </thead>
      <tbody>
        {played.map((row) => (
          <tr key={row.tournament._id ?? row.tournament.name} className="border-t border-line-soft text-right">
            <th className={`${FIRST_COLUMN} py-2.5 text-left font-semibold`}>
              <span className="block w-[165px] sm:w-auto sm:max-w-md">
                {row.tournament._id ? (
                  <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                    {row.tournament.name}
                  </Link>
                ) : (
                  row.tournament.name // typed in the admin panel, so it has no page
                )}
                {row.stages && <span className="block truncate text-xs font-normal text-muted">{row.stages}</span>}
              </span>
            </th>
            <td className="px-2">{row.matches}</td>
            <td className="px-2 font-extrabold text-brand">{row.points}</td>
            <td className="px-2">{row.finishes}</td>
            <td className="px-2">{row.knocks ?? "–"}</td>
            <td className="pr-3 pl-2 font-bold sm:pr-5">{row.wins}</td>
          </tr>
        ))}
      </tbody>
    </ScrollTable>
  );
}
