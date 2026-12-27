import Link from "next/link";
import TeamLogo from "@/components/ui/TeamLogo";
import { durationLabel, periodLabel, teamHistory } from "@/lib/career";

// The teams a player has been in, on a line from the current one down. now: the time the page was made.
export default function TeamHistory({ game, career, now }) {
  const history = teamHistory(career);
  if (history.length === 0) return <p className="py-3 text-[15px] text-muted">No teams yet.</p>;
  return (
    <ol className="pt-2">
      {history.map(({ team, from, to }, index) => (
        <li key={`${team._id}-${to}`} className="flex gap-4">
          <div className="flex flex-col items-center">
            <TeamLogo team={team} size={48} />
            {index < history.length - 1 && <span aria-hidden="true" className="w-0.5 flex-1 bg-field-line" />}
          </div>
          <div className="min-w-0 pb-6">
            <p className="flex flex-wrap items-center gap-2 text-[17px] font-bold">
              <Link href={`/${game.slug}/teams/${team._id}`} className="hover:text-brand">
                {team.name}
              </Link>
              {!to && (
                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-dark">Current</span>
              )}
            </p>
            <p className="mt-0.5 text-sm text-muted">{periodLabel({ from, to })}</p>
            {from && <p className="text-sm text-muted">{durationLabel(from, to ?? now)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
