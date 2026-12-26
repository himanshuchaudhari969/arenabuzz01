import Link from "next/link";
import { Suspense } from "react";
import AnnualCalendar from "@/components/tournament/AnnualCalendar";
import TournamentCard, { TournamentGridSkeleton } from "@/components/tournament/TournamentCard";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { gameMetadata } from "@/lib/seo";

// Completed tournaments shown here; older ones are on the Archive page.
const RECENT_COMPLETED = 6;

const GROUPS = [
  { status: "ongoing", title: "Ongoing" },
  { status: "upcoming", title: "Upcoming" },
  { status: "completed", title: "Completed" },
];

export function generateMetadata({ params }) {
  return gameMetadata(params, "tournaments", "Ongoing, upcoming and completed {game} esports tournaments.");
}

// Tournaments of one game: Ongoing / Upcoming / the latest Completed ones, then a link to the Archive.
export default function TournamentsPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<TournamentGridSkeleton />}>
        {params.then(({ game }) => (
          <Tournaments game={gameOrNotFound(game)} />
        ))}
      </Suspense>
    </div>
  );
}

async function Tournaments({ game }) {
  const [{ tournaments }, { matches: live }] = await Promise.all([
    apiGet(`/tournaments?game=${game.code}`),
    apiGet(`/matches?game=${game.code}&status=live&limit=10`),
  ]);

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold sm:text-2xl">{game.name} tournaments</h1>
        <AnnualCalendar gameSlug={game.slug} />
      </div>
      {tournaments.length === 0 && <p className="text-muted">No tournaments yet.</p>}
      {GROUPS.map(({ status, title }) => {
        const all = tournaments.filter((t) => t.status === status);
        // The backend sends the newest first, so the first ones are the latest.
        const list = status === "completed" ? all.slice(0, RECENT_COMPLETED) : all;
        const older = all.length - list.length;
        if (list.length === 0) return null;
        return (
          <section key={status} className="mb-7">
            <h2 className="mb-3 text-[13px] font-bold tracking-wider text-ink-soft uppercase">{title}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
              {list.map((t) => (
                <TournamentCard
                  key={t._id}
                  tournament={t}
                  liveMatch={live.find((m) => m.tournament._id === t._id)}
                  game={game}
                />
              ))}
            </div>
            {older > 0 && (
              <Link
                href={`/${game.slug}/tournaments/archive`}
                className="mt-4 inline-block text-sm font-semibold text-brand"
              >
                Archive: {older} older {older === 1 ? "tournament" : "tournaments"} →
              </Link>
            )}
          </section>
        );
      })}
    </>
  );
}
