"use client";

import { useState } from "react";
import FormField, { dateInputValue, inputClass, primaryButton } from "./FormField";
import TournamentRows, { rowsToInput, rowsToText } from "./TournamentRows";

const TOTALS = [
  { field: "matches", label: "Matches", min: 1 },
  { field: "points", label: "Points", min: 0 },
  { field: "finishes", label: "Finishes", min: 0 },
  { field: "wins", label: "Wins (1st place)", min: 0 },
  { field: "top5", label: "Top 5", min: 0 },
  { field: "avgPlacement", label: "Average placement", min: 1, step: 0.1 },
  { field: "placedMatches", label: "Matches of Top 5 (if not the same)", min: 1, optional: true },
];
const PLAYED = [
  { field: "stages", label: "Stages", maxLength: 200 },
  { field: "matches", label: "Matches", number: true, min: 1, required: true },
  { field: "points", label: "Points", number: true, required: true },
  { field: "finishes", label: "Finishes", number: true, required: true },
  { field: "knocks", label: "Knocks", number: true },
  { field: "wins", label: "Wins", number: true, required: true },
];
const EMPTY_PLAYED = { stages: "", matches: "", points: "", finishes: "", knocks: "", wins: "" };
const RESULTS = [
  { field: "stage", label: "Stage" },
  { field: "placement", label: "Placement", number: true, min: 1 },
  { field: "teamCount", label: "Out of (teams)", number: true, min: 1 },
  { field: "prizePool", label: "Prize pool" },
  { field: "prizeWon", label: "Prize won" },
  { field: "playedAs", label: "Name then", maxLength: 60 },
];
const EMPTY_RESULT = { stage: "Grand Finals", placement: "", teamCount: "16", prizePool: "", prizeWon: "", playedAs: "" };

const toText = (value) => (value === null || value === undefined ? "" : String(value));
const toNumber = (text) => (text === "" ? null : Number(text));

// The team's numbers from matches that are not on the site. onSave gets { totals, played, tournaments }.
export default function TeamStatsEditor({ saved, busy, onSave }) {
  const [totals, setTotals] = useState(() => ({
    until: dateInputValue(saved?.totals?.until),
    ...Object.fromEntries(TOTALS.map(({ field }) => [field, toText(saved?.totals?.[field])])),
  }));
  const [played, setPlayed] = useState(() => rowsToText(saved?.played, PLAYED));
  const [results, setResults] = useState(() => rowsToText(saved?.tournaments, RESULTS));
  // All totals empty = the team has none; otherwise, or with tournaments under Matches, every one is needed.
  const hasTotals = played.length > 0 || Object.values(totals).some((value) => value !== "");

  const changeTotal = (field, value) => setTotals((old) => ({ ...old, [field]: value }));

  function onSubmit(event) {
    event.preventDefault();
    onSave({
      totals: hasTotals
        ? { until: totals.until, ...Object.fromEntries(TOTALS.map(({ field }) => [field, toNumber(totals[field])])) }
        : null,
      played: rowsToInput(played, PLAYED),
      tournaments: rowsToInput(results, RESULTS),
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
        {TOTALS.map(({ field, label, min, step = 1, optional }) => (
          <FormField key={field} label={label}>
            <input
              type="number"
              min={min}
              step={step}
              required={hasTotals && !optional}
              value={totals[field]}
              onChange={(e) => changeTotal(field, e.target.value)}
              className={inputClass}
            />
          </FormField>
        ))}
      </div>

      <h2 className="mt-6 font-bold">Tournaments → Matches</h2>
      <p className="mb-3 text-sm text-muted">
        The team&apos;s numbers per tournament, up to the same day as the overall stats. Later matches on ArenaBuzz are added
        by themselves.
      </p>
      <TournamentRows rows={played} setRows={setPlayed} columns={PLAYED} empty={EMPTY_PLAYED} />

      <h2 className="mt-6 font-bold">Tournaments → Results</h2>
      <p className="mb-3 text-sm text-muted">
        Tournaments on ArenaBuzz are listed by themselves. Add one here only if it is not on the site, or, with exactly
        the same name, to fill in the prize won. A 1st place in a final also shows under Achievements.
        “Name then” is only for a team that had another name in that tournament.
      </p>
      <TournamentRows rows={results} setRows={setResults} columns={RESULTS} empty={EMPTY_RESULT} />

      <button type="submit" disabled={busy} className={`${primaryButton} mt-6`}>
        {busy ? "Saving…" : "Save stats and results"}
      </button>
    </form>
  );
}
