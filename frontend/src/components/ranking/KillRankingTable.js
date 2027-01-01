"use client";

import { Fragment, useState } from "react";
import { PlayerName } from "./PlayerRankingTable";
import ScoreButton from "./ScoreButton";

// The player ranking of one year by kills in the grand finals. The total is a button that opens the kills per final.
// No teams here: players change them often (owner's choice).
// showFlags: the flag of the player's own country (world ranking only).
// K/D in the header is a button too: on (green), the best K/D is first, and everyone keeps their real rank.
export default function KillRankingTable({ rows, game, showFlags }) {
  const [openKey, setOpenKey] = useState(null);
  const [byKd, setByKd] = useState(false);
  const shown = byKd ? rows.toSorted((a, b) => (b.kd ?? 0) - (a.kd ?? 0)) : rows; // same K/D: the better rank first
  return (
    <section className="rounded-card border border-line bg-white px-2.5 py-2 sm:px-6">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-11 py-2.5 font-semibold sm:w-14">Rank</th>
            <th className="font-semibold">Player</th>
            <th aria-sort={byKd ? "descending" : undefined} className="text-right font-semibold">
              <button
                type="button"
                onClick={() => setByKd(!byKd)}
                aria-pressed={byKd}
                aria-label="Best K/D first"
                className={`-mr-2 inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 font-semibold ${
                  byKd ? "border-brand bg-brand text-white" : "border-line hover:border-brand hover:text-brand"
                }`}
              >
                K/D
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true">
                  <path d="M5 9l7 7 7-7" />
                </svg>
              </button>
            </th>
            <th className="w-28 pr-7 text-right font-semibold">Total Kills</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => {
            const key = row.player?._id ?? row.name;
            const open = openKey === key;
            return (
              <Fragment key={key}>
                <tr className={`border-t border-line-soft ${open ? "bg-row-active" : ""}`}>
                  <td className="py-2.5 text-sm font-medium sm:text-[15px]">{row.rank}</td>
                  <td>
                    <PlayerName row={row} game={game} showFlag={showFlags} />
                  </td>
                  <td className={`text-right ${byKd ? "font-extrabold text-brand" : "font-medium"}`}>{row.kd?.toFixed(2) ?? "–"}</td>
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
