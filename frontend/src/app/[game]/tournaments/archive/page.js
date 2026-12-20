import Link from "next/link";
import { Suspense } from "react";
import TournamentCard, { TournamentGridSkeleton } from "@/components/tournament/TournamentCard";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { formatYear } from "@/lib/format";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "tournament archive", "Every completed {game} esports tournament, by year.");
}

// Every completed tournament of one game, grouped by the year it started, newest first.
export default function TournamentArchivePage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<TournamentGridSkeleton />}>
        {params.then(({ game }) => (
          <Archive game={gameOrNotFound(game)} />
        ))}
      </Suspense>
    </div>
  );
}

async function Archive({ game }) {
  // The backend sends the newest first, so the years come out newest first too.
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}&status=completed`);
  const years = new Map();
  for (const t of tournaments) {
    const year = formatYear(t.startDate);
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(t);
  }

  return (
    <>
      <Link href={`/${game.slug}/tournaments`} className="text-sm font-semibold text-brand">
        ← All tournaments
      </Link>
      <h1 className="mt-1 mb-5 text-2xl font-extrabold">{game.name} tournament archive</h1>
      {tournaments.length === 0 && <p className="text-muted">No completed tournaments yet.</p>}
      {[...years].map(([year, list]) => (
        <section key={year} className="mb-7">
          <h2 className="mb-3 text-[13px] font-bold tracking-wider text-ink-soft uppercase">{year}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
            {list.map((t) => (
              <TournamentCard key={t._id} tournament={t} game={game} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
