import Link from "next/link";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import { SkeletonBox } from "@/components/ui/Skeleton";
import TeamLogo from "@/components/ui/TeamLogo";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { searchRows } from "@/lib/rankingSearch";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "players", "{game} esports players: search by name or team, and see the top fraggers.");
}

// Teams and players found by the search box in the header (?search=). Without a search: the kills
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
  const [{ players }, { teams: allTeams }] = await Promise.all([
    apiGet(`/players?game=${game.code}&search=${encodeURIComponent(search)}&limit=50`),
    apiGet(`/teams?game=${game.code}`),
  ]);
  // Archived teams show only in team histories. A search of symbols only ("...") finds nothing.
  const teams = /[\p{L}\p{N}]/u.test(search)
    ? searchRows(allTeams.filter((team) => !team.archived), search, (team) => [team.name, team.shortName])
    : [];
  const found = [countOf(teams, "team"), countOf(players, "player")].filter(Boolean).join(" · ");
  return (
    <>
      <h1 className="mb-1 text-[28px] font-extrabold break-words">Results for “{search}”</h1>
      <p className="mb-4 text-sm text-muted">
        {found ? `${found} found` : `No ${game.name} player or team found. Check the spelling.`}
      </p>
      {teams.length > 0 && (
        <ul className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
          {teams.map((team) => (
            <li key={team._id}>
              <Link
                href={`/${game.slug}/teams/${team._id}`}
                className="flex items-center gap-3 rounded-card border border-line bg-white px-3 py-2.5 text-sm font-bold hover:border-brand"
              >
                <TeamLogo team={team} size={40} />
                {team.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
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

// "" when nothing was found, "1 team", "4 players"
const countOf = (rows, word) => (rows.length === 0 ? "" : `${rows.length} ${word}${rows.length === 1 ? "" : "s"}`);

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
