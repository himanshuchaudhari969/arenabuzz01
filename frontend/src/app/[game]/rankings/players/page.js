import { notFound } from "next/navigation";
import { Suspense } from "react";
import { gameOrNotFound } from "@/lib/data";
import { hasRankings } from "@/lib/games";
import { gameMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const metadata = await gameMetadata(params, "player rankings", "Ranking of {game} esports players.");
  // Nothing to find here yet, so Google does not list the page.
  return { ...metadata, robots: { index: false } };
}

// The player ranking. Its data is not on the site yet.
export default function PlayerRankingPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {params.then(({ game }) => (
          <PlayerRanking game={gameOrNotFound(game)} />
        ))}
      </Suspense>
    </div>
  );
}

function PlayerRanking({ game }) {
  if (!hasRankings(game)) notFound();
  return (
    <>
      <h1 className="sr-only">{game.name} player rankings</h1>
      <p className="text-muted">Player rankings coming soon.</p>
    </>
  );
}
