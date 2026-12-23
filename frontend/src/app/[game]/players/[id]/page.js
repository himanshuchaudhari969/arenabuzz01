import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import TeamFlag from "@/components/ui/TeamFlag";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { formatDate, formatMonthYear, formatYear, ordinal } from "@/lib/format";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/players/${id}`, (p) => ({
    title: p.ign,
    description: `${p.ign}${p.team ? ` (${p.team.name})` : ""}: ${p.game.name} player profile with career, stats and tournament history.`,
  }));
}

// Player profile: biodata, esports career (teams played for) and tournament history.
export default function PlayerPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ game, id }) => (
        <PlayerProfile game={gameOrNotFound(game)} id={id} />
      ))}
    </Suspense>
  );
}

async function PlayerProfile({ game, id }) {
  const player = await getOrNotFound(`/players/${id}`);
  if (player.game.code !== game.code) notFound();

  const { stats } = player;
  const tiles = [
    { label: "Matches", value: stats.matches },
    { label: "Kills", value: stats.kills },
    { label: "K/D", value: stats.kd },
    { label: "Avg damage", value: stats.avgDamage ?? "–" },
  ];
  const bio = [
    ["In-game name", player.ign],
    ["Real name", player.realName],
    ["Date of birth", player.dateOfBirth && formatDate(player.dateOfBirth)],
    ["Hometown", player.hometown],
    ["Role", player.role],
    ["Device", player.device],
    ["Pro debut", player.proDebut && formatMonthYear(player.proDebut)],
    ["Current team", player.team?.name ?? "Free agent"],
  ].filter(([, value]) => value);
  const career = [...player.careerHistory].sort((a, b) => new Date(b.from) - new Date(a.from));

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-4 py-7 sm:px-6">
          <Avatar name={player.ign} photo={player.photo} size={112} dark />
          <div className="flex-[1_1_260px]">
            <p className="text-[13px] font-semibold text-night-muted">
              {game.name} · {player.role} ·{" "}
              {player.team ? (
                <>
                  <Link href={`/${game.slug}/teams/${player.team._id}`} className="text-night-link hover:underline">
                    {player.team.name}
                  </Link>
                  <TeamFlag team={player.team} inline />
                </>
              ) : (
                "Free agent"
              )}
            </p>
            <h1 className="mt-1 text-[34px] font-extrabold">{player.ign}</h1>
            <p className="text-[15px] text-night-muted">
              {[player.realName, player.hometown && `${player.hometown}, India`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <dl className="grid flex-[1_1_360px] grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="rounded-[10px] bg-night-card px-4 py-3">
                <dt className="text-xs text-night-muted">{tile.label}</dt>
                <dd className="text-[22px] font-extrabold">{tile.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-wrap gap-5 px-4 pt-5 pb-10 sm:px-6">
        <aside className="flex flex-[1_1_300px] flex-col gap-5">
          <Card title="Biodata">
            <dl>
              {bio.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-t border-line-soft py-2.5 text-sm">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </aside>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title="Esports career" note="Teams played for">
            {career.map((entry) => (
              <div key={`${entry.team._id}-${entry.from}`} className="flex gap-4 border-t border-line-soft py-3">
                <span className="w-28 shrink-0 text-[13px] font-semibold text-muted">
                  {formatYear(entry.from)} – {entry.to ? formatYear(entry.to) : "now"}
                </span>
                <span>
                  <Link href={`/${game.slug}/teams/${entry.team._id}`} className="block font-bold hover:text-brand">
                    {entry.team.name}
                  </Link>
                  <span className="block text-[13px] text-muted">{entry.role}</span>
                </span>
              </div>
            ))}
          </Card>

          <Card title="Tournament history">
            {player.tournamentHistory.length === 0 ? (
              <p className="text-sm text-muted">No finished matches yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="py-2.5 font-semibold">Tournament</th>
                      <th className="font-semibold">Year</th>
                      <th className="font-semibold">Team place</th>
                      <th className="text-right font-semibold">Matches</th>
                      <th className="text-right font-semibold">Kills</th>
                      <th className="text-right font-semibold">Avg dmg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {player.tournamentHistory.map((row) => (
                      <tr key={row.tournament._id} className="border-t border-line-soft">
                        <td className="py-2.5 font-semibold">
                          <Link href={`/${game.slug}/tournaments/${row.tournament._id}`} className="hover:text-brand">
                            {row.tournament.name}
                          </Link>
                        </td>
                        <td>{formatYear(row.tournament.startDate)}</td>
                        <td>
                          <TeamPlace row={row} />
                        </td>
                        <td className="text-right">{row.matches}</td>
                        <td className="text-right font-bold">{row.kills}</td>
                        <td className="text-right">{row.avgDamage ?? "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

// Champion, a final place, or the place so far in an ongoing tournament.
function TeamPlace({ row }) {
  if (!row.teamRank) return "–";
  if (row.tournament.status === "ongoing") return `${ordinal(row.teamRank)} so far`;
  if (row.teamRank === 1) return <span className="font-bold text-brand">Champion</span>;
  return ordinal(row.teamRank);
}

function Card({ title, note, children }) {
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4 sm:px-6">
      <h2 className={`text-lg font-bold ${note ? "" : "mb-2"}`}>{title}</h2>
      {note && <p className="mb-2 text-[13px] text-muted">{note}</p>}
      {children}
    </section>
  );
}
