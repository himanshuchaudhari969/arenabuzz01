import Link from "next/link";
import { Suspense } from "react";
import { SkeletonBox } from "@/components/ui/Skeleton";
import TeamLogo from "@/components/ui/TeamLogo";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { formatDateRange, formatDay } from "@/lib/format";

const GROUPS = [
  { status: "ongoing", title: "Ongoing" },
  { status: "upcoming", title: "Upcoming" },
  { status: "completed", title: "Completed" },
];

// All tournaments of one game: Ongoing / Upcoming / Completed.
export default function TournamentsPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<TournamentsSkeleton />}>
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
      <h1 className="mb-5 text-2xl font-extrabold">{game.name} tournaments</h1>
      {tournaments.length === 0 && <p className="text-muted">No tournaments yet.</p>}
      {GROUPS.map(({ status, title }) => {
        const list = tournaments.filter((t) => t.status === status);
        if (list.length === 0) return null;
        return (
          <section key={status} className="mb-7">
            <h2 className="mb-3 text-[13px] font-bold tracking-wider text-[#3E4A44] uppercase">{title}</h2>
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
          </section>
        );
      })}
    </>
  );
}

function TournamentCard({ tournament: t, liveMatch, game }) {
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className="flex flex-col rounded-card border border-line bg-white px-5 py-4 text-ink hover:border-brand"
    >
      <span className="text-xs text-muted">{formatDateRange(t.startDate, t.endDate)}</span>
      <span className="mt-1 text-lg font-bold">{t.name}</span>
      <span className="mt-1 text-[13px] text-muted">
        {t.teamCount} teams · {t.stages.length} {t.stages.length === 1 ? "stage" : "stages"}
        {t.prizePool && ` · ${t.prizePool}`}
      </span>
      <span className="mt-3 flex min-h-7 items-center gap-2 border-t border-[#EEF1EF] pt-3 text-[13px] font-semibold">
        <CardNote tournament={t} liveMatch={liveMatch} />
      </span>
    </Link>
  );
}

function CardNote({ tournament: t, liveMatch }) {
  if (liveMatch) {
    return (
      <span className="text-live">
        LIVE · Match {liveMatch.number} · {liveMatch.map}
      </span>
    );
  }
  if (t.status === "completed" && t.champion) {
    return (
      <>
        <TeamLogo team={t.champion} size={24} />
        <span className="text-brand">Champion: {t.champion.name}</span>
      </>
    );
  }
  if (t.status === "upcoming") return <span className="text-muted">Starts {formatDay(t.startDate)}</span>;
  return <span className="text-brand">Overall table →</span>;
}

function TournamentsSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <SkeletonBox className="mb-5 h-8 w-64" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {[0, 1, 2].map((i) => (
          <SkeletonBox key={i} className="h-36" />
        ))}
      </div>
    </div>
  );
}
