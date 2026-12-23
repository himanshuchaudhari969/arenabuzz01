import Link from "next/link";
import LinkPending from "@/components/ui/LinkPending";

// The tabs that open inside the match page (?tab=...). "points" is the page without ?tab.
export const MATCH_TABS = ["points", "table", "squads"];

// "?tab=table" → "table"; anything else → "points".
export function matchTabFrom(value) {
  return MATCH_TABS.includes(value) ? value : "points";
}

/**
 * Tabs under a match header. Match points, Overall table and Squads stay on the match page,
 * so the header and the Live Scores menu stay; Schedule opens the schedule page.
 */
export default function MatchTabs({ game, match, active = "points", showSchedule }) {
  const base = `/${game.slug}/matches/${match._id}`;
  const tabs = [
    { key: "points", label: "Match points", href: base },
    { key: "table", label: "Overall table", href: `${base}?tab=table` },
    { key: "squads", label: "Squads", href: `${base}?tab=squads` },
  ];
  if (showSchedule)
    tabs.push({
      key: "schedule",
      label: "Schedule",
      href: `/${game.slug}/schedule`,
    });

  return (
    <nav aria-label="Match" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-6 px-4 text-sm font-semibold sm:px-6">
        {tabs.map((tab) =>
          tab.key === active ? (
            <span key={tab.key} aria-current="page" className="border-b-[3px] border-brand pt-3.5 pb-[11px] text-ink">
              {tab.label}
            </span>
          ) : (
            <Link key={tab.key} href={tab.href} scroll={false} className="relative py-3.5 text-muted hover:text-ink">
              {tab.label}
              <LinkPending />
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
