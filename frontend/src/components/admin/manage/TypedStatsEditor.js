"use client";

import { useState } from "react";
import FormField, { inputClass, primaryButton, secondaryButton } from "./FormField";

const COLUMNS = [
  { field: "matches", label: "Matches", min: 1, required: true },
  { field: "kills", label: "Finishes", min: 0, required: true },
  { field: "knocks", label: "Knocks", min: 0, required: false },
  { field: "deaths", label: "Deaths", min: 0, required: true },
  { field: "mvps", label: "MVP", min: 0, required: false },
];
const EMPTY = { name: "", matches: "", kills: "", knocks: "", deaths: "", mvps: "" };

const toText = (value) => (value === null || value === undefined ? "" : String(value));
const toNumber = (text) => (text === "" ? null : Number(text));

// The player's numbers in tournaments whose matches are not on the site. The site adds them to the Overall
// strip and the Career table. onSave gets { tournaments, bestKills, bestKnocks }.
export default function TypedStatsEditor({ saved, busy, onSave }) {
  const [rows, setRows] = useState(() =>
    (saved?.tournaments ?? []).map((row, index) => ({
      key: index,
      name: row.name,
      ...Object.fromEntries(COLUMNS.map(({ field }) => [field, toText(row[field])])),
    })),
  );
  const [best, setBest] = useState({ kills: toText(saved?.bestKills), knocks: toText(saved?.bestKnocks) });

  const change = (key, values) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...values } : row)));
  const addRow = () => setRows((all) => [...all, { ...EMPTY, key: Math.max(-1, ...all.map((row) => row.key)) + 1 }]);

  function onSubmit(event) {
    event.preventDefault();
    onSave({
      tournaments: rows.map((row) => ({
        name: row.name,
        ...Object.fromEntries(COLUMNS.map(({ field }) => [field, toNumber(row[field])])),
      })),
      bestKills: toNumber(best.kills),
      bestKnocks: toNumber(best.knocks),
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-line bg-white p-5">
      <h2 className="font-bold">Career stats</h2>
      <p className="mb-3 text-sm text-muted">
        Only for matches that are not on ArenaBuzz; matches run here are added by themselves. Totals and averages are
        calculated.
      </p>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-col gap-3 border-t border-line-soft pt-3">
            <FormField label="Tournament">
              <input
                value={row.name}
                required
                maxLength={80}
                onChange={(e) => change(row.key, { name: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {COLUMNS.map(({ field, label, min, required }) => (
                <FormField key={field} label={label}>
                  <input
                    type="number"
                    min={min}
                    step={1}
                    required={required}
                    value={row[field]}
                    onChange={(e) => change(row.key, { [field]: e.target.value })}
                    className={inputClass}
                  />
                </FormField>
              ))}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setRows((all) => all.filter((other) => other.key !== row.key))}
                className={secondaryButton}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-3">
        {[
          ["kills", "Career best: finishes"],
          ["knocks", "Career best: knocks"],
        ].map(([field, label]) => (
          <FormField key={field} label={label}>
            <input
              type="number"
              min={0}
              step={1}
              value={best[field]}
              onChange={(e) => setBest((old) => ({ ...old, [field]: e.target.value }))}
              className={inputClass}
            />
          </FormField>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save career stats"}
        </button>
        <button type="button" onClick={addRow} className={secondaryButton}>
          Add tournament
        </button>
      </div>
    </form>
  );
}
