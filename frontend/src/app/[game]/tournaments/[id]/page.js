import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import LiveUpdates from "@/components/match/LiveUpdates";
import DayTabs from "@/components/tournament/DayTabs";
import OverallTableCard, { PointsLegend } from "@/components/tournament/OverallTableCard";
import TournamentHeader from "@/components/tournament/TournamentHeader";
import PillTabs from "@/components/ui/PillTabs";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/tournaments/${id}`, (t) => ({
    title: `${t.name} points table`,
    description: `Overall points table of ${t.name} (${t.game.name}): wins, finish points, position points and totals.`,
  }));
}

// Overall points table: all finished matches of one stage added together, plus the live match so far.
// The stage comes from ?stage=<stageId>; without it the backend picks the latest started stage.
// ?day=<dayId> shows only that day of the stage.
export default function OverallTablePage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ game, id }, query]) => (
        <OverallTable game={gameOrNotFound(game)} id={id} stageId={query.stage} dayId={query.day} />
      ))}
    </Suspense>
  );
}

async function OverallTable({ game, id, stageId, dayId }) {
  const tournament = await getOrNotFound(`/tournaments/${id}`);
  if (tournament.game.code !== game.code) notFound();
  if (tournament.stages.length === 0) {
    return (
      <>
        <TournamentHeader tournament={tournament} game={game} active="table" />
        <Message>The stages of this tournament are not announced yet.</Message>
      </>
    );
  }

  const filter = new URLSearchParams();
  if (typeof stageId === "string") filter.set("stageId", stageId);
  if (typeof dayId === "string") filter.set("dayId", dayId);
  const [standings, { matches }, { news }] = await Promise.all([
    getOrNotFound(`/tournaments/${id}/standings?${filter}`),
    apiGet(`/matches?game=${game.code}&tournamentId=${id}&limit=100`),
    apiGet(`/news?game=${game.code}&tournamentId=${id}&limit=3`),
  ]);

  const stage = standings.stage;
  const base = `/${game.slug}/tournaments/${id}`;
  // Latest stage first, like the prototype: Grand Finals / Semi Finals / League Stage.
  const stageTabs = [...standings.stages].reverse().map((s) => ({
    label: s.name,
    href: `${base}?stage=${s._id}`,
    active: s._id === stage._id,
  }));

  return (
    <>
      {standings.liveMatches.length > 0 && <LiveUpdates game={game.code} fallbackSeconds={20} />}
      <TournamentHeader tournament={tournament} game={game} active="table" />
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6">
        <PillTabs tabs={stageTabs} label="Stage" />
        <DayTabs
          standings={standings}
          hrefFor={(day) => `${base}?stage=${stage._id}${day ? `&day=${day}` : ""}`}
        />

        {standings.rows.length === 0 ? (
          <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">
            Teams are not announced yet. The points table will show here once they are.
          </p>
        ) : (
          <OverallTableCard
            standings={standings}
            matches={matches}
            game={game}
            champion={tournament.champion}
            liveHref={(live) => `/${game.slug}/matches/${live._id}`}
          />
        )}

        <PointsLegend pointsTable={tournament.pointsTable} />
        <LatestNews news={news} game={game} />
      </div>
    </>
  );
}

// Up to 3 newest stories linked to this tournament. Hidden when there are none.
function LatestNews({ news, game }) {
  if (news.length === 0) return null;
  return (
    <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 sm:px-6">
      <h2 className="mb-1 text-sm font-bold">Latest news</h2>
      <ul>
        {news.map((story) => (
          <li key={story._id} className="border-t border-line-soft py-3 first:border-t-0">
            {story.tag && <span className="block text-xs font-bold text-brand">{story.tag}</span>}
            {story.url ? (
              <a
                href={story.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block leading-snug font-bold hover:text-brand"
              >
                {story.title}
              </a>
            ) : (
              <span className="block leading-snug font-bold">{story.title}</span>
            )}
            <span className="block text-xs text-muted">{formatDateTime(story.publishedAt)}</span>
          </li>
        ))}
      </ul>
      <Link href={`/${game.slug}/news`} className="mt-1 inline-block text-[13px] font-semibold text-brand">
        All {game.name} news →
      </Link>
    </section>
  );
}

function Message({ children }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">{children}</p>
    </div>
  );
}
