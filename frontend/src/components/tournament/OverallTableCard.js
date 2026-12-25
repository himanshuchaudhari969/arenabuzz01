import Link from "next/link";
import WinnerBadge from "@/components/match/WinnerBadge";
import LiveBadge from "@/components/ui/LiveBadge";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import { ordinal } from "@/lib/format";

/**
 * Overall points table of one stage, or of one of its days (from GET /tournaments/:id/standings).
 * The backend already adds the live match's points so far; this card only says so.
 * champion = the tournament's champion team, or null. Written after its name in the final table
 * only: the last stage, all days together.
 * liveHref(liveMatch) = where the live note links to; no liveHref, or null from it, shows no link
 * (on the live match's own page the live points are one tab away).
 */
export default function OverallTableCard({ standings, game, champion, liveHref }) {
  const { stage, day, matchesPlayed, matchCount, rows, liveMatches = [] } = standings;
  const championId = !day && standings.stages.at(-1)?._id === stage._id ? champion?._id : null;
  const championRush = day ? null : stage.championRush;
  const hasPenalty = rows.some((row) => row.penaltyPts > 0);

  return (
    <section className="rounded-card border border-line bg-white px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{stage.name} · {day ? `${day.name} table` : "Overall table"}</h2>
        <p className="text-xs text-muted">
          After {matchesPlayed} of {matchCount} matches
        </p>
      </div>
      {liveMatches.map((live) => {
        const href = liveHref?.(live);
        return (
          <p key={live._id} className="mt-2 text-[13px] text-muted">
            <LiveBadge /> Match {live.number} live points are included and update as it is played.{" "}
            {href && (
              <Link href={href} className="font-semibold text-brand">
                See live points →
              </Link>
            )}
          </p>
        );
      })}

      {championRush && (
        <p className="mt-2 text-[13px] text-muted">
          <b className="text-ink">Champion Rush:</b> after reaching {championRush} points, a team becomes champion with its
          next {game.winner.label.replace("!", "")}, even if others have more points.
        </p>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="w-8 py-2.5 font-semibold">#</th>
              <th className="font-semibold">Team</th>
              <th className="pl-5 text-right font-semibold">Matches</th>
              <th className="pl-5 text-right font-semibold">
                <WinnerBadge game={game} className="h-5 w-5" />
                <span className="sr-only"> {game.winner.plural}</span>
              </th>
              <th className="pl-5 text-right font-semibold">Finish</th>
              <th className="pl-5 text-right font-semibold">Position</th>
              <th className="pl-5 text-right font-semibold">Total</th>
              <th className="pl-7 font-semibold">Last 5</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.team._id} className="border-t border-line-soft">
                <td className="py-2.5 text-muted">{row.rank}</td>
                <td>
                  <Link
                    href={`/${game.slug}/teams/${row.team._id}`}
                    className="flex items-center gap-2.5 font-semibold hover:text-brand"
                  >
                    <TeamFlag team={row.team} />
                    <TeamLogo team={row.team} size={28} className="bg-ink" />
                    {/* The badge goes under the name when the table is narrow. */}
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      {row.team.name}
                      {row.team._id === championId && (
                        <span className="text-[13px] font-extrabold text-champion">Champion</span>
                      )}
                      {championRush && row.rushReached && !row.rushChampion && (
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-brand">
                          Reached {championRush}
                        </span>
                      )}
                    </span>
                  </Link>
                </td>
                <td className="pl-5 text-right">{row.matches}</td>
                <td className="pl-5 text-right">{row.wins}</td>
                <td className="pl-5 text-right">{row.finishPts}</td>
                <td className="pl-5 text-right">{row.positionPts}</td>
                <td className="pl-5 text-right font-extrabold whitespace-nowrap">
                  {row.penaltyPts > 0 && (
                    <span className="mr-1.5 text-xs font-bold text-live" title="Penalty from the organizer">
                      −{row.penaltyPts}
                    </span>
                  )}
                  {row.totalPts}
                  {row.livePts > 0 && <span className="ml-1 text-xs font-bold text-live">+{row.livePts}</span>}
                </td>
                <td className="pl-7">
                  <LastFive placements={row.lastFive} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasPenalty && (
        <p className="mt-2.5 text-xs text-muted">Red −number = penalty points taken away by the organizer.</p>
      )}
      {liveMatches.length > 0 && (
        <p className="mt-2.5 text-xs text-muted">
          Red +number = points from the live match so far. Matches, wins and Last 5 change when the match finishes.
        </p>
      )}
    </section>
  );
}

// Placements of the last 5 matches, oldest first. 1st place is green.
function LastFive({ placements }) {
  if (placements.length === 0) return <span className="text-muted">–</span>;
  return (
    <span className="flex gap-1">
      {placements.map((place, index) => (
        <span
          key={index}
          title={`${ordinal(place)} place`}
          className={`flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-[11px] font-bold ${
            place === 1
              ? "bg-brand text-white"
              : place <= 5
                ? "bg-brand-soft text-brand-dark"
                : "bg-line-soft text-muted"
          }`}
        >
          {place}
        </span>
      ))}
    </span>
  );
}

// How points are given in this tournament. The table comes from the backend config.
export function PointsLegend({ pointsTable }) {
  const lastWithPoints = pointsTable.findLastIndex((points) => points > 0);
  return (
    <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] sm:px-6">
      <h2 className="mb-2 text-sm font-bold">How points work</h2>
      <p className="text-muted">Finish points: 1 per kill.</p>
      <p className="mt-1 text-muted">
        Position points:{" "}
        {pointsTable
          .slice(0, lastWithPoints + 1)
          .map((points, index) => `${ordinal(index + 1)} ${points}`)
          .join(" · ")}
        {` · ${ordinal(lastWithPoints + 2)}+ 0`}
      </p>
    </section>
  );
}
