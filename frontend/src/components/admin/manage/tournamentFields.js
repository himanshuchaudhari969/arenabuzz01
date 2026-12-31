import { inputClass, secondaryButton } from "./FormField";

// Pieces shared by the new-tournament form and the tournament's Details section.

export const DEFAULT_POINTS = {
  BGMI: "10, 6, 5, 4, 3, 2, 1, 1",
  FREE_FIRE: "12, 9, 8, 7, 6, 5, 4, 3, 2, 1",
};
export const DEFAULT_STAGES = ["League Stage", "Semi Finals", "Grand Finals"];

let nextKey = 0;
const dayRow = (day = {}) => ({ key: `d${nextKey++}`, _id: day._id, name: day.name ?? "" });
export const stageRow = (stage = {}) => ({
  key: `s${nextKey++}`,
  _id: stage._id,
  name: stage.name ?? "",
  championRush: stage.championRush ?? "",
  days: [...(stage.days ?? [])].sort((a, b) => a.order - b.order).map(dayRow),
});

// "10, 6, 5" → [10, 6, 5]. The backend checks the numbers.
export const parsePoints = (text) =>
  String(text)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map(Number);

// Stage rows for the API: [{ _id?, name, days: [{ _id?, name }], championRush }] in the order shown.
const rowForApi = (row) => (row._id ? { _id: row._id, name: row.name } : { name: row.name });
export const stagesForApi = (rows) => rows.map((row) => ({
    ...rowForApi(row),
    days: row.days.map(rowForApi),
    championRush: row.championRush === "" ? null : Number(row.championRush),
  }));

// Stages as rows that can be renamed, moved up or down, added and removed. Each can be split into days.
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
        <div key={row.key} className="flex flex-col gap-2">
          <div className="flex gap-2">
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
          <DayRows
            stageName={row.name || `stage ${i + 1}`}
            days={row.days}
            onChange={(days) => onChange(rows.map((r) => (r.key === row.key ? { ...r, days } : r)))}
          />
          <label className="ml-10 flex flex-wrap items-center gap-2 pb-2 text-sm text-muted">
            Champion Rush points
            <input
              type="number"
              min="1"
              max="1000"
              value={row.championRush}
              onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, championRush: e.target.value } : r)))}
              placeholder="off"
              className="h-10 w-20 rounded-lg border border-field-line px-2"
            />
            A team with this many points wins the stage with its next match win.
          </label>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, stageRow()])} className={`self-start ${secondaryButton}`}>
        + Add stage
      </button>
    </div>
  );
}

// The days of one stage, under its name: "Day 1", "Day 2"… Their points add up in the stage's overall table.
function DayRows({ stageName, days, onChange }) {
  function addDay() {
    const names = new Set(days.map((day) => day.name.trim().toLowerCase()));
    let number = days.length + 1;
    while (names.has(`day ${number}`)) number++;
    onChange([...days, dayRow({ name: `Day ${number}` })]);
  }
  return (
    <div className="ml-10 flex flex-wrap items-center gap-2 pb-2">
      {days.map((day) => (
        <span key={day.key} className="flex h-10 items-center rounded-lg border border-field-line bg-page pl-3">
          <input
            value={day.name}
            onChange={(e) => onChange(days.map((d) => (d.key === day.key ? { ...d, name: e.target.value } : d)))}
            aria-label={`Day name in ${stageName}`}
            required
            maxLength={40}
            className="w-28 bg-transparent text-sm font-semibold outline-none"
          />
          <button
            type="button"
            onClick={() => onChange(days.filter((d) => d.key !== day.key))}
            aria-label={`Remove ${day.name} from ${stageName}`}
            className="h-10 px-3 text-sm text-muted hover:text-live"
          >
            ✕
          </button>
        </span>
      ))}
      <button type="button" onClick={addDay} aria-label={`Add a day to ${stageName}`} className="h-10 px-2 text-sm font-semibold text-brand">
        + Add day
      </button>
    </div>
  );
}

// Whether the tournament's matches count in the PUBG Global player ranking. BGMI only: Free Fire has none.
export function GlobalRankingField({ defaultChecked = false }) {
  return (
    <label className="flex items-start gap-3 text-sm sm:col-span-2">
      <input name="globalRanking" type="checkbox" defaultChecked={defaultChecked} className="mt-0.5 h-5 w-5 accent-brand" />
      <span>
        <span className="block font-semibold">Count in PUBG Global player ranking</span>
        <span className="block text-xs text-muted">
          Only for major international events: PMGC, PMWC, PMGO, BMIC. The BGMI player ranking counts every tournament. The
          team rankings do not use this.
        </span>
      </span>
    </label>
  );
}

export function StatusBadge({ status }) {
  const style = {
    upcoming: "bg-line-soft text-muted",
    ongoing: "bg-brand text-white",
    completed: "bg-ink text-white",
  }[status];
  return <span className={`rounded px-2 py-0.5 text-xs font-bold capitalize ${style}`}>{status}</span>;
}
