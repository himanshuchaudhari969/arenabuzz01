import Link from "next/link";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "players", "{game} esports players: search by name and see the top fraggers.");
}

// Players: kills leaderboard of the current tournament, or search results (?search=).
// The search box in the header sends people here.
export default function PlayersPage({ params, searchParams }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PlayersSkeleton />}>
        {Promise.all([params, searchParams]).then(([{ game }, query]) => {
          const search = typeof query.search === "string" ? query.search.trim().slice(0, 50) : "";
          return <Players game={gameOrNotFound(game)} search={search} />;
        })}
      </Suspense>
    </div>
  );
}

function Players({ game, search }) {
  return (
    <>
      <h1 className="mb-1 text-[28px] font-extrabold">Players</h1>
      <form action={`/${game.slug}/players`} role="search" className="my-4 flex max-w-md gap-2">
        <input
          name="search"
          defaultValue={search}
          aria-label={`Search ${game.name} players`}
          placeholder="Search by in-game name"
          className="h-11 min-w-0 flex-1 rounded-lg border border-field-line bg-white px-3 text-sm outline-none focus:border-brand"
        />
        <button type="submit" className="h-11 rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark">
          Search
        </button>
      </form>
      {search ? <SearchResults game={game} search={search} /> : <Leaderboard game={game} />}
    </>
  );
}

async function SearchResults({ game, search }) {
  const { players } = await apiGet(`/players?game=${game.code}&search=${encodeURIComponent(search)}&limit=50`);
  return (
    <>
      <p className="mb-4 text-sm text-muted">
        {players.length} {players.length === 1 ? "player" : "players"} found for “{search}” ·{" "}
        <Link href={`/${game.slug}/players`} className="font-semibold text-brand">
          Show all
        </Link>
      </p>
      {players.length > 0 && (
        <TableBox minWidth={480}>
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-3 font-semibold">Player</th>
              <th className="font-semibold">Team</th>
              <th className="font-semibold">Role</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr key={player._id} className="border-t border-line-soft">
                <td className="py-2.5">
                  <PlayerLink player={player} game={game} />
                </td>
                <td>
                  {player.team ? <TeamLink team={player.team} game={game} /> : <span className="text-muted">Free agent</span>}
                </td>
                <td className="text-muted">{player.role}</td>
              </tr>
            ))}
          </tbody>
        </TableBox>
      )}
    </>
  );
}

// Kills of every player in the ongoing tournament (or the latest completed one).
async function Leaderboard({ game }) {
  const { tournaments } = await apiGet(`/tournaments?game=${game.code}`);
  const tournament =
    tournaments.find((t) => t.status === "ongoing") ?? tournaments.find((t) => t.status === "completed");
  if (!tournament) return <p className="text-muted">No tournament stats yet.</p>;

  const { players } = await apiGet(`/tournaments/${tournament._id}/top-fraggers?limit=50`);
  return (
    <>
      <p className="mb-4 text-sm text-muted">
        {game.name} · {tournament.name} · all finished matches · sorted by kills
      </p>
      {players.length === 0 ? (
        <p className="text-muted">No finished matches yet.</p>
      ) : (
        <TableBox minWidth={680}>
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="w-10 py-3 font-semibold">#</th>
              <th className="font-semibold">Player</th>
              <th className="font-semibold">Team</th>
              <th className="font-semibold">Role</th>
              <th className="text-right font-semibold">Matches</th>
              <th className="text-right font-semibold">Kills</th>
              <th className="text-right font-semibold">Avg dmg</th>
              <th className="text-right font-semibold">Knocks</th>
            </tr>
          </thead>
          <tbody>
            {players.map((row) => (
              <tr key={row.player._id} className="border-t border-line-soft">
                <td className="py-2.5 text-muted">{row.rank}</td>
                <td>
                  <PlayerLink player={row.player} game={game} />
                </td>
                <td>{row.team && <TeamLink team={row.team} game={game} />}</td>
                <td className="text-muted">{row.player.role}</td>
                <td className="text-right">{row.matches}</td>
                <td className="text-right font-extrabold">{row.kills}</td>
                <td className="text-right">{row.avgDamage ?? "–"}</td>
                <td className="text-right">{row.knocks ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </TableBox>
      )}
    </>
  );
}

function TableBox({ minWidth, children }) {
  return (
    <section className="overflow-x-auto rounded-card border border-line bg-white px-5 pt-2 pb-4 sm:px-6">
      <table className="w-full border-collapse text-sm" style={{ minWidth }}>
        {children}
      </table>
    </section>
  );
}

function PlayerLink({ player, game }) {
  return (
    <Link href={`/${game.slug}/players/${player._id}`} className="flex items-center gap-2.5 font-bold hover:text-brand">
      <Avatar name={player.ign} photo={player.photo} size={32} />
      {player.ign}
    </Link>
  );
}

function TeamLink({ team, game }) {
  return (
    <Link href={`/${game.slug}/teams/${team._id}`} className="text-ink-soft hover:text-brand">
      {team.name}
    </Link>
  );
}

function PlayersSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <SkeletonBox className="mb-4 h-8 w-40" />
      <SkeletonBox className="h-96" />
    </div>
  );
}
