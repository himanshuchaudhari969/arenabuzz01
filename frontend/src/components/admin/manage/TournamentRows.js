"use client";

import FormField, { inputClass, secondaryButton } from "./FormField";

const toText = (value) => (value === null || value === undefined ? "" : String(value));
const toNumber = (text) => (text === "" ? null : Number(text));

// Saved rows as text for the inputs, and back. columns: [{ field, label, number?, min?, required? }]
export const rowsToText = (rows = [], columns) =>
  rows.map((row, index) => ({
    key: index,
    name: row.name,
    ...Object.fromEntries(columns.map(({ field }) => [field, toText(row[field])])),
  }));
export const rowsToInput = (rows, columns) =>
  rows.map((row) => ({
    name: row.name,
    ...Object.fromEntries(columns.map(({ field, number }) => [field, number ? toNumber(row[field]) : row[field]])),
  }));

// A list of tournaments, each with its name and the inputs in `columns`. `empty` is a new row.
export default function TournamentRows({ rows, setRows, columns, empty }) {
  const change = (key, values) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...values } : row)));
  const addRow = () =>
    setRows((all) => [...all, { name: "", ...empty, key: Math.max(-1, ...all.map((row) => row.key)) + 1 }]);

  return (
    <>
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {columns.map(({ field, label, number, min = 0, required = false, maxLength = 40 }) => (
                <FormField key={field} label={label}>
                  <input
                    {...(number ? { type: "number", min, step: 1 } : { maxLength })}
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
      <button type="button" onClick={addRow} className={`${secondaryButton} mt-3`}>
        Add tournament
      </button>
    </>
  );
}
