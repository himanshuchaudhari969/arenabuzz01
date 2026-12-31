import { formatMonthYear } from "@/lib/format";

// Only the finals the team has won (owner's choice).
export default function TeamTitles({ titles }) {
  if (titles.length === 0) return <p className="py-3 text-[15px] text-muted">No titles yet.</p>;
  return (
    <ul>
      {titles.map(({ event, date }) => (
        <li key={`${event}-${date}`} className="flex items-center gap-3 border-t border-line-soft py-3 first:border-t-0">
          <span aria-hidden="true" className="text-2xl">🏆</span>
          <span>
            <span className="block text-[15px] font-bold">{event}</span>
            <span className="block text-[13px] text-muted">
              <span className="font-bold text-champion">Champion</span>
              {date && ` · ${formatMonthYear(date)}`}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
