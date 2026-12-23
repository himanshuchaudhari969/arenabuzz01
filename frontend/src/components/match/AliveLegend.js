import { STATUS_LEGEND, legendStatuses } from "@/lib/playerStatus";
import { BAR_COLOR } from "./AliveBars";

// What the bar colours mean. Shown under live tables. "Can recall" only when Recall is on.
export default function AliveLegend({ recallEnabled = false }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Bar colours">
      {legendStatuses(recallEnabled).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`h-3.5 w-[6px] ${BAR_COLOR[status]}`} aria-hidden="true" />
          {STATUS_LEGEND[status]}
        </li>
      ))}
    </ul>
  );
}
