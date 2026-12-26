import Link from "next/link";
import { apiGet } from "@/lib/api";
import { formatDay } from "@/lib/format";
import { spotlightOf } from "@/lib/spotlight";
import PlayerLineup from "./PlayerLineup";

// Slim golden bar at the top of the home page: the upcoming tournament that starts soonest.
// It goes away once that tournament has matches, because the match strip then shows them.
export default async function NextTournamentBar({ game }) {
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}`);
  // The backend sends the newest first, so the last upcoming one starts soonest.
  const next = tournaments.findLast((t) => t.status === "upcoming");
  if (!next) return null;
  const { matches } = await apiGet(`/matches?game=${game.code}&tournamentId=${next._id}&limit=1`);
  if (matches.length > 0) return null;

  const players = spotlightOf(next.name);
  const href = `/${game.slug}/tournaments/${next._id}`;

  if (players.length > 0) return <SpotlightBanner tournament={next} players={players} href={href} />;
  return (
    <Link href={href} className="group block border-b border-line bg-gold-pale">
      <span className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <span className="min-w-0">
          <span className="block text-xs font-semibold text-ink-soft">Next tournament</span>
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="gold-shine text-xl font-extrabold decoration-champion group-hover:underline">{next.name}</span>
            <span className="text-[13px] text-ink-soft">
              <b className="text-ink">Starts {formatDay(next.startDate)}</b>
              {next.prizePool && ` · ${next.prizePool}`}
            </span>
          </span>
        </span>
        <span aria-hidden="true" className="text-lg font-semibold text-champion">
          →
        </span>
      </span>
    </Link>
  );
}

// The big version, for a tournament with star players in lib/spotlight.js: details on the left, players on the right.
function SpotlightBanner({ tournament: t, players, href }) {
  return (
    <Link href={href} className="group @container block border-b border-line bg-gold-pale">
      <span className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pt-4 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:pt-5 sm:px-6">
        <span className="block @3xl:pb-5">
          <span className="block text-sm font-semibold text-ink-soft">Next tournament</span>
          <span className="gold-shine block text-3xl font-extrabold decoration-champion group-hover:underline @3xl:text-5xl">{t.name}</span>
          <span className="mt-1 block text-[15px] text-ink-soft @3xl:mt-2 @3xl:text-base">
            <b className="text-ink">Starts {formatDay(t.startDate)}</b>
            {t.prizePool && ` · ${t.prizePool}`}
          </span>
          <span className="mt-2 block text-sm font-semibold text-brand @3xl:mt-4">See the tournament →</span>
        </span>
        <span className="block @3xl:w-[62%]">
          <span className="mb-1.5 block text-center text-xs font-bold tracking-wider text-ink-soft uppercase @3xl:text-right">Players to watch</span>
          <PlayerLineup players={players} />
        </span>
      </span>
    </Link>
  );
}
