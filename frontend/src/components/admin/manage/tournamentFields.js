import { inputClass, secondaryButton } from "./FormField";

// Pieces shared by the new-tournament form and the tournament's Details section.

export const DEFAULT_POINTS = "10, 6, 5, 4, 3, 2, 1, 1";
export const DEFAULT_STAGES = ["League Stage", "Semi Finals", "Grand Finals"];

let nextKey = 0;
export const stageRow = (stage = {}) => ({ key: `s${nextKey++}`, _id: stage._id, name: stage.name ?? "" });

// "10, 6, 5" → [10, 6, 5]. The backend checks the numbers.
export const parsePoints = (text) =>
  String(text)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map(Number);

// Stage rows for the API: [{ _id?, name }] in the order shown.
export const stagesForApi = (rows) => rows.map((row) => (row._id ? { _id: row._id, name: row.name } : { name: row.name }));

// Stages as rows that can be renamed, moved up or down, added and removed.
export function StageRows({ rows, onChange }) {
  function move(index, step) {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    next.splice(index + step, 0, row);
    onChange(next);
  }
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <div key={row.key} className="flex gap-2">
          <span className="flex h-11 w-8 items-center justify-center text-sm font-bold text-muted">{i + 1}</span>
          <input
            value={row.name}
            onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, name: e.target.value } : r)))}
            aria-label={`Stage ${i + 1} name`}
            required
            maxLength={40}
            className={inputClass}
          />
          <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move stage ${i + 1} up`} className={secondaryButton}>
            ↑
          </button>
          <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move stage ${i + 1} down`} className={secondaryButton}>
            ↓
          </button>
          <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== row.key))} disabled={rows.length === 1} aria-label={`Remove stage ${i + 1}`} className={secondaryButton}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, stageRow()])} className={`self-start ${secondaryButton}`}>
        + Add stage
      </button>
    </div>
  );
}

export function StatusBadge({ status }) {
  const style = {
    upcoming: "bg-[#EEF1EF] text-muted",
    ongoing: "bg-brand text-white",
    completed: "bg-ink text-white",
  }[status];
  return <span className={`rounded px-2 py-0.5 text-xs font-bold capitalize ${style}`}>{status}</span>;
}
