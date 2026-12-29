import Link from "next/link";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import TeamLogo from "@/components/ui/TeamLogo";
import { apiGet } from "@/lib/api";
import { stageLabel } from "@/lib/format";

// Top of a finished match's page (owner's choice): the winner on golden rays over black, then the match MVP if set.
export default function ResultHeader({ match, game }) {
  const winner = match.table.find((row) => row.placement === 1);

  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      {winner && <div aria-hidden="true" className="gold-rays absolute inset-0 -z-10" />}
      <div className="mx-auto max-w-6xl px-4 pt-4.5 pb-5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-night-muted">
              {match.tournament.name} · {stageLabel(match)}
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold sm:text-2xl">
              Match {match.number} · {match.map}
            </h1>
          </div>
          <span className="shrink-0 rounded-full bg-gold px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-ink">
            RESULT
          </span>
        </div>
        {winner && <Winner row={winner} game={game} />}
        {match.mvp && <MatchMvp mvp={match.mvp} game={game} />}
      </div>
    </section>
  );
}

function Winner({ row, game }) {
  const { team } = row;
  const points = [
    { label: "Total points", value: row.totalPts, isTotal: true },
    { label: "Finishes", value: row.finishPts },
    { label: "Position pts", value: row.positionPts },
  ];

  return (
    <div className="mt-3.5 flex flex-col items-center text-center">
      <span className="gold-glow grid size-24 place-items-center overflow-hidden rounded-3xl border-[3px] border-gold bg-white">
        <TeamLogo team={team} size={74} />
      </span>
      <p className="mt-3 text-[13px] font-extrabold tracking-[0.12em] text-gold uppercase">{game.winner.by}</p>
      <p className="text-[32px] leading-tight font-extrabold wrap-anywhere">
        <Link href={`/${game.slug}/teams/${team._id}`} className="hover:underline">
          {team.name}
        </Link>
      </p>
      {/* The photos come a moment later than the rest, so their place is kept. */}
      <Suspense fallback={<div className="mt-3 h-14" />}>
        <WinnerPhotos row={row} game={game} />
      </Suspense>
      <dl className="mt-4 flex w-full max-w-[460px] gap-2.5">
        {points.map(({ label, value, isTotal }) => (
          <div
            key={label}
            className={`flex flex-1 flex-col-reverse rounded-card border bg-night-card px-1.5 py-2.5 ${
              isTotal ? "border-gold" : "border-night-chip"
            }`}
          >
            <dt className="mt-0.5 text-xs font-semibold text-night-muted">{label}</dt>
            <dd className={`text-[26px] leading-tight font-extrabold ${isTotal ? "text-gold" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// The players who played this match. A match entered only as a final table has no player data: then the team's squad.
async function WinnerPhotos({ row, game }) {
  let players = row.players.map((line) => line.player);
  if (players.length === 0) {
    // Only decoration: without an answer the page simply has no photos.
    const team = await apiGet(`/teams/${row.team._id}`).catch(() => null);
    players = team?.players ?? [];
  }
  if (!players.some((player) => player.photo)) return null;

  return (
    <ul className="mt-3 flex justify-center -space-x-2.5">
      {players.map((player) => (
        <li key={player._id} className="relative hover:z-10 focus-within:z-10">
          <Link
            href={`/${game.slug}/players/${player._id}`}
            title={player.ign}
            aria-label={player.ign}
            className="block rounded-full border-[3px] border-night bg-gold hover:border-gold"
          >
            <Avatar name={player.ign} photo={player.photo} size={50} dark />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function MatchMvp({ mvp, game }) {
  const stats = [
    ["Kills", mvp.kills],
    ["Damage", mvp.damage],
    ["Knocks", mvp.knocks],
  ];

  return (
    <Link
      href={`/${game.slug}/players/${mvp.player._id}`}
      className="mx-auto mt-4 flex w-full max-w-[460px] items-center gap-4 rounded-card border border-night-chip bg-night-card p-3 hover:bg-night-hover"
    >
      <Avatar name={mvp.player.ign} photo={mvp.player.photo} size={96} dark rounded="rounded-xl" />
      <div className="min-w-0">
        <p className="text-xs font-extrabold tracking-wider text-gold">MATCH MVP</p>
        <p className="truncate text-xl font-extrabold">{mvp.player.ign}</p>
        <p className="truncate text-[13px] text-night-muted">
          {mvp.team?.name} · {mvp.player.role}
        </p>
        <dl className="mt-1.5 flex gap-5">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-night-muted">{label}</dt>
              <dd className="text-lg leading-tight font-extrabold">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Link>
  );
}
