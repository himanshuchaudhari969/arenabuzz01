import Link from "next/link";
import ScrollTable, { FIRST_COLUMN } from "./ScrollTable";

// The team's place in every tournament.
export default function TeamResults({ game, results }) {
  if (results.length === 0) return <p className="py-3 text-[15px] text-muted">No tournament results yet.</p>;
  return (
    <ScrollTable minWidth={560}>
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className={`${FIRST_COLUMN} py-2.5 font-medium`}>Tournament</th>
          <th className="px-2 font-medium">Stage</th>
          <th className="px-2 text-center font-medium">Placement</th>
          <th className="px-2 text-right font-medium">Prize pool</th>
          <th className="pr-3 pl-2 text-right font-medium sm:pr-5">Prize won</th>
        </tr>
      </thead>
      <tbody>
        {results.map((row) => (
          <tr key={row.tournament._id ?? row.tournament.name} className="border-t border-line-soft">
            <th className={`${FIRST_COLUMN} py-3 text-left font-semibold`}>
              <span className="block w-max max-w-[130px] sm:max-w-none">
                {row.tournament._id ? (
                  <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                    {row.tournament.name}
                  </Link>
                ) : (
                  row.tournament.name // typed in the admin panel, so it has no page
                )}
              </span>
              {row.playedAs && <span className="block text-xs font-normal text-muted">as {row.playedAs}</span>}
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
  );
}

// "#4 / 16"
function placeOf({ placement, teamCount }) {
  if (!placement) return "–";
  return teamCount ? `#${placement} / ${teamCount}` : `#${placement}`;
}
