import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import TeamLogo from "@/components/ui/TeamLogo";
import { ordinal } from "@/lib/format";

/**
 * Every team of a tournament with its players. A team opens its profile.
 * teams = GET /teams?tournamentId=..., standings = GET /tournaments/:id/standings (or null).
 */
export default function SquadsGrid({ teams, standings, game }) {
  // Show teams in table order once matches are played, otherwise by name.
  const rankOf = new Map((standings?.matchesPlayed ? standings.rows : []).map((row) => [row.team._id, row.rank]));
  const sorted = [...teams].sort((a, b) => (rankOf.get(a._id) ?? 99) - (rankOf.get(b._id) ?? 99));

  if (sorted.length === 0) {
    return (
      <p className="rounded-card border border-line bg-white px-6 py-5 text-muted">Teams are not announced yet.</p>
    );
  }
  return (
    <>
      {rankOf.size > 0 && (
        <p className="mb-3 text-xs text-muted">Rank = place in the {standings.stage.name} overall table.</p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
        {sorted.map((team) => (
          <SquadCard key={team._id} team={team} rank={rankOf.get(team._id)} game={game} />
        ))}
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
