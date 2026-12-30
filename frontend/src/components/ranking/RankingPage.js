import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { rankingLists } from "@/lib/rankings";
import RankingTable from "./RankingTable";
import RankingTabs from "./RankingTabs";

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
  const current = rankingLists(game).find((l) => l.key === list);
  if (!current) notFound();
  const { rows, minMatches } = await apiGet(`/rankings?game=${game.code}&list=${list}`);

  return (
    <>
      {/* Not shown (owner's choice: the tabs say it already); kept for Google and screen readers. */}
      <h1 className="sr-only">{current.name} team rankings</h1>
      <RankingTabs game={game} list={list} path="/rankings" />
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
