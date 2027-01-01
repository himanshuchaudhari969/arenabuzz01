"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import ScoreButton from "./ScoreButton";

// The BGMI or PUBG Global team ranking of one year: the rank score is a button that opens how it was made (owner's choice).
// A team has its name of that year; the link opens its page, which has the latest name (owner's choice).
export default function MajorRankingTable({ rows, game, showFlags = false }) {
  const [openId, setOpenId] = useState(null);
  return (
    <section className="rounded-card border border-line bg-white px-2.5 py-2 sm:px-6">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-11 py-2.5 font-semibold sm:w-14">Rank</th>
            <th className="font-semibold">Team</th>
            <th className="pr-7 text-right font-semibold">Rank Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const open = openId === row.team._id;
            return (
              <Fragment key={row.team._id}>
                <tr className={`border-t border-line-soft ${open ? "bg-row-active" : ""}`}>
                  <td className="py-2.5 text-sm font-medium sm:text-[15px]">{row.rank}</td>
                  <td>
                    <Link
                      href={`/${game.slug}/teams/${row.team._id}`}
                      className="flex items-center gap-2 font-semibold hover:text-brand sm:gap-3"
                    >
                      {showFlags && <TeamFlag team={row.team} />}
                      <TeamLogo team={row.team} size={32} />
                      {row.team.name}
                    </Link>
                  </td>
                  <td className="text-right">
                    <ScoreButton
                      value={row.rankScore}
                      label={`${row.team.name}: rank score ${row.rankScore}, show how`}
                      open={open}
                      onClick={() => setOpenId(open ? null : row.team._id)}
                    />
                  </td>
                </tr>
                {open && (
                  <tr className="bg-row-detail">
                    <td colSpan={3} className="px-3 pt-1 pb-3 sm:px-12">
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
          <th className="py-2 font-semibold">Tournament</th>
          <th className="text-center font-semibold">Grand Finals place</th>
          <th className="text-right font-semibold">Points</th>
        </tr>
      </thead>
      <tbody>
        {results.map(({ name, placement, points, playedAs }) => (
          <tr key={name} className="border-t border-line-soft">
            <td className="py-2 font-semibold">
              {name}
              {playedAs && <span className="block text-xs font-normal text-muted">as {playedAs}</span>}
            </td>
            <td className="text-center">{placement ? `#${placement}` : "–"}</td>
            <td className="text-right font-bold">{points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
