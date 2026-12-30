import PillTabs from "@/components/ui/PillTabs";
import { rankingLists } from "@/lib/rankings";

// Switches between the rankings of one game. A game with only one ranking has no tabs.
// path: "/rankings" (teams) or "/rankings/players".
export default function RankingTabs({ game, list, path }) {
  const lists = rankingLists(game);
  if (lists.length < 2) return null;
  const tabs = lists.map((l) => ({ href: `/${game.slug}${path}${l.path}`, label: l.label, active: l.key === list }));
  return <PillTabs tabs={tabs} label="Ranking" />;
}
