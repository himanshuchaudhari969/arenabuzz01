"use client";

import { Fragment, useState } from "react";
import { PlayerName } from "./PlayerRankingTable";
import ScoreButton from "./ScoreButton";

// The player ranking of one year by kills in the grand finals. The total is a button that opens the kills per final.
// No teams here: players change them often (owner's choice).
export default function KillRankingTable({ rows, game }) {
  const [openKey, setOpenKey] = useState(null);
  return (
    <section className="rounded-card border border-line bg-white px-2.5 py-2 sm:px-6">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-11 py-2.5 font-semibold sm:w-14">Rank</th>
            <th className="font-semibold">Player</th>
            <th className="text-right font-semibold">K/D</th>
            <th className="w-28 pr-7 text-right font-semibold">Total Kills</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = row.player?._id ?? row.name;
            const open = openKey === key;
            return (
              <Fragment key={key}>
                <tr className={`border-t border-line-soft ${open ? "bg-row-active" : ""}`}>
                  <td className="py-2.5 text-sm font-medium sm:text-[15px]">{row.rank}</td>
                  <td>
                    <PlayerName row={row} game={game} />
                  </td>
                  <td className="text-right font-medium">{row.kd?.toFixed(2) ?? "–"}</td>
                  <td className="text-right">
                    <ScoreButton
                      value={row.kills}
                      label={`${row.name}: ${row.kills} kills, show how`}
                      open={open}
                      onClick={() => setOpenKey(open ? null : key)}
                    />
                  </td>
                </tr>
                {open && (
                  <tr className="bg-row-detail">
                    <td colSpan={4} className="px-3 pt-1 pb-3 sm:px-12">
                      <Results results={row.results} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Results({ results }) {
  return (
    <table className="w-full border-collapse text-[13px]">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="py-2 font-semibold">Grand Finals</th>
          <th className="text-right font-semibold">Matches</th>
          <th className="text-right font-semibold">Kills</th>
        </tr>
      </thead>
      <tbody>
        {results.map(({ name, kills, matches }) => (
          <tr key={name} className="border-t border-line-soft">
            <td className="py-2 font-semibold">{name}</td>
            <td className="text-right">{matches || "–"}</td>
            <td className="text-right font-bold">{kills ?? "–"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
