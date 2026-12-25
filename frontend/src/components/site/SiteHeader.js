import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { GameSwitch, GameSwitchLinks } from "./GameSwitch";
import { MainNav, MainNavLinks } from "./MainNav";
import SiteMenu from "./SiteMenu";

// Top bar (☰ menu, logo, search), then the game switch, then the menu of that game.
export default function SiteHeader({ game }) {
  return (
    <div>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2 sm:gap-x-4 sm:px-6">
          {/* ☰ and logo sit close together; the ☰ icon lines up with the content below */}
          <div className="-ml-2.5 flex items-center gap-1">
            <SiteMenu />
            <Link href={`/${game.slug}`} aria-label="ArenaBuzz home">
              {/* header-logo.png is logo.png with its empty margins cut off */}
              <Image
                src="/images/header-logo.png"
                alt="ArenaBuzz"
                width={418}
                height={168}
                priority
                className="h-11 w-auto sm:h-14"
              />
            </Link>
          </div>
          <form
            action={`/${game.slug}/players`}
            role="search"
            className="order-last flex h-11 min-w-0 flex-[1_1_260px] items-center gap-2 rounded-lg border border-field-line bg-page px-3 sm:order-none"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              className="stroke-muted"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input
              name="search"
              aria-label={`Search ${game.name} players`}
              placeholder={`Search ${game.name} players`}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </form>
        </div>
      </header>

      <div className="bg-brand-dark">
        <div className="mx-auto flex max-w-6xl gap-1 px-4 sm:px-6">
          <Suspense
            fallback={<GameSwitchLinks current={game.slug} section="" />}
          >
            <GameSwitch current={game.slug} />
          </Suspense>
        </div>
      </div>

      <nav aria-label={`${game.name} menu`} className="bg-brand">
        <div className="mx-auto flex max-w-6xl items-center gap-x-6 overflow-x-auto [scrollbar-width:none] px-4 text-sm font-semibold sm:px-6">
          <span className="shrink-0 text-xs font-bold tracking-wider text-night-mint-light">
            {game.name.toUpperCase()}
          </span>
          <Suspense fallback={<MainNavLinks game={game.slug} active={null} />}>
            <MainNav game={game.slug} />
          </Suspense>
        </div>
      </nav>
    </div>
  );
}
