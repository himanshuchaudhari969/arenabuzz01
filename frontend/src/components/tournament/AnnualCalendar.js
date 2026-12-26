"use client";

import { useCallback, useState } from "react";
import { calendarsOf } from "@/lib/calendars";
import { useDismiss } from "@/lib/useDismiss";

const iconLink = "flex h-11 w-11 items-center justify-center rounded-lg text-brand hover:bg-brand-soft";

// "Annual calendar" button. Opens a small list with one PDF per year: an eye to view it, an arrow to download it.
export default function AnnualCalendar({ gameSlug }) {
  const [open, setOpen] = useState(false);
  const box = useDismiss(open, useCallback(() => setOpen(false), []));
  const calendars = calendarsOf(gameSlug);
  if (calendars.length === 0) return null;

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="annual-calendar"
        className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold hover:border-brand hover:text-brand"
      >
        <Icon>
          <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
        </Icon>
        Annual calendar
      </button>
      {open && (
        <ul
          id="annual-calendar"
          className="absolute top-12 right-0 z-40 w-48 divide-y divide-line rounded-card border border-line bg-white shadow-lg"
        >
          {calendars.map(({ year, file }) => (
            <li key={year} className="flex items-center py-1 pr-1 pl-4">
              <span className="grow font-bold">{year}</span>
              <a href={file} target="_blank" rel="noopener" aria-label={`View ${year} calendar`} title="View" className={iconLink}>
                <Icon>
                  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                </Icon>
              </a>
              <a href={file} download aria-label={`Download ${year} calendar`} title="Download" className={iconLink}>
                <Icon>
                  <path d="M12 4v11M7 11l5 5 5-5M4 20h16" />
                </Icon>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Icon({ children }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="stroke-current"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
