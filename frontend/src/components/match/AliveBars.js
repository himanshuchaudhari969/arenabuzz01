import { barStatuses } from "@/lib/playerStatus";

// One upright bar per player, like a broadcast overlay.
// Green = alive, red = knocked, dark grey = can be recalled, light grey = eliminated.
export const BAR_COLOR = {
  alive: "bg-brand",
  knocked: "bg-live",
  down: "bg-down",
  out: "bg-field-line",
};

const SPOKEN = { alive: "alive", knocked: "knocked", down: "can be recalled", out: "eliminated" };

export default function AliveBars({ players }) {
  const statuses = barStatuses(players);
  const label = Object.keys(SPOKEN)
    .map((status) => [status, statuses.filter((s) => s === status).length])
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${SPOKEN[status]}`)
    .join(", ");

  return (
    <div role="img" aria-label={label} className="flex items-center gap-[3px]">
      {statuses.map((status, index) => (
        <span key={index} className={`h-[18px] w-[5px] rounded-[2px] ${BAR_COLOR[status]}`} />
      ))}
    </div>
  );
}
