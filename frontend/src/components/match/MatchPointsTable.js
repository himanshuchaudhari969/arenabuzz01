"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ordinal } from "@/lib/format";
import { lineStatus, statusBadge } from "@/lib/playerStatus";
import AliveBars from "./AliveBars";
import AliveLegend from "./AliveLegend";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import ShortLabel from "@/components/ui/ShortLabel";
import TeamName from "@/components/ui/TeamName";
import WinnerBadge from "./WinnerBadge";

/**
 * Points table of ONE match (never earlier matches). The backend sends it sorted.
 * Live: an Alive column with one bar per player. Finished: a Placement column and the winner badge.
 * A wiped-out team's text, flag and logo are faded while the match is live.
 * Click a team to see its players. On phones it fits without scrolling: team tags, short headers.
 */
export default function MatchPointsTable({ rows, game, isLive, limit, recallEnabled = false }) {
  const [openTeamId, setOpenTeamId] = useState(null);
  const shown = limit ? rows.slice(0, limit) : rows;
  const columns = 6;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm sm:min-w-[560px]">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-6 py-2.5 font-semibold sm:w-8">#</th>
            <th className="w-[32%] font-semibold sm:w-[42%]">Team</th>
            <th className="w-[18%] font-semibold sm:w-[15%]">
              {isLive ? "Alive" : <ShortLabel short="Place" full="Placement" />}
            </th>
            <th className="text-right font-semibold">
              <ShortLabel short="Fin" full="Finish" />
            </th>
            <th className="text-right font-semibold">
              <ShortLabel short="Pos" full="Position" />
            </th>
            <th className="text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => {
            const isOpen = openTeamId === row.team._id;
            const isOut = isLive && row.aliveCount === 0;
            const isWinner = !isLive && row.placement === 1;
            return (
              <Fragment key={row.team._id}>
                <tr
                  className={`border-t border-line-soft ${isOut ? "text-muted-light" : ""} ${
                    isOpen || isWinner ? "bg-row-active" : ""
                  }`}
                >
                  <td className="py-1">{row.rank}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setOpenTeamId(isOpen ? null : row.team._id)}
                      aria-expanded={isOpen}
                      className="flex min-h-11 items-center gap-1.5 text-left font-semibold sm:gap-2"
                    >
                      <span className={`flex shrink-0 items-center gap-1.5 sm:gap-2 ${isOut ? "opacity-40" : ""}`}>
                        <TeamFlag team={row.team} />
                        <TeamLogo team={row.team} size={28} className="bg-ink" />
                      </span>
                      <TeamName team={row.team} />
                      {isWinner && <WinnerBadge game={game} />}
                      <span className="text-[11px] text-brand" aria-hidden="true">
                        {isOpen ? "▲" : "▼"}
                      </span>
                    </button>
                  </td>
                  <td className="pl-2 sm:pl-0">
                    {isLive ? (
                      <AliveBars players={row.players} gameCode={game.code} />
                    ) : (
                      <span className="text-ink-soft">{row.placement ? ordinal(row.placement) : "No result"}</span>
                    )}
                  </td>
                  <td className="text-right">{row.finishPts}</td>
                  <td className="text-right">{row.positionPts}</td>
                  <td className="text-right font-extrabold">
                    {row.penaltyPts > 0 && (
                      <span className="mr-1.5 text-xs font-bold text-live" title="Penalty from the organizer">
                        −{row.penaltyPts}
                      </span>
                    )}
                    {row.totalPts}
                  </td>
                </tr>
                {isOpen && (
                  <tr className="bg-row-detail">
                    <td />
                    <td colSpan={columns - 1} className="pt-1 pb-3.5">
                      <PlayerCards players={row.players} game={game} isLive={isLive} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {isLive && <AliveLegend gameCode={game.code} recallEnabled={recallEnabled} />}
    </div>
  );
}

const BADGE_STYLE = {
  alive: "bg-brand-soft text-brand",
  knocked: "bg-live-soft text-live-dark",
  down: "bg-down text-white",
  out: "bg-page text-muted",
};

function PlayerCards({ players, game, isLive }) {
  if (players.length === 0) {
    return <p className="text-[13px] text-muted">Player kills are not available for this match.</p>;
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2">
      {players.map((line) => (
        <Link
          key={line.player._id}
          href={`/${game.slug}/players/${line.player._id}`}
          className="block rounded-lg border border-field-line bg-white px-3 py-2.5 text-ink hover:border-brand"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold">{line.player.ign}</span>
            {isLive && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${BADGE_STYLE[lineStatus(line)]}`}>
                {statusBadge(lineStatus(line), game.code)}
              </span>
            )}
          </div>
          <div className="mt-1 text-[13px] text-muted">
            {line.kills} {line.kills === 1 ? "kill" : "kills"} ·{" "}
            {line.damage === null ? "damage after match" : `${line.damage} dmg`}
          </div>
        </Link>
      ))}
    </div>
  );
}
