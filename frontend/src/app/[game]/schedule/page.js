import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import { Suspense } from "react";
import LiveUpdates from "@/components/match/LiveUpdates";
import WinnerBadge from "@/components/match/WinnerBadge";
import PillTabs from "@/components/ui/PillTabs";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { formatTime, groupByDay, stageLabel } from "@/lib/format";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "schedule and results", "Upcoming {game} esports matches and results with winners and MVPs.");
}

const PAGE_SIZE = 30;
const MAX_RESULTS = 300; // the most the API sends

// Schedule: Upcoming (live matches first) or Results (?tab=results&show=60), grouped by day.
export default function SchedulePage({ params, searchParams }) {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<ScheduleSkeleton />}>
        {Promise.all([params, searchParams]).then(([{ game }, query]) => (
          <Schedule game={gameOrNotFound(game)} showResults={query.tab === "results"} show={query.show} />
        ))}
      </Suspense>
    </div>
  );
}

async function Schedule({ game, showResults, show }) {
  const size = Math.min(MAX_RESULTS, Math.max(PAGE_SIZE, Number.parseInt(show, 10) || PAGE_SIZE));
  const list = (status, limit) =>
    apiGet(`/matches?game=${game.code}&status=${status}&limit=${limit}`).then((d) => d.matches);
  const matches = showResults
    ? await list("finished", size)
    : (await Promise.all([list("live", 10), list("upcoming", 30)])).flat();

  const tabs = [
    { label: "Upcoming", href: `/${game.slug}/schedule`, active: !showResults },
    { label: "Results", href: `/${game.slug}/schedule?tab=results`, active: showResults },
  ];

  return (
    <>
      {/* A match starting or finishing moves it between the lists. */}
      <LiveUpdates game={game.code} />
      <h1 className="mb-4 text-2xl font-extrabold">{game.name} schedule</h1>
      <PillTabs tabs={tabs} label="Schedule" />

      {matches.length === 0 && (
        <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">
          {showResults ? "No finished matches yet." : "No upcoming matches right now."}
        </p>
      )}

      {groupByDay(matches).map(({ day, items }) => (
        <section key={day} className="mb-5">
          <h2 className="mb-2 text-[13px] font-bold text-ink-soft">{day}</h2>
          <ul className="overflow-hidden rounded-card border border-line bg-white">
            {items.map((match) => (
              <li key={match._id} className="border-t border-line-soft first:border-t-0">
                {match.status === "finished" ? (
                  <ResultRow match={match} game={game} />
                ) : (
                  <UpcomingRow match={match} game={game} />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {showResults && matches.length === size && size < MAX_RESULTS && (
        <Link
          href={`/${game.slug}/schedule?tab=results&show=${size + PAGE_SIZE}`}
          scroll={false}
          className="block rounded-card border border-line bg-white py-3 text-center text-sm font-semibold text-brand hover:bg-row-hover"
        >
          Show older results
        </Link>
      )}
    </>
  );
}

function MatchTitle({ match }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-bold">
        Match {match.number} · {match.map}
      </span>
      <span className="block truncate text-xs text-muted">
        {match.tournament.name} · {stageLabel(match)}
      </span>
    </span>
  );
}

// Live rows open the live page. Upcoming rows have no page yet, so they are plain text.
function UpcomingRow({ match, game }) {
  if (match.status === "live") {
    return (
      <Link
        href={`/${game.slug}/matches/${match._id}`}
        className="flex items-center gap-4 px-5 py-3.5 text-sm hover:bg-row-hover"
      >
        <LiveBadge className="w-16 shrink-0 text-xs" />
        <MatchTitle match={match} />
        <span className="shrink-0 text-xs font-semibold text-brand">{match.teamsAlive} teams alive →</span>
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 text-sm">
      <span className="w-16 shrink-0 text-xs font-bold text-muted">{formatTime(match.startTime)}</span>
      <MatchTitle match={match} />
    </div>
  );
}

// Finished match: winner with its badge and points, MVP, and a link to the result.
function ResultRow({ match, game }) {
  return (
    <Link
      href={`/${game.slug}/matches/${match._id}`}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-sm hover:bg-row-hover"
    >
      <MatchTitle match={match} />
      <span className="flex shrink-0 items-center gap-3">
        {match.winner && (
          <span className="flex items-center gap-1.5">
            <WinnerBadge game={game} className="h-6 w-6" />
            <span>
              <span className="block font-bold">{match.winner.team.name}</span>
              <span className="block text-xs text-muted">
                {match.winner.totalPts} pts · {match.winner.finishPts} finishes
              </span>
            </span>
          </span>
        )}
        {match.mvp && (
          <span className="text-xs text-muted">
            MVP <span className="font-semibold text-ink">{match.mvp.ign}</span>
          </span>
        )}
        <span className="text-xs font-semibold text-brand">Points table →</span>
      </span>
    </Link>
  );
}

function ScheduleSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <SkeletonBox className="mb-4 h-8 w-56" />
      <SkeletonBox className="h-96" />
    </div>
  );
}
