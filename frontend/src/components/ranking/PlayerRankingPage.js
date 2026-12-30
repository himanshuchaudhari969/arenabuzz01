import { notFound } from "next/navigation";
import { Suspense } from "react";
import { gameOrNotFound } from "@/lib/data";
import { rankingLists } from "@/lib/rankings";
import RankingTabs from "./RankingTabs";

// The player rankings, with the same lists as the team rankings. Their data is not on the site yet.
export default function PlayerRankingPage({ params, list }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {params.then(({ game }) => (
          <PlayerRanking game={gameOrNotFound(game)} list={list} />
        ))}
      </Suspense>
    </div>
  );
}

function PlayerRanking({ game, list }) {
  const current = rankingLists(game).find((l) => l.key === list);
  if (!current) notFound();
  return (
    <>
      <h1 className="sr-only">{current.name} player rankings</h1>
      <RankingTabs game={game} list={list} path="/rankings/players" />
      <p className="text-muted">Player rankings coming soon.</p>
    </>
  );
}
