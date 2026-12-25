import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import WinnerBadge from "@/components/match/WinnerBadge";
import Avatar from "@/components/ui/Avatar";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { formatDay, formatMonthYear, ordinal, stageLabel } from "@/lib/format";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/teams/${id}`, (team) => ({
    title: team.name,
    description: `${team.name}: ${team.game.name} esports roster, recent matches and achievements.`,
  }));
}

// Team profile: roster, recent matches (link to results) and achievements.
export default function TeamPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ game, id }) => (
        <TeamProfile game={gameOrNotFound(game)} id={id} />
      ))}
    </Suspense>
  );
}

async function TeamProfile({ game, id }) {
  const team = await getOrNotFound(`/teams/${id}`);
  if (team.game.code !== game.code) notFound();

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-6 sm:px-6">
          <TeamLogo team={team} size={72} className="bg-brand" onDark />
          <div>
            <h1 className="text-3xl font-extrabold">
              {team.name}
              {team.archived && (
                <span className="ml-3 rounded-full bg-night-card px-2.5 py-1 align-middle text-xs font-bold text-night-muted uppercase">
                  Archived
                </span>
              )}
            </h1>
            <p className="mt-1 text-sm text-night-muted">
              {game.name}
              {team.country && (
                <>
                  {" · "}
                  {team.country}
                  <TeamFlag team={team} inline />
                </>
              )}
              {team.foundedYear && ` · Founded ${team.foundedYear}`}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-wrap gap-5 px-4 pt-5 pb-10 sm:px-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title="Squad">
            {team.players.length === 0 ? (
              <p className="text-sm text-muted">No players listed.</p>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
                {team.players.map((player) => (
                  <li key={player._id}>
                    <Link
                      href={`/${game.slug}/players/${player._id}`}
                      className="flex items-center gap-3 rounded-[10px] border border-field-line px-3 py-2.5 hover:border-brand"
                    >
                      <Avatar name={player.ign} photo={player.photo} size={40} />
                      <span>
                        <span className="block text-sm font-bold">{player.ign}</span>
                        <span className="block text-xs text-muted">{player.role}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent matches">
            {team.recentMatches.length === 0 ? (
              <p className="text-sm text-muted">No finished matches yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="py-2.5 font-semibold">Match</th>
                      <th className="font-semibold">Placement</th>
                      <th className="text-right font-semibold">Finish</th>
                      <th className="text-right font-semibold">Position</th>
                      <th className="text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {team.recentMatches.map((row) => (
                      <tr key={row.match._id} className="border-t border-line-soft">
                        <td className="py-2.5">
                          <Link href={`/${game.slug}/matches/${row.match._id}`} className="hover:text-brand">
                            <span className="block font-semibold">
                              Match {row.match.number} · {row.match.map}
                            </span>
                            <span className="block text-xs text-muted">
                              {row.match.tournament.name} · {stageLabel(row.match)} · {formatDay(row.match.startTime)}
                            </span>
                          </Link>
                        </td>
                        <td>
                          <span className="flex items-center gap-1.5">
                            {row.placement ? ordinal(row.placement) : "No result"}
                            {row.placement === 1 && <WinnerBadge game={game} className="h-5 w-5" />}
                          </span>
                        </td>
                        <td className="text-right">{row.finishPts}</td>
                        <td className="text-right">{row.positionPts}</td>
                        <td className="text-right font-extrabold">{row.totalPts}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <aside className="flex flex-[1_1_300px] flex-col gap-5">
          <Card title="Achievements">
            {team.achievements.length === 0 ? (
              <p className="text-sm text-muted">No achievements yet.</p>
            ) : (
              <ul>
                {team.achievements.map((a) => (
                  <li key={`${a.event}-${a.date}`} className="border-t border-line-soft py-2.5 first:border-t-0">
                    <span className="block text-sm font-bold text-brand">{a.place}</span>
                    <span className="block text-sm">{a.event}</span>
                    <span className="block text-xs text-muted">{formatMonthYear(a.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

function Card({ title, children }) {
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4 sm:px-6">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}
