import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { MAJOR_NAMES, rankingLists } from "@/lib/rankings";
import RankingBoard from "./RankingBoard";
import YearlyRankings from "./YearlyRankings";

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
  const ranking = await apiGet(`/rankings/players?game=${game.code}&list=${list}`);
  const { rows, year } = ranking; // year: only in the ranking by kills in the grand finals
  return (
    <>
      <h1 className="sr-only">{current.name} player rankings</h1>
      {year ? (
        <YearlyRankings kind="kills" years={[ranking, ...ranking.olderYears]} game={game} list={list} />
      ) : (
        <RankingBoard kind="players" rows={rows} game={game} list={list} />
      )}
      {rows.length === 0 && <p className="text-muted">Player rankings coming soon.</p>}
      {year && (
        <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
          <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
          <p>Total Kills = all kills of a player in the Grand Finals of {MAJOR_NAMES[list]} in one year.</p>
          <p className="mt-1">K/D = kills per match.</p>
        </section>
      )}
      {rows.length > 0 && !year && (
        <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
          <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
          <p>Score = weighted finishes per match, divided by 20. Being match MVP counts as 10 more finishes.</p>
          <p className="mt-1">Finals count ×1.6, Semi Finals and other stages ×1, Qualifiers ×0.4.</p>
        </section>
      )}
    </>
  );
}
