import Image from "next/image";
import Link from "next/link";
import TeamLogo from "@/components/ui/TeamLogo";
import { formatDateRange } from "@/lib/format";
import Trophy from "./Trophy";

// Home page, while no match is live: the champion of the latest completed tournament.
// The photo is optional (admin panel → tournament Details). Wide: on the right, never cropped, so every
// player stays in view; narrow: on top.
export default function ChampionBanner({ tournament: t, game }) {
  return (
    <Link
      href={`/${game.slug}/tournaments/${t._id}`}
      className="@container block overflow-hidden rounded-card border border-line bg-gold-pale text-ink hover:border-brand"
    >
      <span className="relative isolate flex flex-col @xl:min-h-60 @xl:justify-center">
        {t.championPhoto && (
          <span className="relative -z-10 block aspect-[16/7] @xl:absolute @xl:top-1/2 @xl:right-0 @xl:w-[56%] @xl:-translate-y-1/2">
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
