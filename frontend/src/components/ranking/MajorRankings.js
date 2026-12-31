"use client";

import { useState } from "react";
import RankingBoard from "./RankingBoard";

// The BGMI ranking with a button per year. A new year appears with its first finished major.
// years: [{ year, rows }], the newest first.
export default function MajorRankings({ years, game, list }) {
  const [open, setOpen] = useState(years[0].year);
  const { rows } = years.find(({ year }) => year === open);
  return (
    <RankingBoard kind="majors" rows={rows} game={game} list={list}>
      <div className="flex gap-2" role="group" aria-label="Year">
        {years.map(({ year }) => (
          <button
            key={year}
            type="button"
            aria-pressed={year === open}
            onClick={() => setOpen(year)}
            className={`h-9 cursor-pointer rounded-full border px-5 text-sm font-bold ${
              year === open ? "border-brand bg-brand text-white" : "border-field-line bg-white text-ink-soft hover:border-ink"
            }`}
          >
            {year}
          </button>
        ))}
      </div>
    </RankingBoard>
  );
}
