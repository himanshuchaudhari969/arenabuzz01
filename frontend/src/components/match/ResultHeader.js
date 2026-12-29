import Link from "next/link";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import TeamLogo from "@/components/ui/TeamLogo";
import { apiGet } from "@/lib/api";
import { stageLabel } from "@/lib/format";

// Top of a finished match's page (owner's choice): the winner on golden rays over black, then the match MVP if set.
// On phones everything is smaller, so the tabs and the first rows of the table are in view without scrolling.
export default function ResultHeader({ match, game }) {
  const winner = match.table.find((row) => row.placement === 1);

  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      {winner && <div aria-hidden="true" className="gold-rays absolute inset-0 -z-10 [--rays-y:80px] sm:[--rays-y:130px]" />}
      <div className="mx-auto max-w-6xl px-4 pt-2.5 pb-3 sm:px-6 sm:pt-4.5 sm:pb-5">
        <p className="truncate text-xs font-semibold text-night-muted">
          {match.tournament.name} · {stageLabel(match)}
        </p>
        <div className="flex items-center justify-between gap-3 sm:mt-0.5">
          <h1 className="min-w-0 text-base font-extrabold sm:text-2xl">
            Match {match.number} · {match.map}
          </h1>
          <span className="shrink-0 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-ink">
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
    { short: "Total", rest: "points", value: row.totalPts, isTotal: true },
    { short: "Finishes", value: row.finishPts },
    { short: "Position", rest: "pts", value: row.positionPts },
  ];

  return (
    <div className="flex flex-col items-center text-center sm:mt-3.5">
      {/* TeamLogo and Avatar have a fixed size, so the phone size needs "!". */}
      <span className="gold-glow grid size-14 place-items-center overflow-hidden rounded-2xl border-2 border-gold bg-white sm:size-24 sm:rounded-3xl sm:border-[3px] max-sm:[&>*]:size-11!">
        <TeamLogo team={team} size={74} />
      </span>
      <p className="mt-1.5 text-[11px] leading-tight font-extrabold tracking-[0.12em] sm:mt-3 sm:text-[13px] sm:leading-normal text-gold uppercase">{game.winner.by}</p>
      <p className="text-[22px] leading-tight sm:text-[32px] font-extrabold wrap-anywhere">
        <Link href={`/${game.slug}/teams/${team._id}`} className="hover:underline">
          {team.name}
        </Link>
      </p>
      {/* The photos come a moment later than the rest, so their place is kept. */}
      <Suspense fallback={<div className="mt-1.5 h-10 sm:mt-3 sm:h-14" />}>
        <WinnerPhotos row={row} game={game} />
      </Suspense>
      <dl className="mt-2 flex w-full max-w-[460px] gap-2 sm:mt-4 sm:gap-2.5">
        {points.map(({ short, rest, value, isTotal }) => (
          <div
            key={short}
            className={`flex flex-1 flex-row-reverse items-baseline justify-center gap-1.5 rounded-lg border bg-night-card px-1 py-1 sm:flex-col-reverse sm:items-center sm:gap-0 sm:rounded-card sm:px-1.5 sm:py-2.5 ${
              isTotal ? "border-gold" : "border-night-chip"
            }`}
          >
            <dt className="text-[11px] font-semibold text-night-muted sm:mt-0.5 sm:text-xs">
              {short}
              <span className="max-sm:sr-only"> {rest}</span>
            </dt>
            <dd className={`text-lg leading-tight font-extrabold sm:text-[26px] ${isTotal ? "text-gold" : ""}`}>{value}</dd>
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
    <ul className="mt-1.5 flex justify-center -space-x-2 sm:mt-3 sm:-space-x-2.5">
      {players.map((player) => (
        <li key={player._id} className="relative hover:z-10 focus-within:z-10">
          <Link
            href={`/${game.slug}/players/${player._id}`}
            title={player.ign}
            aria-label={player.ign}
            className="block rounded-full border-2 border-night bg-gold hover:border-gold sm:border-[3px] max-sm:[&>*]:size-9!"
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
      className="mx-auto mt-2 flex w-full max-w-[460px] items-center gap-3 rounded-card border border-night-chip bg-night-card p-2 hover:bg-night-hover sm:mt-4 sm:gap-4 sm:p-3 max-sm:[&>*:first-child]:size-16!"
    >
      <Avatar name={mvp.player.ign} photo={mvp.player.photo} size={96} dark rounded="rounded-xl" />
      <div className="min-w-0">
        <p className="text-xs font-extrabold tracking-wider text-gold">MATCH MVP</p>
        <p className="truncate text-base leading-tight font-extrabold sm:text-xl">{mvp.player.ign}</p>
        <p className="truncate text-[13px] text-night-muted">
          {mvp.team?.name} · {mvp.player.role}
        </p>
        <dl className="mt-0.5 flex gap-3 sm:mt-1.5 sm:gap-5">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-row-reverse items-baseline gap-1 sm:flex-col-reverse sm:items-start sm:gap-0">
              <dt className="text-xs text-night-muted">{label}</dt>
              <dd className="text-base leading-tight font-extrabold sm:text-lg">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Link>
  );
}
