import Image from "next/image";
import Link from "next/link";
import TeamLogo from "@/components/ui/TeamLogo";
import { formatDateRange } from "@/lib/format";
import Trophy from "./Trophy";

// Home page, while no match is live: the champion of the latest completed tournament.
// The photo is optional (admin panel → tournament Details). Wide: on the right, never cropped, so every
// player stays in view; narrow: on top.
// A tall poster fills the card instead: see PosterBanner.
export default function ChampionBanner({ tournament: t, game }) {
  if (t.championPhoto && t.championPhotoType === "poster") return <PosterBanner tournament={t} game={game} />;
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className="@container block overflow-hidden rounded-card border border-line bg-gold-pale text-ink hover:border-brand"
    >
      <span className="relative isolate flex flex-col @xl:min-h-60 @xl:justify-center">
        {t.championPhoto && (
          <span className="relative -z-10 block aspect-[16/7] @xl:absolute @xl:top-1/2 @xl:right-0 @xl:w-[54%] @xl:-translate-y-1/2">
            <Image src={t.championPhoto} alt="" fill unoptimized className="fade-edges object-cover object-top" />
          </span>
        )}
        <span className={`block px-5 py-5 sm:px-6 ${t.championPhoto ? "@xl:w-[46%]" : ""}`}>
          <span className="block text-xs font-semibold text-muted">
            {t.name} · {formatDateRange(t.startDate, t.endDate)}
          </span>
          <span className="mt-3 flex items-center gap-4">
            <Trophy className="h-20 w-20" />
            <span className="min-w-0">
              <span className="block text-lg font-extrabold text-series">Champion</span>
              <span className="mt-1 flex items-center gap-2.5">
                <TeamLogo team={t.champion} size={40} />
                <span className="text-[22px] leading-tight font-extrabold">{t.champion.name}</span>
              </span>
            </span>
          </span>
          <span className="mt-4 block text-sm font-semibold text-brand">Final points table →</span>
        </span>
      </span>
    </Link>
  );
}

// Narrow: the poster covers the whole card up to its corners, with the champion written over its lower part.
// Wide: it fills the right half, the champion is on the left. Always from the top, so no head is cut.
function PosterBanner({ tournament: t, game }) {
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className="@container block overflow-hidden rounded-card bg-ink text-white hover:ring-2 hover:ring-brand"
    >
      <span className="relative isolate flex aspect-[14/15] flex-col justify-end @md:aspect-square @xl:aspect-auto @xl:min-h-[350px] @xl:justify-center">
        <span className="absolute inset-0 -z-10 block @xl:left-auto @xl:w-[52%]">
          <Image src={t.championPhoto} alt="" fill unoptimized className="object-cover object-top" />
          {/* Dark behind the words, so they can always be read. */}
          <span className="absolute inset-0 block bg-linear-to-t from-ink from-12% via-ink/75 via-28% to-transparent to-44% @md:from-10% @md:via-20% @md:to-33% @xl:bg-linear-to-r @xl:from-0% @xl:via-ink/25 @xl:via-14% @xl:to-30%" />
        </span>
        <span className="flex items-center gap-3.5 px-4 pb-4 @md:gap-4 @md:px-6 @md:pb-5 @xl:w-[48%] @xl:py-6">
          <Trophy onDark className="h-16 w-16 @xl:h-20 @xl:w-20" />
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-night-muted">
              {t.name} · {formatDateRange(t.startDate, t.endDate)}
            </span>
            <span className="mt-0.5 block text-[15px] font-extrabold text-gold @xl:text-lg">Champion</span>
            <span className="flex items-center gap-2.5">
              <TeamLogo team={t.champion} size={36} onDark className="bg-night-chip" />
              <span className="text-[22px] leading-tight font-extrabold @xl:text-[26px]">{t.champion.name}</span>
            </span>
            <span className="mt-1.5 block text-[13px] font-semibold text-night-link">Final points table →</span>
          </span>
        </span>
      </span>
    </Link>
  );
}
