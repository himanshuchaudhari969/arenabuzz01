import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import WinnerBadge from "@/components/match/WinnerBadge";
import TournamentHeader from "@/components/tournament/TournamentHeader";
import PillTabs from "@/components/ui/PillTabs";
import TeamLogo from "@/components/ui/TeamLogo";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { formatDateTime, ordinal } from "@/lib/format";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/tournaments/${id}`, (t) => ({
    title: `${t.name} points table`,
    description: `Overall points table of ${t.name} (${t.game.name}): wins, finish points, position points and totals.`,
  }));
}

// Overall points table: all finished matches of one stage added together.
// The stage comes from ?stage=<stageId>; without it the backend picks the latest started stage.
export default function OverallTablePage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ game, id }, query]) => (
        <OverallTable game={gameOrNotFound(game)} id={id} stageId={query.stage} />
      ))}
    </Suspense>
  );
}

async function OverallTable({ game, id, stageId }) {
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

  const stageQuery = typeof stageId === "string" ? `?stageId=${encodeURIComponent(stageId)}` : "";
  const [standings, { matches }, { news }] = await Promise.all([
    getOrNotFound(`/tournaments/${id}/standings${stageQuery}`),
    apiGet(`/matches?game=${game.code}&tournamentId=${id}&limit=100`),
    apiGet(`/news?game=${game.code}&tournamentId=${id}&limit=3`),
  ]);

  const stage = standings.stage;
  const stageMatches = matches.filter((m) => m.stage?._id === stage._id);
  const liveMatch = stageMatches.find((m) => m.status === "live");
  const base = `/${game.slug}/tournaments/${id}`;
  // Latest stage first, like the prototype: Grand Finals / Semi Finals / League Stage.
  const stageTabs = [...standings.stages].reverse().map((s) => ({
    label: s.name,
    href: `${base}?stage=${s._id}`,
    active: s._id === stage._id,
  }));

  return (
    <>
      <TournamentHeader tournament={tournament} game={game} active="table" />
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6">
        <PillTabs tabs={stageTabs} label="Stage" />

        <section className="rounded-card border border-line bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">{stage.name} · Overall table</h2>
            <p className="text-xs text-muted">
              After {standings.matchesPlayed} of {stageMatches.length} matches
            </p>
          </div>
          {liveMatch && (
            <p className="mt-2 text-[13px] text-muted">
              <LiveBadge /> Match {liveMatch.number} is not added yet.{" "}
              <Link href={`/${game.slug}/matches/${liveMatch._id}`} className="font-semibold text-brand">
                See live points →
              </Link>
            </p>
          )}

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="w-10 py-2.5 font-semibold">#</th>
                  <th className="font-semibold">Team</th>
                  <th className="text-right font-semibold">Matches</th>
                  <th className="text-right font-semibold">
                    <WinnerBadge game={game} className="h-5 w-5" />
                    <span className="sr-only"> {game.winner.plural}</span>
                  </th>
                  <th className="text-right font-semibold">Finish</th>
                  <th className="text-right font-semibold">Position</th>
                  <th className="text-right font-semibold">Total</th>
                  <th className="pl-6 font-semibold">Last 5</th>
                </tr>
              </thead>
              <tbody>
                {standings.rows.map((row) => (
                  <tr key={row.team._id} className="border-t border-line-soft">
                    <td className="py-2.5 text-muted">{row.rank}</td>
                    <td>
                      <Link
                        href={`/${game.slug}/teams/${row.team._id}`}
                        className="flex items-center gap-2.5 font-semibold hover:text-brand"
                      >
                        <TeamLogo team={row.team} size={28} className="bg-ink" />
                        {row.team.name}
                      </Link>
                    </td>
                    <td className="text-right">{row.matches}</td>
                    <td className="text-right">{row.wins}</td>
                    <td className="text-right">{row.finishPts}</td>
                    <td className="text-right">{row.positionPts}</td>
                    <td className="text-right font-extrabold">{row.totalPts}</td>
                    <td className="pl-6">
                      <LastFive placements={row.lastFive} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <PointsLegend pointsTable={tournament.pointsTable} />
        <LatestNews news={news} game={game} />
      </div>
    </>
  );
}

// Placements of the last 5 matches, oldest first. 1st place is green.
function LastFive({ placements }) {
  if (placements.length === 0) return <span className="text-muted">–</span>;
  return (
    <span className="flex gap-1">
      {placements.map((place, index) => (
        <span
          key={index}
          title={`${ordinal(place)} place`}
          className={`flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-[11px] font-bold ${
            place === 1 ? "bg-brand text-white" : place <= 5 ? "bg-brand-soft text-brand-dark" : "bg-line-soft text-muted"
          }`}
        >
          {place}
        </span>
      ))}
    </span>
  );
}

// How points are given in this tournament. The table comes from the backend config.
function PointsLegend({ pointsTable }) {
  const lastWithPoints = pointsTable.findLastIndex((points) => points > 0);
  return (
    <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] sm:px-6">
      <h2 className="mb-2 text-sm font-bold">How points work</h2>
      <p className="text-muted">Finish points: 1 per kill.</p>
      <p className="mt-1 text-muted">
        Position points:{" "}
        {pointsTable
          .slice(0, lastWithPoints + 1)
          .map((points, index) => `${ordinal(index + 1)} ${points}`)
          .join(" · ")}
        {` · ${ordinal(lastWithPoints + 2)}+ 0`}
      </p>
    </section>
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
