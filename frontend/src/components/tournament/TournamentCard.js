import Image from "next/image";
import Link from "next/link";
import LiveBadge from "@/components/ui/LiveBadge";
import { SkeletonBox } from "@/components/ui/Skeleton";
import TeamLogo from "@/components/ui/TeamLogo";
import Trophy from "./Trophy";
import { formatDateRange, formatDay, teamCountLabel } from "@/lib/format";

// A tournament card, used on the Tournaments page and the Archive page.
// liveMatch (optional): the tournament's live match, shown in red.
// A completed tournament can also have a photo of its champion (set in the admin panel).
export default function TournamentCard({ tournament: t, liveMatch, game }) {
  const hasChampion = t.status === "completed" && t.champion;
  // Posters differ in height: such a card ends with its content, not level with its neighbour.
  const hasPoster = hasChampion && t.championPhoto && t.championPhotoType === "poster";
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className={`@container relative isolate flex flex-col overflow-hidden rounded-card border border-line bg-white px-5 py-4 text-ink hover:border-brand ${hasPoster ? "self-start" : ""}`}
    >
      {hasChampion && t.championPhoto && <ChampionPhoto src={t.championPhoto} type={t.championPhotoType} />}
      <span className="text-[13px] font-bold">{formatDateRange(t.startDate, t.endDate)}</span>
      {/* The next tournaments stand out: their names shine in gold. */}
      <span className={`mt-1 self-start ${t.status === "upcoming" ? "gold-shine text-xl font-extrabold" : "text-lg font-bold"}`}>
        {t.name}
      </span>
      <span className="mt-1 text-[13px] text-muted">
        {teamCountLabel(t.teamCount)} · {t.stages.length} {t.stages.length === 1 ? "stage" : "stages"}
        {t.prizePool && ` · ${t.prizePool}`}
      </span>
      {hasChampion ? (
        <ChampionNote team={t.champion} />
      ) : (
        <span className="mt-3 flex min-h-7 items-center gap-2 border-t border-line-soft pt-3 text-[13px] font-semibold">
          <CardNote tournament={t} liveMatch={liveMatch} />
        </span>
      )}
    </Link>
  );
}

// Wide card: in the empty top right corner. Narrow card: across the top, above the dates.
// A poster always goes across the top, up to the card's corners.
// A wide poster is shown whole; a tall one is cut at the bottom to a 4:3 shape.
// Decorative: the champion is named in the box below.
function ChampionPhoto({ src, type }) {
  if (type === "poster") {
    return (
      <span className="-mx-5 -mt-4 mb-3.5 block">
        <Image
          src={src}
          alt=""
          width={1200}
          height={675}
          unoptimized
          className="h-auto max-h-[calc((100cqw+2.5rem)*0.75)] w-full object-cover object-top"
        />
      </span>
    );
  }
  return (
    <span className="relative -z-10 -mx-5 -mt-4 mb-1 block aspect-[16/7] @sm:absolute @sm:top-0 @sm:right-0 @sm:m-0 @sm:h-[108px] @sm:w-[53%]">
      <Image src={src} alt="" fill unoptimized className="fade-edges object-cover object-top" />
    </span>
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
  if (t.status === "upcoming") return <span className="font-bold">Starts {formatDay(t.startDate)}</span>;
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
