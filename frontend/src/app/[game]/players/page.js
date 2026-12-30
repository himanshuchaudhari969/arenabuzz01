import Link from "next/link";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "players", "{game} esports players: search by name or team, and see the top fraggers.");
}

// Players found by the search box in the header (?search=). Without a search: the kills
// leaderboard of the current tournament, opened from "Top fraggers" on the home page.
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
  return search ? <SearchResults game={game} search={search} /> : <Leaderboard game={game} />;
}

async function SearchResults({ game, search }) {
  const { players } = await apiGet(`/players?game=${game.code}&search=${encodeURIComponent(search)}&limit=50`);
  return (
    <>
      <h1 className="mb-1 text-[28px] font-extrabold break-words">Results for “{search}”</h1>
      <p className="mb-4 text-sm text-muted">
        {players.length === 0
          ? `No ${game.name} player found. Check the spelling, or search by team name.`
          : `${players.length} ${players.length === 1 ? "player" : "players"} found`}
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
                  {player.team ? <TeamLink team={player.team} game={game} /> : <span className="text-muted">No current team</span>}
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
  const { players } = tournament
    ? await apiGet(`/tournaments/${tournament._id}/top-fraggers?limit=50`)
    : { players: [] };
  if (players.length === 0) {
    return (
      <>
        <h1 className="mb-1 text-[28px] font-extrabold">Find a player</h1>
        <p className="text-muted">Type a player or team name in the search box at the top.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-1 text-[28px] font-extrabold">Top fraggers</h1>
      <p className="mb-4 text-sm text-muted">
        {game.name} · {tournament.name} · all finished matches · sorted by kills
      </p>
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
