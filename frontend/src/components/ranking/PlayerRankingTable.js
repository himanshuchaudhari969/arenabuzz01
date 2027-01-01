import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import ShortLabel from "@/components/ui/ShortLabel";
import TeamFlag from "@/components/ui/TeamFlag";

const number = "pl-1.5 text-right sm:pl-6";

// Player ranking of one game (from GET /rankings/players). No teams here: players change them often
// (owner's choice). Only players with a profile on the site are links. Fits a phone without scrolling.
// showFlags: the flag of the player's own country before the photo, not the team's (world ranking only).
export default function PlayerRankingTable({ rows, game, showFlags }) {
  return (
    <section className="overflow-x-auto rounded-card border border-line bg-white px-2.5 py-2 sm:px-6">
      <table className="w-full border-collapse text-[13px] sm:text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="w-11 py-2.5 font-semibold sm:w-14">Rank</th>
            <th className="font-semibold">Player</th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="M" full="Matches" />
            </th>
            <th className={`${number} font-semibold`}>
              <ShortLabel short="Fin" full="Finishes" />
            </th>
            <th className={`${number} font-semibold`}>K/D</th>
            <th className={`${number} font-semibold`}>MVP</th>
            <th className={`${number} font-semibold`}>Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rank} className="border-t border-line-soft">
              <td className="py-2.5 text-sm font-medium sm:text-[15px]">{row.rank}</td>
              <td>
                <PlayerName row={row} game={game} showFlag={showFlags} />
              </td>
              <td className={number}>{row.matches}</td>
              <td className={number}>{row.finishes}</td>
              <td className={number}>{row.kd.toFixed(2)}</td>
              <td className={number}>{row.mvps}</td>
              <td className={`${number} text-[15px] font-extrabold sm:text-base`}>{row.score.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function PlayerName({ row, game, showFlag }) {
  const className = "flex items-center gap-1.5 font-semibold sm:gap-3";
  const content = (
    <>
      {showFlag && (
        // The same width without a flag, so the photos stay in one line.
        <span className="w-4 shrink-0 sm:w-[18px]">
          <TeamFlag team={{ country: row.player?.nationality }} />
        </span>
      )}
      <Avatar name={row.name} photo={row.player?.photo} size={32} />
      {row.name}
    </>
  );
  if (!row.player) return <span className={className}>{content}</span>;
  return (
    <Link href={`/${game.slug}/players/${row.player._id}`} className={`${className} hover:text-brand`}>
      {content}
    </Link>
  );
}
