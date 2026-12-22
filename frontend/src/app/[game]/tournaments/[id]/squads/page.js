import { notFound } from "next/navigation";
import { Suspense } from "react";
import SquadsGrid from "@/components/tournament/SquadsGrid";
import TournamentHeader from "@/components/tournament/TournamentHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/tournaments/${id}`, (t) => ({
    title: `${t.name} squads`,
    description: `Teams and players of ${t.name} (${t.game.name}).`,
  }));
}

// Squads of one tournament: every team with its players. A team opens its profile.
export default function SquadsPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ game, id }) => (
        <Squads game={gameOrNotFound(game)} id={id} />
      ))}
    </Suspense>
  );
}

async function Squads({ game, id }) {
  const tournament = await getOrNotFound(`/tournaments/${id}`);
  if (tournament.game.code !== game.code) notFound();

  const [{ teams }, standings] = await Promise.all([
    apiGet(`/teams?tournamentId=${id}`),
    tournament.stages.length > 0 ? apiGet(`/tournaments/${id}/standings`) : null,
  ]);

  return (
    <>
      <TournamentHeader tournament={tournament} game={game} active="squads" />
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6">
        <SquadsGrid teams={teams} standings={standings} game={game} />
      </div>
    </>
  );
}
