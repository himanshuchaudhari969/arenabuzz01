import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { rankingLists } from "@/lib/rankings";
import PlayerRankingTable from "./PlayerRankingTable";
import RankingTabs from "./RankingTabs";

// The player rankings, with the same lists as the team rankings.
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

async function PlayerRanking({ game, list }) {
  const current = rankingLists(game).find((l) => l.key === list);
  if (!current) notFound();
  const { rows } = await apiGet(`/rankings/players?game=${game.code}&list=${list}`);
  return (
    <>
      <h1 className="sr-only">{current.name} player rankings</h1>
      <RankingTabs game={game} list={list} path="/rankings/players" />
      {rows.length === 0 ? (
        <p className="text-muted">Player rankings coming soon.</p>
      ) : (
        <PlayerRankingTable rows={rows} game={game} />
      )}
    </>
  );
}
