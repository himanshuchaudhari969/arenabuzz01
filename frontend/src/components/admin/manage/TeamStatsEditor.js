"use client";

import { useState } from "react";
import FormField, { dateInputValue, inputClass, primaryButton, secondaryButton } from "./FormField";

const TOTALS = [
  { field: "matches", label: "Matches", min: 1 },
  { field: "points", label: "Points", min: 0 },
  { field: "finishes", label: "Finishes", min: 0 },
  { field: "wins", label: "Wins (1st place)", min: 0 },
  { field: "top5", label: "Top 5", min: 0 },
  { field: "avgPlacement", label: "Average placement", min: 1, step: 0.1 },
];
const COLUMNS = [
  { field: "stage", label: "Stage" },
  { field: "placement", label: "Placement", number: true },
  { field: "teamCount", label: "Out of (teams)", number: true },
  { field: "prizePool", label: "Prize pool" },
  { field: "prizeWon", label: "Prize won" },
];
const EMPTY = { name: "", stage: "Grand Finals", placement: "", teamCount: "16", prizePool: "", prizeWon: "" };

const toText = (value) => (value === null || value === undefined ? "" : String(value));
const toNumber = (text) => (text === "" ? null : Number(text));

// The team's numbers from matches that are not on the site. onSave gets { totals, tournaments }.
export default function TeamStatsEditor({ saved, busy, onSave }) {
  const [totals, setTotals] = useState(() => ({
    until: dateInputValue(saved?.totals?.until),
    ...Object.fromEntries(TOTALS.map(({ field }) => [field, toText(saved?.totals?.[field])])),
  }));
  const [rows, setRows] = useState(() =>
    (saved?.tournaments ?? []).map((row, index) => ({
      key: index,
      name: row.name,
      ...Object.fromEntries(COLUMNS.map(({ field }) => [field, toText(row[field])])),
    })),
  );
  // All totals empty = the team has none; otherwise every one is needed.
  const hasTotals = Object.values(totals).some((value) => value !== "");

  const changeTotal = (field, value) => setTotals((old) => ({ ...old, [field]: value }));
  const change = (key, values) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...values } : row)));
  const addRow = () => setRows((all) => [...all, { ...EMPTY, key: Math.max(-1, ...all.map((row) => row.key)) + 1 }]);

  function onSubmit(event) {
    event.preventDefault();
    onSave({
      totals: hasTotals
        ? { until: totals.until, ...Object.fromEntries(TOTALS.map(({ field }) => [field, toNumber(totals[field])])) }
        : null,
      tournaments: rows.map(({ key, ...row }) => ({
        ...row,
        placement: toNumber(row.placement),
        teamCount: toNumber(row.teamCount),
      })),
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-line bg-white p-5">
      <h2 className="font-bold">Overall stats</h2>
      <p className="mb-3 text-sm text-muted">
        The totals up to a day. Matches on ArenaBuzz after that day are added by themselves. Leave everything empty to
        count only the matches on ArenaBuzz.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FormField label="Totals up to">
          <input
            type="date"
            required={hasTotals}
            value={totals.until}
            onChange={(e) => changeTotal("until", e.target.value)}
            className={inputClass}
          />
        </FormField>
        {TOTALS.map(({ field, label, min, step = 1 }) => (
          <FormField key={field} label={label}>
            <input
              type="number"
              min={min}
              step={step}
              required={hasTotals}
              value={totals[field]}
              onChange={(e) => changeTotal(field, e.target.value)}
              className={inputClass}
            />
          </FormField>
        ))}
      </div>

      <h2 className="mt-6 font-bold">Tournament results</h2>
      <p className="mb-3 text-sm text-muted">
        Tournaments on ArenaBuzz are listed by themselves. Add one here only if it is not on the site, or, with exactly
        the same name, to fill in the prize won. A 1st place in a final also shows under Achievements.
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {COLUMNS.map(({ field, label, number }) => (
                <FormField key={field} label={label}>
                  <input
                    {...(number ? { type: "number", min: 1, step: 1 } : { maxLength: 40 })}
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
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save stats and results"}
        </button>
        <button type="button" onClick={addRow} className={secondaryButton}>
          Add tournament
        </button>
      </div>
    </form>
  );
}
