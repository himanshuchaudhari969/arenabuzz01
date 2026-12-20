import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import TournamentHeader from "@/components/tournament/TournamentHeader";
import Avatar from "@/components/ui/Avatar";
import TeamLogo from "@/components/ui/TeamLogo";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { ordinal } from "@/lib/format";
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

  // Show teams in table order once matches are played, otherwise by name.
  const rankOf = new Map((standings?.matchesPlayed ? standings.rows : []).map((row) => [row.team._id, row.rank]));
  const sorted = [...teams].sort((a, b) => (rankOf.get(a._id) ?? 99) - (rankOf.get(b._id) ?? 99));

  return (
    <>
      <TournamentHeader tournament={tournament} game={game} active="squads" />
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6">
        {rankOf.size > 0 && (
          <p className="mb-3 text-xs text-muted">Rank = place in the {standings.stage.name} overall table.</p>
        )}
        {sorted.length === 0 ? (
          <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">Teams are not announced yet.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
            {sorted.map((team) => (
              <SquadCard key={team._id} team={team} rank={rankOf.get(team._id)} game={game} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function SquadCard({ team, rank, game }) {
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4">
      <Link href={`/${game.slug}/teams/${team._id}`} className="group flex items-center gap-3">
        <TeamLogo team={team} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold group-hover:text-brand">{team.name}</span>
          <span className="block text-xs text-muted">{rank ? `${ordinal(rank)} in table` : "Team profile"}</span>
        </span>
        <span aria-hidden="true" className="text-brand">
          →
        </span>
      </Link>
      <ul className="mt-3">
        {team.players.map((player) => (
          <li key={player._id} className="border-t border-line-soft">
            <Link
              href={`/${game.slug}/players/${player._id}`}
              className="flex items-center gap-3 py-2 text-sm hover:text-brand"
            >
              <Avatar name={player.ign} photo={player.photo} size={30} />
              <span className="flex-1 font-semibold">{player.ign}</span>
              <span className="text-xs text-muted">{player.role}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
