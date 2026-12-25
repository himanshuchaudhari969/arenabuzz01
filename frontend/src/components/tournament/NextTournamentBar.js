import Link from "next/link";
import { apiGet } from "@/lib/api";
import { formatDay } from "@/lib/format";

// Slim golden bar at the top of the home page: the upcoming tournament that starts soonest.
// It goes away once that tournament has matches, because the match strip then shows them.
export default async function NextTournamentBar({ game }) {
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}`);
  // The backend sends the newest first, so the last upcoming one starts soonest.
  const next = tournaments.findLast((t) => t.status === "upcoming");
  if (!next) return null;
  const { matches } = await apiGet(`/matches?game=${game.code}&tournamentId=${next._id}&limit=1`);
  if (matches.length > 0) return null;

  return (
    <Link href={`/${game.slug}/tournaments/${next._id}`} className="group block border-b border-line bg-gold-pale">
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
