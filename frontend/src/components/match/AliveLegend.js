import { legendStatuses, statusLegend } from "@/lib/playerStatus";
import { BAR_COLOR } from "./AliveBars";

// What the bar colours mean. Shown under live tables. "Can recall" (Free Fire: "Can revive")
// only when Recall is on.
export default function AliveLegend({ gameCode, recallEnabled = false }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Bar colours">
      {legendStatuses(recallEnabled).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`h-3.5 w-[6px] ${BAR_COLOR[status]}`} aria-hidden="true" />
          {statusLegend(status, gameCode)}
        </li>
      ))}
    </ul>
  );
}
