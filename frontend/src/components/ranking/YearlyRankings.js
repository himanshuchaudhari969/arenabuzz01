"use client";

import { useState } from "react";
import RankingBoard from "./RankingBoard";

// A ranking by grand finals (kind: "majors" or "kills", see RankingBoard) with a year filter in the search box (owner's choice). A new year appears with its
// first finished major. years: [{ year, rows }], the newest first.
export default function YearlyRankings({ kind, years, game, list }) {
  const [open, setOpen] = useState(years[0].year);
  const { rows } = years.find((entry) => entry.year === open);
  return (
    <RankingBoard kind={kind} rows={rows} game={game} list={list}>
      <YearFilter years={years.map((entry) => entry.year)} value={open} onChange={setOpen} />
    </RankingBoard>
  );
}

function YearFilter({ years, value, onChange }) {
  return (
    <div className="absolute inset-y-1.5 right-0 border-l border-field-line">
      {/* 16px text on phones: iPhones zoom in on anything smaller. */}
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Year"
        className="h-full w-24 cursor-pointer appearance-none rounded-r-lg bg-transparent pr-8 pl-4 text-base font-bold outline-offset-2 hover:text-brand sm:text-sm"
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 stroke-muted" aria-hidden="true">
        <path d="M5 9l7 7 7-7" />
      </svg>
    </div>
  );
}
