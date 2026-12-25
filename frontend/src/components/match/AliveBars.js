import { barStatuses, recallWords } from "@/lib/playerStatus";

// One upright bar per player, like a broadcast overlay.
// Green = alive, red = knocked, dark grey = can be recalled, light grey = eliminated.
export const BAR_COLOR = {
  alive: "bg-brand",
  knocked: "bg-live",
  down: "bg-down",
  out: "bg-field-line",
};

export default function AliveBars({ players, gameCode }) {
  const statuses = barStatuses(players);
  const spoken = {
    alive: "alive",
    knocked: "knocked",
    down: `can be ${recallWords(gameCode).done}`,
    out: "eliminated",
  };
  const label = Object.keys(spoken)
    .map((status) => [status, statuses.filter((s) => s === status).length])
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${spoken[status]}`)
    .join(", ");

  return (
    <div role="img" aria-label={label} className="flex items-center gap-[3px]">
      {statuses.map((status, index) => (
        <span key={index} className={`h-[22px] w-[7px] ${BAR_COLOR[status]}`} />
      ))}
    </div>
  );
}
