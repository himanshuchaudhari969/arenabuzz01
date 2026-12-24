import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import { SkeletonBox } from "@/components/ui/Skeleton";
import TeamLogo from "@/components/ui/TeamLogo";
import Trophy from "./Trophy";
import { formatDateRange, formatDay } from "@/lib/format";

// A tournament card, used on the Tournaments page and the Archive page.
// liveMatch (optional): the tournament's live match, shown in red.
export default function TournamentCard({ tournament: t, liveMatch, game }) {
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
      {t.status === "completed" && t.champion ? (
        <ChampionNote team={t.champion} />
      ) : (
        <span className="mt-3 flex min-h-7 items-center gap-2 border-t border-line-soft pt-3 text-[13px] font-semibold">
          <CardNote tournament={t} liveMatch={liveMatch} />
        </span>
      )}
    </Link>
  );
}

// Trophy, "Champion", then the winning team's logo and name.
function ChampionNote({ team }) {
  return (
    <span className="mt-3 flex items-center gap-3.5 rounded-[10px] bg-gold-pale px-3.5 py-3">
      <Trophy className="h-16 w-16" />
      <span className="min-w-0">
        <span className="block text-[15px] font-extrabold text-series">Champion</span>
        <span className="mt-1 flex items-center gap-2">
          <TeamLogo team={team} size={34} />
          <span className="text-[17px] leading-tight font-extrabold">{team.name}</span>
        </span>
      </span>
    </span>
  );
}

function CardNote({ tournament: t, liveMatch }) {
  if (liveMatch) {
    return (
      <span className="text-live">
        <LiveBadge /> · Match {liveMatch.number} · {liveMatch.map}
      </span>
    );
  }
  if (t.status === "upcoming") return <span className="text-muted">Starts {formatDay(t.startDate)}</span>;
  return <span className="text-brand">Overall table →</span>;
}

export function TournamentGridSkeleton() {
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
