import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { formatDate } from "@/lib/format";

// The team's players now. The joining date is shown only when it is known.
export default function TeamRoster({ game, players }) {
  if (players.length === 0) return <p className="py-3 text-[15px] text-muted">No players listed.</p>;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
      {players.map((player) => (
        <li key={player._id}>
          <Link
            href={`/${game.slug}/players/${player._id}`}
            className="flex items-center gap-3 rounded-[10px] border border-field-line px-3 py-2.5 hover:border-brand"
          >
            <Avatar name={player.ign} photo={player.photo} size={48} />
            <span className="min-w-0">
              <span className="block text-[15px] font-bold break-words">{player.ign}</span>
              <span className="block text-[13px] text-muted">
                {player.role}
                {player.since && `, since ${formatDate(player.since)}`}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
