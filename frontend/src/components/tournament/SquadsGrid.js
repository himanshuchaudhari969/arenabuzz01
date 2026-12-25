import SquadCard from "./SquadCard";

/**
 * Every team of a tournament. A team opens its profile; its Players button shows its players.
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
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-2.5 sm:gap-4">
        {sorted.map((team) => (
          <SquadCard key={team._id} team={team} rank={rankOf.get(team._id)} game={game} />
        ))}
      </div>
    </>
  );
}
