import { STATUSES, STATUS_LEGEND } from "@/lib/playerStatus";
import { BAR_COLOR } from "./AliveBars";

// What the four bar colours mean. Shown under live tables.
export default function AliveLegend() {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Bar colours">
      {STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`h-3 w-[5px] rounded-[2px] ${BAR_COLOR[status]}`} aria-hidden="true" />
          {STATUS_LEGEND[status]}
        </li>
      ))}
    </ul>
  );
}
