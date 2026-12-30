import { notFound } from "next/navigation";
import { Suspense } from "react";
import RankingTable from "@/components/ranking/RankingTable";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { sectionsOf } from "@/lib/games";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "team rankings", "Overall ranking of {game} esports teams.");
}

export default function RankingsPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {params.then(({ game }) => (
          <Rankings game={gameOrNotFound(game)} />
        ))}
      </Suspense>
    </div>
  );
}

async function Rankings({ game }) {
  if (!sectionsOf(game.slug).some((section) => section.path === "/rankings")) notFound();
  const { rows, minMatches } = await apiGet(`/rankings?game=${game.code}`);

  return (
    <>
      <h1 className="mb-5 text-xl font-extrabold sm:text-2xl">{game.name} team rankings</h1>
      {rows.length === 0 ? (
        <p className="text-muted">Rankings coming soon.</p>
      ) : (
        <>
          <RankingTable rows={rows} game={game} />
          <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
            <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
            <p>Score = weighted points per match. Each match win adds 5 bonus points.</p>
            <p className="mt-1">Finals count ×1.6, Semi Finals and other stages ×1, Qualifiers ×0.4.</p>
            <p className="mt-1">A team needs {minMatches} matches to get a rank.</p>
          </section>
        </>
      )}
    </>
  );
}
