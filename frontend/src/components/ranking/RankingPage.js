import { notFound } from "next/navigation";
import { Suspense } from "react";
import PillTabs from "@/components/ui/PillTabs";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { hasRankings } from "@/lib/games";
import RankingTable from "./RankingTable";

const LISTS = [
  { key: "india", path: "/rankings", label: "BGMI Ranking", title: "BGMI team rankings" },
  { key: "global", path: "/rankings/global", label: "PUBG Global Ranking", title: "PUBG global team rankings" },
];

// The team rankings: "india" has Indian teams only, "global" has the whole world.
export default function RankingPage({ params, list }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {params.then(({ game }) => (
          <Rankings game={gameOrNotFound(game)} list={list} />
        ))}
      </Suspense>
    </div>
  );
}

async function Rankings({ game, list }) {
  if (!hasRankings(game)) notFound();
  const { rows, minMatches } = await apiGet(`/rankings?game=${game.code}&list=${list}`);
  const tabs = LISTS.map(({ key, path, label }) => ({ href: `/${game.slug}${path}`, label, active: key === list }));

  return (
    <>
      {/* Not shown (owner's choice: the tabs say it already); kept for Google and screen readers. */}
      <h1 className="sr-only">{LISTS.find((l) => l.key === list).title}</h1>
      <PillTabs tabs={tabs} label="Ranking" />
      {rows.length === 0 ? (
        <p className="text-muted">Rankings coming soon.</p>
      ) : (
        <>
          <RankingTable rows={rows} game={game} showFlags={list === "global"} />
          <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
            <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
            <p>Score = weighted points per match. Each match win adds 5 bonus points.</p>
            <p className="mt-1">Finals count ×1.6, Semi Finals and other stages ×1, Qualifiers ×0.4.</p>
            {list === "global" && <p className="mt-1">Only major international tournaments count here: PMGC, PMWC, PMGO and BMIC.</p>}
            <p className="mt-1">A team needs {minMatches} matches to get a rank.</p>
          </section>
        </>
      )}
    </>
  );
}
