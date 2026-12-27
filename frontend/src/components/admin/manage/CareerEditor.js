"use client";

import { useState } from "react";
import { teamHistory } from "@/lib/career";
import { dateInputValue, inputClass, primaryButton, secondaryButton } from "./FormField";

// The player's team history: the date of joining the current team, and old teams with both dates.
// Moving to another team is done with Transfer. onSave gets [{ teamId, from, to }].
export default function CareerEditor({ player, teams, busy, onSave }) {
  const [rows, setRows] = useState(() =>
    teamHistory(player.careerHistory).map((entry, index) => ({
      key: index,
      team: entry.team,
      teamId: entry.team._id,
      from: dateInputValue(entry.from),
      to: dateInputValue(entry.to),
      current: !entry.to,
    })),
  );
  const change = (key, values) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...values } : row)));
  const addRow = () =>
    setRows((all) => [
      ...all,
      { key: Math.max(-1, ...all.map((row) => row.key)) + 1, team: null, teamId: "", from: "", to: "", current: false },
    ]);

  function onSubmit(event) {
    event.preventDefault();
    onSave(rows.map(({ teamId, from, to }) => ({ teamId, from: from || null, to: to || null })));
  }

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-line bg-white p-5">
      <h2 className="font-bold">Team history</h2>
      <p className="mb-3 text-sm text-muted">
        Fill in when the player joined the current team, and add old teams. Without a joining date the site shows only
        &quot;Current&quot;.
      </p>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => {
          // A saved team stays selectable, also when it is archived and not in the list.
          const options = row.team && !teams?.some((t) => t._id === row.team._id) ? [row.team, ...(teams ?? [])] : teams ?? [];
          return (
            <li key={row.key} className="flex flex-wrap items-end gap-3 border-t border-line-soft pt-3">
              <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">
                <span className="font-semibold">{row.current ? "Current team" : "Old team"}</span>
                <select
                  value={row.teamId}
                  required
                  disabled={row.current}
                  onChange={(e) => change(row.key, { teamId: e.target.value })}
                  className={inputClass}
                >
                  <option value="">Choose a team</option>
                  {options.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-semibold">Joined</span>
                <input
                  type="date"
                  value={row.from}
                  required={!row.current}
                  onChange={(e) => change(row.key, { from: e.target.value })}
                  className={inputClass}
                />
              </label>
              {!row.current && (
                <>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="font-semibold">Left</span>
                    <input
                      type="date"
                      value={row.to}
                      required
                      onChange={(e) => change(row.key, { to: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setRows((all) => all.filter((other) => other.key !== row.key))}
                    className={secondaryButton}
                  >
                    Remove
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save team history"}
        </button>
        <button type="button" onClick={addRow} className={secondaryButton}>
          Add old team
        </button>
      </div>
    </form>
  );
}
