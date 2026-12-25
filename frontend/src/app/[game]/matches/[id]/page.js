import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import KillFeed from "@/components/match/KillFeed";
import LiveClock from "@/components/match/LiveClock";
import LiveUpdates from "@/components/match/LiveUpdates";
import MatchPointsTable from "@/components/match/MatchPointsTable";
import MatchTabs, { matchTabFrom } from "@/components/match/MatchTabs";
import WinnerBadge from "@/components/match/WinnerBadge";
import DayTabs from "@/components/tournament/DayTabs";
import OverallTableCard from "@/components/tournament/OverallTableCard";
import SquadsGrid from "@/components/tournament/SquadsGrid";
import Avatar from "@/components/ui/Avatar";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { formatDateTime, ordinal, stageLabel } from "@/lib/format";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/matches/${id}`, (m) => ({
    title: `${m.status === "live" ? "LIVE: " : ""}${m.tournament.name} Match ${m.number} · ${m.map}`,
    description: `Match ${m.number} (${m.map}) points table of ${m.tournament.name}, ${stageLabel(m)}: finishes, position points and totals.`,
  }));
}

// One match: the live page while it is live, the result page once it is finished.
// ?tab=table and ?tab=squads open the overall table and squads inside this page.
// ?tab=table&day=<dayId> shows the table of one day of the stage.
export default function MatchPage({ params, searchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ game, id }, query]) => (
        <MatchContent game={gameOrNotFound(game)} id={id} tab={matchTabFrom(query.tab)} dayId={query.day} />
      ))}
    </Suspense>
  );
}

async function MatchContent({ game, id, tab, dayId }) {
  const match = await getOrNotFound(`/matches/${id}`);
  if (match.game.code !== game.code) notFound();

  // Every status listens: an upcoming match can start, a live one changes all the time,
  // and a finished one gets damage and MVP after the match. Only live pages poll when offline.
  const isLive = match.status === "live";
  let page = <UpcomingMatch match={match} game={game} tab={tab} dayId={dayId} />;
  if (isLive) {
    const { events } = tab === "points" ? await apiGet(`/matches/${id}/kill-feed?limit=10`) : { events: [] };
    page = <LiveMatch match={match} feed={events} game={game} tab={tab} dayId={dayId} />;
  }
  if (match.status === "finished") page = <MatchResult match={match} game={game} tab={tab} dayId={dayId} />;

  return (
    <>
      {/* The overall table also changes when another match of the game is played. */}
      {tab === "table" ? (
        <LiveUpdates game={game.code} fallbackSeconds={isLive ? 20 : 0} />
      ) : (
        <LiveUpdates matchId={match._id} fallbackSeconds={isLive ? 20 : 0} />
      )}
      {page}
    </>
  );
}

const titleLine = (game, match) => `${game.name} · ${match.tournament.name} · ${stageLabel(match)}`;

function LiveMatch({ match, feed, game, tab, dayId }) {
  const stats = [
    { label: "Zone phase", value: match.zonePhase },
    { label: "Teams alive", value: `${match.teamsAlive} / ${match.totalTeams}` },
    { label: "Players alive", value: match.playersAlive },
    { label: "Match time", value: <LiveClock startTime={match.startTime} /> },
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <p className="text-xs font-bold tracking-wider">
            <LiveBadge onDark className="align-middle" /> · {titleLine(game, match)}
          </p>
          <h1 className="mt-2 mb-4 text-3xl font-extrabold">
            Match {match.number} · {match.map}
          </h1>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-[10px] bg-night-card px-4 py-3">
                <dt className="text-xs text-night-muted">{stat.label}</dt>
                <dd className="mt-0.5 text-[22px] font-extrabold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <MatchTabs game={game} match={match} active={tab} showSchedule />
      {tab !== "points" ? (
        <TournamentTab match={match} game={game} tab={tab} dayId={dayId} />
      ) : (
        <div className="mx-auto flex max-w-6xl flex-wrap gap-5 px-2 pt-5 pb-10 sm:px-6">
          <section className="min-w-0 flex-[999_1_600px] rounded-card border border-line bg-white px-2.5 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">Match {match.number} points table</h2>
              <span className="text-xs text-muted">This match only · updates every 15 seconds</span>
            </div>
            <p className="mt-1 text-[13px] text-muted">Tap a team to see its players.</p>
            <div className="mt-2">
              <MatchPointsTable rows={match.table} game={game} isLive recallEnabled={match.recallEnabled} />
            </div>
            <p className="mt-2.5 text-xs text-muted">
              Finish = 1 point per kill. Position = placement points (given when a team is eliminated or wins). Sorted
              by total, eliminated teams included. Grey bar = player eliminated.
            </p>
          </section>

          <aside className="flex flex-[1_1_300px] flex-col gap-5">
            <KillFeed events={feed} />
            <section className="rounded-card border border-line bg-white px-5 py-4">
              <h2 className="mb-2 text-lg font-bold">Match MVP so far</h2>
              {match.mvp ? (
                <Link
                  href={`/${game.slug}/players/${match.mvp.player._id}`}
                  className="flex items-center gap-3 text-ink hover:text-brand"
                >
                  <Avatar name={match.mvp.player.ign} photo={match.mvp.player.photo} size={48} />
                  <span>
                    <span className="block text-base font-bold">{match.mvp.player.ign}</span>
                    <span className="block text-[13px] text-muted">
                      {match.mvp.team?.name} · {match.mvp.kills} {match.mvp.kills === 1 ? "kill" : "kills"}
                    </span>
                  </span>
                </Link>
              ) : (
                <p className="text-sm text-muted">No kills yet.</p>
              )}
            </section>
          </aside>
        </div>
      )}
    </>
  );
}

function MatchResult({ match, game, tab, dayId }) {
  const winner = match.table.find((row) => row.placement === 1);
  const mvp = match.mvp;
  const positionRule = match.pointsTable.map((points, index) => `${ordinal(index + 1)} ${points}`).join(" · ");

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-stretch gap-6 px-4 py-6 sm:px-6">
          <div className="flex-[1_1_420px]">
            <span className="inline-block rounded-full bg-night-card px-2.5 py-1 text-xs font-extrabold tracking-wider text-night-mint">
              RESULT
            </span>
            <p className="mt-2.5 text-[13px] font-semibold text-night-muted">{titleLine(game, match)}</p>
            <h1 className="mt-1 mb-4 text-3xl font-extrabold">
              Match {match.number} · {match.map}
            </h1>
            {winner && (
              <div className="flex items-center gap-4 rounded-card bg-brand px-5 py-4">
                <WinnerBadge game={game} onDark className="h-14 w-14" />
                <div>
                  <p className="text-xs font-bold tracking-wider text-night-mint-light uppercase">{game.winner.by}</p>
                  <p className="text-2xl font-extrabold">
                    <Link href={`/${game.slug}/teams/${winner.team._id}`} className="text-white hover:underline">
                      {winner.team.name}
                    </Link>
                  </p>
                  <p className="text-sm text-night-mint-light">
                    {winner.totalPts} pts · {winner.finishPts} finishes · {winner.positionPts} position pts
                  </p>
                </div>
              </div>
            )}
          </div>

          {mvp && (
            <Link
              href={`/${game.slug}/players/${mvp.player._id}`}
              className="flex flex-[1_1_380px] items-center gap-5 rounded-card bg-night-card px-5 py-4 text-white hover:bg-night-hover"
            >
              <Avatar name={mvp.player.ign} photo={mvp.player.photo} size={128} dark rounded="rounded-xl" />
              <div>
                <p className="text-xs font-extrabold tracking-wider text-gold">MATCH MVP</p>
                <p className="my-0.5 text-[26px] font-extrabold">{mvp.player.ign}</p>
                <p className="mb-2.5 text-sm text-night-muted">
                  {mvp.team?.name} · {mvp.player.role}
                </p>
                <dl className="flex flex-wrap gap-5">
                  {[
                    ["Kills", mvp.kills],
                    ["Damage", mvp.damage],
                    ["Knocks", mvp.knocks],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse">
                      <dt className="text-xs text-night-muted">{label}</dt>
                      <dd className="text-xl font-extrabold">{value ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Link>
          )}
        </div>
      </section>
      <MatchTabs game={game} match={match} active={tab} />
      {tab !== "points" ? (
        <TournamentTab match={match} game={game} tab={tab} dayId={dayId} />
      ) : (
        <div className="mx-auto max-w-6xl px-2 pt-5 pb-10 sm:px-6">
          <section className="rounded-card border border-line bg-white px-2.5 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">Match {match.number} points table</h2>
              <span className="text-xs text-muted">Final · this match only</span>
            </div>
            <div className="mt-2">
              <MatchPointsTable rows={match.table} game={game} isLive={false} />
            </div>
            <p className="mt-2.5 text-xs text-muted">Finish = 1 point per kill. Position: {positionRule}.</p>
          </section>
        </div>
      )}
    </>
  );
}

function UpcomingMatch({ match, game, tab, dayId }) {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <p className="text-xs font-bold tracking-wider text-night-muted">UPCOMING · {titleLine(game, match)}</p>
          <h1 className="mt-2 text-3xl font-extrabold">
            Match {match.number} · {match.map}
          </h1>
          <p className="mt-2 text-night-muted">Starts {formatDateTime(match.startTime)}</p>
        </div>
      </section>
      <MatchTabs game={game} match={match} active={tab} showSchedule />
      {tab !== "points" ? (
        <TournamentTab match={match} game={game} tab={tab} dayId={dayId} />
      ) : (
        <p className="mx-auto max-w-6xl px-4 py-8 text-muted sm:px-6">
          The points table will show here when the match goes live.
        </p>
      )}
    </>
  );
}

// Overall table or squads of the match's tournament, shown under the match header.
async function TournamentTab({ match, game, tab, dayId }) {
  const tournamentId = match.tournament._id;
  let body;
  if (tab === "squads") {
    const [{ teams }, standings] = await Promise.all([
      apiGet(`/teams?tournamentId=${tournamentId}`),
      match.stage ? apiGet(`/tournaments/${tournamentId}/standings?stageId=${match.stage._id}`) : null,
    ]);
    body = <SquadsGrid teams={teams} standings={standings} game={game} />;
  } else if (!match.stage) {
    body = (
      <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">This match has no stage yet.</p>
    );
  } else {
    const filter = new URLSearchParams({ stageId: match.stage._id });
    if (typeof dayId === "string") filter.set("dayId", dayId);
    const [standings, { champion }] = await Promise.all([
      getOrNotFound(`/tournaments/${tournamentId}/standings?${filter}`),
      apiGet(`/tournaments/${tournamentId}`),
    ]);
    const base = `/${game.slug}/matches/${match._id}?tab=table`;
    body = (
      <>
        <DayTabs standings={standings} hrefFor={(day) => (day ? `${base}&day=${day}` : base)} />
        <OverallTableCard
          standings={standings}
          game={game}
          champion={champion}
          // Another live match links to its page; this one's live points are the first tab.
          liveHref={(live) => (live._id === match._id ? null : `/${game.slug}/matches/${live._id}`)}
        />
      </>
    );
  }
  // On phones the table gets thinner side spaces than the squads.
  return <div className={`mx-auto max-w-6xl pt-5 pb-10 sm:px-6 ${tab === "table" ? "px-2" : "px-4"}`}>{body}</div>;
}
