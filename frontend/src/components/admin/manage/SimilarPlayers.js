import Link from "next/link";
import { secondaryButton } from "./FormField";

// Players already on the site with a name like one of these IGNs.
export const findSimilar = async (request, game, igns) =>
  (await request(`/admin/similar-players?game=${game}&igns=${encodeURIComponent(igns.join(","))}`)).players;

// Shown before a new player is saved, so nobody gets a second profile.
export default function SimilarPlayers({ players, note, actionLabel, onAction, busy }) {
  return (
    <section role="alert" className="rounded-card border border-brand bg-white p-5">
      <h2 className="font-bold">Already on the site?</h2>
      <p className="mb-3 text-sm text-muted">{note}</p>
      <ul>
        {players.map((player) => (
          <li key={player._id} className="flex flex-wrap items-center gap-3 border-t border-line-soft py-2">
            <span className="flex-1 text-sm">
              <Link href={`/admin/players/${player._id}`} target="_blank" className="font-bold hover:text-brand">
                {player.ign}
              </Link>{" "}
              <span className="text-muted">({player.team ?? "No current team"})</span>
            </span>
            {onAction && (
              <button type="button" disabled={busy} onClick={() => onAction(player)} className={secondaryButton}>
                {actionLabel}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
