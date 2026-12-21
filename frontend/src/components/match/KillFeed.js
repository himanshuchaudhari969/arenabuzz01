import { formatMatchTime, ordinal } from "@/lib/format";

export default function KillFeed({ events }) {
  return (
    <section className="rounded-card border border-line bg-white px-5 py-4">
      <h2 className="mb-2 text-lg font-bold">Kill feed</h2>
      {events.length === 0 && <p className="text-sm text-muted">No kills yet.</p>}
      <ol>
        {events.map((event) => (
          <li key={event._id} className="flex gap-2.5 border-t border-line-soft py-2 text-[13px]">
            <span className="w-10 shrink-0 text-muted">{formatMatchTime(event.time)}</span>
            <span>
              {event.type === "knock" ? (
                <>
                  <b>{event.killer?.ign ?? "Unknown player"}</b> <span className="text-live">knocked</span>{" "}
                  <b>{event.victim.ign}</b>
                </>
              ) : event.killer ? (
                <>
                  <b>{event.killer.ign}</b> <span className="text-muted">eliminated</span>{" "}
                  <b>{event.victim.ign}</b>
                </>
              ) : (
                <>
                  <b>{event.victim.ign}</b> <span className="text-muted">died in the zone</span>
                </>
              )}
              {event.teamEliminated && (
                <span className="block font-semibold text-live">
                  {event.teamEliminated.team.name} wiped out ({ordinal(event.teamEliminated.placement)})
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
