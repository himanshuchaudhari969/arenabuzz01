import Image from "next/image";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { formatDay } from "@/lib/format";
import { spotlightOf } from "@/lib/spotlight";

// Slim golden bar at the top of the home page: the upcoming tournament that starts soonest.
// It goes away once that tournament has matches, because the match strip then shows them.
export default async function NextTournamentBar({ game }) {
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}`);
  // The backend sends the newest first, so the last upcoming one starts soonest.
  const next = tournaments.findLast((t) => t.status === "upcoming");
  if (!next) return null;
  const { matches } = await apiGet(`/matches?game=${game.code}&tournamentId=${next._id}&limit=1`);
  if (matches.length > 0) return null;

  const picture = spotlightOf(next.name);
  const href = `/${game.slug}/tournaments/${next._id}`;

  if (picture) return <SpotlightBanner tournament={next} picture={picture} href={href} />;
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

// The big version, for a tournament with a picture in lib/spotlight.js: details on the left, players on the right,
// on a phone too.
function SpotlightBanner({ tournament: t, picture, href }) {
  return (
    <Link href={href} className="group @container block overflow-hidden border-b border-line bg-linear-to-r from-gold-pale from-35% via-gold-light via-75% to-gold">
      <span className="mx-auto flex max-w-6xl items-end justify-between gap-2 pt-3 pl-4 @3xl:gap-6 @3xl:pt-5 @3xl:pr-6 sm:pl-6">
        <span className="relative z-10 block max-w-32 shrink-0 self-center pb-3 @lg:max-w-[42%] @3xl:max-w-[38%] @3xl:pb-5">
          <span className="block text-xs font-semibold text-ink-soft @3xl:text-sm">Next tournament</span>
          <span className="gold-shine block text-xl font-extrabold decoration-champion group-hover:underline @lg:text-3xl @3xl:text-5xl @3xl:leading-[1.15]">
            {t.name}
          </span>
          <span className="mt-0.5 block text-[13px] text-ink-soft @3xl:mt-2 @3xl:text-base">
            <b className="block text-ink @3xl:inline">Starts {formatDay(t.startDate)}</b>
            {t.prizePool && (
              <>
                <span className="hidden @3xl:inline"> · </span>
                {t.prizePool}
              </>
            )}
          </span>
        </span>
        <span className="relative isolate block min-w-0 max-w-2xl grow">
          <span aria-hidden="true" className="light-rays absolute -inset-x-1/4 -top-1/2 bottom-0 -z-10 block" />
          <Image
            src={picture.src}
            alt={picture.alt}
            width={picture.width}
            height={picture.height}
            sizes="(min-width: 768px) 672px, 60vw"
            className="block h-auto w-full"
          />
        </span>
      </span>
    </Link>
  );
}
