"use client";

import { useState } from "react";

// The buttons under a player's or team's header. Each one shows its part on the same page.
// On phones five buttons are as wide as their words, so long labels take two lines.
const COLUMNS = { 3: "grid-cols-3 gap-2", 5: "grid-cols-[repeat(5,auto)] gap-1.5 sm:grid-cols-5 sm:gap-2" };

// tabs: [{ key, label, content }]; the first one is open at the start.
export default function ProfileTabs({ tabs }) {
  const [open, setOpen] = useState(tabs[0].key);
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className={`mx-auto grid max-w-6xl px-4 sm:px-6 ${COLUMNS[tabs.length]}`}>
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === open}
              onClick={() => setOpen(key)}
              className={`h-[52px] cursor-pointer border-b-[3px] leading-tight font-bold ${tabs.length > 3 ? "text-[13px] sm:text-[15px]" : "text-[15px]"} ${
                key === open ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-2 pt-4 pb-10 sm:px-6">
        {tabs.map(({ key, label, content }) => (
          <section
            key={key}
            aria-label={label}
            hidden={key !== open}
            className="rounded-card border border-line bg-white px-3 py-4 sm:px-5"
          >
            {content}
          </section>
        ))}
      </div>
    </>
  );
}
