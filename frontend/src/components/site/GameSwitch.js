"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAMES, sectionsOf } from "@/lib/games";

// Switching game keeps the menu section (e.g. Schedule). Pages of one match,
// team or player go to the other game's home, because their ids belong to one game.
// So does a section the other game does not have.
export function GameSwitch({ current }) {
  const pathname = usePathname();
  const rest = pathname.slice(`/${current}`.length);
  return <GameSwitchLinks current={current} section={rest} />;
}

export function GameSwitchLinks({ current, section }) {
  return GAMES.map((game) => {
    const isCurrent = game.slug === current;
    const path = sectionsOf(game.slug).find((s) => s.path && s.path === section)?.path ?? "";
    return (
      <Link
        key={game.slug}
        href={`/${game.slug}${path}`}
        aria-current={isCurrent ? "page" : undefined}
        className={`flex h-[46px] items-center rounded-t-lg px-5 text-[15px] font-extrabold ${
          isCurrent ? "bg-brand text-white" : "text-night-mint hover:text-white"
        }`}
      >
        {game.tab}
      </Link>
    );
  });
}
