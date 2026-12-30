"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionsOf } from "@/lib/games";
import NavMenu from "./NavMenu";

// Which menu item a page belongs to. Match pages count as Live Scores.
function activeSection(pathname, game) {
  const rest = pathname.slice(`/${game}`.length);
  const section = sectionsOf(game).find((s) => s.path && (rest === s.path || rest.startsWith(`${s.path}/`)));
  if (section) return section.label;
  if (rest === "" || rest.startsWith("/matches/")) return "Live Scores";
  return null;
}

export function MainNav({ game }) {
  return <MainNavLinks game={game} active={activeSection(usePathname(), game)} />;
}

export function MainNavLinks({ game, active }) {
  return sectionsOf(game).map((section) => {
    const isActive = section.label === active;
    if (section.items) return <NavMenu key={section.label} section={section} game={game} isActive={isActive} />;
    return (
      <Link
        key={section.label}
        href={`/${game}${section.path}`}
        aria-current={isActive ? "page" : undefined}
        className={`shrink-0 border-b-[3px] pt-3.5 pb-[11px] text-white ${
          isActive ? "border-white" : "border-transparent hover:border-white/50"
        }`}
      >
        {section.label}
      </Link>
    );
  });
}
