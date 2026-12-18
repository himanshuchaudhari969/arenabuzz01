import Link from "next/link";

// Tabs under a match header. Match points is this page; the others open their own pages.
export default function MatchTabs({ game, match, showSchedule }) {
  const tabs = [
    { label: "Match points", href: null },
    { label: "Overall table", href: `/${game.slug}/tournaments/${match.tournament._id}` },
    { label: "Squads", href: `/${game.slug}/tournaments/${match.tournament._id}/squads` },
  ];
  if (showSchedule) tabs.push({ label: "Schedule", href: `/${game.slug}/schedule` });

  return (
    <nav aria-label="Match" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-6 px-4 text-sm font-semibold sm:px-6">
        {tabs.map((tab) =>
          tab.href ? (
            <Link key={tab.label} href={tab.href} className="py-3.5 text-muted hover:text-ink">
              {tab.label}
            </Link>
          ) : (
            <span key={tab.label} aria-current="page" className="border-b-[3px] border-brand pt-3.5 pb-[11px] text-ink">
              {tab.label}
            </span>
          ),
        )}
      </div>
    </nav>
  );
}
