import Link from "next/link";
import { formatDateRange, teamCountLabel } from "@/lib/format";

const STATUS_LABEL = { ongoing: "Ongoing", upcoming: "Upcoming", completed: "Completed" };

// Dark header of a tournament, with Overall table | Squads tabs under it.
export default function TournamentHeader({ tournament, game, active }) {
  const base = `/${game.slug}/tournaments/${tournament._id}`;
  const tabs = [
    { key: "table", label: "Overall table", href: base },
    { key: "squads", label: "Squads", href: `${base}/squads` },
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <p className="text-xs font-bold tracking-wider text-night-muted">
            {game.name.toUpperCase()} · {STATUS_LABEL[tournament.status].toUpperCase()}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">{tournament.name}</h1>
          <p className="mt-1 text-sm text-night-muted">
            {formatDateRange(tournament.startDate, tournament.endDate)} · {teamCountLabel(tournament.teams.length)}
            {tournament.prizePool && ` · Prize pool ${tournament.prizePool}`}
          </p>
        </div>
      </section>
      <nav aria-label="Tournament" className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl gap-6 px-4 text-sm font-semibold sm:px-6">
          {tabs.map((tab) =>
            tab.key === active ? (
              <span key={tab.key} aria-current="page" className="border-b-[3px] border-brand pt-3.5 pb-[11px] text-ink">
                {tab.label}
              </span>
            ) : (
              <Link key={tab.key} href={tab.href} className="py-3.5 text-muted hover:text-ink">
                {tab.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </>
  );
}
