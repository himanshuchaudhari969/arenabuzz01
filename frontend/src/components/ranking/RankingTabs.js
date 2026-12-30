import Link from "next/link";
import LinkPending from "@/components/ui/LinkPending";
import { rankingLists } from "@/lib/rankings";

// Underlined tabs (owner's choice) that switch between the rankings of one game.
// A game with only one ranking has no tabs. path: "/rankings" (teams) or "/rankings/players".
export default function RankingTabs({ game, list, path }) {
  const lists = rankingLists(game);
  if (lists.length < 2) return null;
  return (
    <nav aria-label="Ranking" className="flex gap-6 border-b border-line text-sm font-bold whitespace-nowrap">
      {lists.map((l) =>
        l.key === list ? (
          <span key={l.key} aria-current="page" className="-mb-px border-b-[3px] border-brand pt-2.5 pb-2 text-brand">
            {l.label}
          </span>
        ) : (
          <Link key={l.key} href={`/${game.slug}${path}${l.path}`} className="relative pt-2.5 pb-[11px] text-muted hover:text-ink">
            {l.label}
            <LinkPending />
          </Link>
        ),
      )}
    </nav>
  );
}
