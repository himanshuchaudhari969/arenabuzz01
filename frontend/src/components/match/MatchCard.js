import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import TeamLogo from "@/components/ui/TeamLogo";
import { formatDateTime, stageLabel } from "@/lib/format";
import WinnerBadge from "./WinnerBadge";

// A card in the match strip: white while LIVE or upcoming, grey once finished (owner's choice).
// LIVE and result cards open the match; upcoming cards open the schedule.
export default function MatchCard({ match, game }) {
  const isLive = match.status === "live";
  const isFinished = match.status === "finished";
  const href = match.status === "upcoming" ? `/${game.slug}/schedule` : `/${game.slug}/matches/${match._id}`;

  let status = { text: formatDateTime(match.startTime), className: "font-bold text-muted" };
  if (isLive) status = { text: <LiveBadge />, className: "font-bold" };
  if (isFinished) status = { text: "Result →", className: "font-semibold text-ink-soft" };

  return (
    <Link
      href={href}
      className={`block rounded-[10px] border px-3.5 py-3 text-ink hover:border-brand ${
        isFinished ? "border-match-line bg-match-card" : "border-field-line bg-white"
      }`}
    >
      <div className="mb-2 flex justify-between gap-2 text-xs text-muted">
        {/* Dark green tournament name, blue winner: only in this strip (owner's choice). */}
        <span className="truncate font-semibold text-brand-dark">
          {match.tournament.name} · {stageLabel(match)}
        </span>
        <span className={`shrink-0 ${status.className}`}>{status.text}</span>
      </div>
      <div className="mb-2 text-sm font-bold">
        Match {match.number} · {match.map}
      </div>

      {match.topTeams.length > 0 ? (
        match.topTeams.map((row) => (
          <div key={row.team._id} className="flex items-center justify-between gap-2 py-0.5 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              <TeamLogo team={row.team} size={22} />
              <span className="truncate">{row.team.name}</span>
            </span>
            <span className="shrink-0 font-bold">{row.totalPts} pts</span>
          </div>
        ))
      ) : (
        <p className="py-0.5 text-[13px] text-muted">Teams will show when the match starts.</p>
      )}

      <div className="mt-2 flex min-h-5 items-center gap-1.5 text-xs font-semibold text-brand">
        {isLive && `${match.teamsAlive} teams alive`}
        {isFinished && match.winner && (
          <>
            <span className="text-series-dark">{match.winner.team.name}</span>
            <WinnerBadge game={game} className="h-5 w-5" />
          </>
        )}
        {match.status === "upcoming" && "Upcoming"}
      </div>
    </Link>
  );
}
