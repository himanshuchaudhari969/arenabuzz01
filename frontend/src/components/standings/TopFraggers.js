import Link from "next/link";
import Avatar from "@/components/ui/Avatar";

export default function TopFraggers({ players, game }) {
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Top fraggers</h2>
        {players.length > 0 && (
          <Link href={`/${game.slug}/players`} className="text-[13px] font-semibold text-brand">
            Full list
          </Link>
        )}
      </div>
      {players.length === 0 && <p className="text-sm text-muted">No player stats yet.</p>}
      {players.map((row) => (
        <Link
          key={row.player._id}
          href={`/${game.slug}/players/${row.player._id}`}
          className="flex items-center gap-3 border-t border-line-soft py-2 text-ink hover:text-brand"
        >
          <Avatar name={row.player.ign} photo={row.player.photo} />
          <span className="flex-1">
            <span className="block text-sm font-semibold">{row.player.ign}</span>
            <span className="block text-xs text-muted">{row.team?.name}</span>
          </span>
          <span className="text-base font-extrabold">
            {row.kills}
            <span className="text-[11px] font-medium text-muted"> kills</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
