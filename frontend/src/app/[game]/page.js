import Link from "next/link";
import { Suspense } from "react";
import AliveBars from "@/components/match/AliveBars";
import AliveLegend from "@/components/match/AliveLegend";
import LiveBadge from "@/components/ui/LiveBadge";
import ShortLabel from "@/components/ui/ShortLabel";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import TeamName from "@/components/ui/TeamName";
import MatchCard from "@/components/match/MatchCard";
import LiveUpdates from "@/components/match/LiveUpdates";
import StandingsMini from "@/components/standings/StandingsMini";
import TopFraggers from "@/components/standings/TopFraggers";
import ChampionBanner from "@/components/tournament/ChampionBanner";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { gameMetadata } from "@/lib/seo";
import { formatDay, stageLabel } from "@/lib/format";

export function generateMetadata({ params }) {
  return gameMetadata(params, "live scores", "Live {game} esports scores, match points, overall standings and top fraggers.");
}

// Home (Live Scores) of one game.
export default async function GameHomePage({ params }) {
  const game = gameOrNotFound((await params).game);

  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent game={game} />
    </Suspense>
  );
}

async function HomeContent({ game }) {
  const list = (status, limit) =>
    apiGet(`/matches?game=${game.code}&status=${status}&limit=${limit}`).then((d) => d.matches);
  const [live, upcoming, finished] = await Promise.all([
    list("live", 4),
    list("upcoming", 2),
    list("finished", 3),
  ]);

  const strip = [...live, ...upcoming.slice(0, 1), ...finished].slice(0, 4);
  const featured = live[0] ?? null;
  const tournamentId = (featured ?? finished[0])?.tournament._id;

  return (
    <>
      {/* Any match of this game changing (or starting) updates the strip and the featured match. */}
      <LiveUpdates game={game.code} fallbackSeconds={featured ? 20 : 0} />
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-3.5 pb-4.5 sm:px-6">
          <h2 className="mb-3 text-[13px] font-bold text-ink-soft">{game.name} matches</h2>
          {strip.length === 0 ? (
            <p className="text-sm text-muted">No matches yet.</p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
              {strip.map((match) => (
                <MatchCard key={match._id} match={match} game={game} />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-wrap gap-5 px-4 pt-5 pb-10 sm:px-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {featured ? (
            <FeaturedLive matchId={featured._id} game={game} />
          ) : (
            <NoLiveMatch game={game} />
          )}
        </div>
        <aside className="flex flex-[1_1_300px] flex-col gap-5">
          {tournamentId && <Sidebar tournamentId={tournamentId} game={game} />}
        </aside>
      </div>
    </>
  );
}

// Between tournaments: the latest champion. During a tournament (a break between matches) only the note.
// The note also names the next upcoming tournament, if there is one.
async function NoLiveMatch({ game }) {
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}`);
  const isOngoing = tournaments.some((t) => t.status === "ongoing");
  const latest = isOngoing ? null : tournaments.find((t) => t.status === "completed" && t.champion);
  // The backend sends the newest first, so the last upcoming one starts soonest.
  const next = tournaments.findLast((t) => t.status === "upcoming");
  return (
    <>
      {latest && <ChampionBanner tournament={latest} game={game} />}
      <section className="rounded-card border border-line bg-white px-6 py-5">
        <h1 className="text-xl font-bold">No live {game.name} match right now</h1>
        <p className="mt-1 text-muted">
          See the{" "}
          <Link href={`/${game.slug}/schedule`} className="font-semibold text-brand">
            schedule
          </Link>{" "}
          for the next match.
        </p>
        {next && <NextTournament tournament={next} game={game} />}
      </section>
    </>
  );
}

function NextTournament({ tournament: t, game }) {
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className="group mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4"
    >
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-muted">Next tournament</span>
        <span className="mt-0.5 block text-lg font-bold group-hover:text-brand">{t.name}</span>
        <span className="mt-0.5 block text-[13px] text-muted">
          Starts {formatDay(t.startDate)}
          {t.prizePool && ` · ${t.prizePool}`}
        </span>
      </span>
      <span aria-hidden="true" className="text-lg font-semibold text-brand">
        →
      </span>
    </Link>
  );
}

// Top 5 teams of the live match (this match only).
async function FeaturedLive({ matchId, game }) {
  const match = await apiGet(`/matches/${matchId}`);
  return (
    <section className="overflow-hidden rounded-card border border-line bg-white">
      <div className="bg-ink px-6 py-5 text-white">
        <p className="text-xs font-bold tracking-wider">
          <LiveBadge onDark className="align-middle" /> · {game.name.toUpperCase()} · {match.tournament.name.toUpperCase()} · {stageLabel(match).toUpperCase()}
        </p>
        <h1 className="mt-2 mb-1 text-[26px] font-extrabold">
          Match {match.number} · {match.map}
        </h1>
        <p className="text-sm text-night-muted">
          Zone phase {match.zonePhase} · {match.teamsAlive} teams alive · {match.playersAlive} players alive
        </p>
      </div>
      <div className="overflow-x-auto px-4 pt-2 pb-4 sm:px-6">
        <p className="pt-2 pb-1 text-xs text-muted">This match only · top 5</p>
        <table className="w-full border-collapse text-sm sm:min-w-[520px]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="w-6 py-2.5 font-semibold sm:w-8">#</th>
              <th className="font-semibold">Team</th>
              <th className="font-semibold">Alive</th>
              <th className="text-right font-semibold">
                <ShortLabel short="Fin" full="Finish" />
              </th>
              <th className="text-right font-semibold">
                <ShortLabel short="Pos" full="Position" />
              </th>
              <th className="text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {match.table.slice(0, 5).map((row) => (
              <tr
                key={row.team._id}
                className={`border-t border-line-soft ${row.aliveCount === 0 ? "text-muted-light" : ""}`}
              >
                <td className="py-2.5">{row.rank}</td>
                <td className="font-semibold">
                  <span className="flex items-center gap-1.5 sm:gap-2.5">
                    <TeamFlag team={row.team} />
                    <TeamLogo team={row.team} size={28} className="bg-ink" />
                    <TeamName team={row.team} />
                  </span>
                </td>
                <td>
                  <AliveBars players={row.players} />
                </td>
                <td className="text-right">{row.finishPts}</td>
                <td className="text-right">{row.positionPts}</td>
                <td className="text-right font-extrabold">{row.totalPts}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <AliveLegend recallEnabled={match.recallEnabled} />
        <Link
          href={`/${game.slug}/matches/${match._id}`}
          className="mt-3 inline-block text-sm font-semibold text-brand hover:text-brand-dark"
        >
          Full live points table →
        </Link>
      </div>
    </section>
  );
}

async function Sidebar({ tournamentId, game }) {
  const [standings, fraggers] = await Promise.all([
    apiGet(`/tournaments/${tournamentId}/standings`),
    apiGet(`/tournaments/${tournamentId}/top-fraggers?limit=4`).then((d) => d.players),
  ]);
  return (
    <>
      <StandingsMini standings={standings} game={game} />
      <TopFraggers players={fraggers} game={game} />
    </>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3 px-4 py-4 sm:px-6">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBox key={i} className="h-36" />
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap gap-5 px-4 py-5 sm:px-6">
        <SkeletonBox className="h-96 flex-[999_1_560px]" />
        <SkeletonBox className="h-96 flex-[1_1_300px]" />
      </div>
    </div>
  );
}
