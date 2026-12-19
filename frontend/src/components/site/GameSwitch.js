"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAMES, SECTIONS } from "@/lib/games";

// Switching game keeps the menu section (e.g. Schedule). Pages of one match,
// team or player go to the other game's home, because their ids belong to one game.
export function GameSwitch({ current }) {
  const pathname = usePathname();
  const rest = pathname.slice(`/${current}`.length);
  const section = SECTIONS.find((s) => s.path && s.path === rest)?.path ?? "";
  return <GameSwitchLinks current={current} section={section} />;
}

export function GameSwitchLinks({ current, section }) {
  return GAMES.map((game) => {
    const isCurrent = game.slug === current;
    return (
      <Link
        key={game.slug}
        href={`/${game.slug}${section}`}
        aria-current={isCurrent ? "page" : undefined}
        className={`flex h-[46px] items-center rounded-t-lg px-5 text-[15px] font-extrabold ${
          isCurrent ? "bg-brand text-white" : "text-night-mint hover:text-white"
        }`}
      >
        {game.name}
      </Link>
    );
  });
}
