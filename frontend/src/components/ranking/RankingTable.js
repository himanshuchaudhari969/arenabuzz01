"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import WinnerBadge from "@/components/match/WinnerBadge";
import ShortLabel from "@/components/ui/ShortLabel";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";

const number = "pl-2.5 text-right sm:pl-6";

// Team ranking of one game (from GET /rankings). A team with matches on the site has an arrow that
// opens its points per stage. showFlags: for the world ranking. Fits a phone without scrolling.
export default function RankingTable({ rows, game, showFlags = false }) {
  const [openId, setOpenId] = useState(null);
  // No arrows at all: no empty column for them either.
  const hasStages = rows.some((row) => row.stages.length > 0);

  return (
    <section className="overflow-x-auto rounded-card border border-line bg-white px-2.5 py-2 sm:px-6">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-11 py-2.5 font-semibold sm:w-14">Rank</th>
            <th className="font-semibold">Team</th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="M" full="Matches" />
            </th>
            <th className={`${number} font-semibold`}>
              <WinnerBadge game={game} className="h-5 w-5" />
            </th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="Pts" full="Points" />
            </th>
            <th className={`${number} font-semibold`}>Score</th>
            {hasStages && (
              <th className="w-9">
                <span className="sr-only">Stages</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const open = openId === row.team._id;
            return (
              <Fragment key={row.team._id}>
                <tr className={`border-t border-line-soft ${open ? "bg-row-active" : ""}`}>
                  <td className="py-2.5 text-sm font-medium sm:text-[15px]">
                    {row.rank ?? <span className="text-xs font-semibold text-muted" title="Too few matches">–</span>}
                  </td>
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
                  <td className={number}>{row.matches}</td>
                  <td className={number}>{row.wins}</td>
                  <td className={number}>{row.points}</td>
                  <td className={`${number} text-[15px] font-extrabold sm:text-base`}>{row.score.toFixed(2)}</td>
                  {hasStages && (
                    <td className="text-right">
                      {row.stages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : row.team._id)}
                          aria-expanded={open}
                          aria-label={`${row.team.name}: points per stage`}
                          className="inline-flex h-9 w-8 items-center justify-center text-muted hover:text-ink"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" className={`stroke-current ${open ? "rotate-180" : ""}`} aria-hidden="true">
                            <path d="M5 9l7 7 7-7" />
                          </svg>
                        </button>
                      )}
                    </td>
                  )}
                </tr>
                {open && (
                  <tr className="bg-row-detail">
                    <td colSpan={7} className="px-2 pt-1 pb-3 sm:px-12">
                      <StageTable stages={row.stages} game={game} />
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

function StageTable({ stages, game }) {
  return (
    <>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-2 font-semibold">Stage</th>
            <th className={`${number} font-semibold`}>Weight</th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="M" full="Matches" />
            </th>
            <th className={`${number} font-semibold`}>
              <WinnerBadge game={game} className="h-4 w-4" />
            </th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="Pts" full="Points" />
            </th>
            <th className={`${number} font-semibold`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {stages.map((stage) => (
            <tr key={stage.name} className="border-t border-line-soft">
              <td className="py-2">{stage.name}</td>
              <td className={number}>×{stage.weight}</td>
              <td className={number}>{stage.matches}</td>
              <td className={number}>{stage.wins}</td>
              <td className={number}>{stage.points}</td>
              <td className={`${number} font-bold`}>{stage.contribution.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Only matches on ArenaBuzz since this ranking started.</p>
    </>
  );
}
