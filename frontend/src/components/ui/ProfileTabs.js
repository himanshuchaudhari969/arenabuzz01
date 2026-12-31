"use client";

import { useState } from "react";

// The buttons under a player's or team's header. Each one shows its part on the same page.
// Three buttons share the width. On phones five stand well apart in one row that scrolls sideways (owner's choice).
const ROW = {
  3: "grid grid-cols-3 gap-2",
  5: "flex gap-10 overflow-x-auto [scrollbar-width:none] sm:grid sm:grid-cols-5 sm:gap-2",
};

// tabs: [{ key, label, content }]; the first one is open at the start.
export default function ProfileTabs({ tabs }) {
  const [open, setOpen] = useState(tabs[0].key);
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className={`mx-auto max-w-6xl px-4 sm:px-6 ${ROW[tabs.length]}`}>
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === open}
              onClick={(event) => {
                setOpen(key);
                event.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
              }}
              className={`h-[52px] shrink-0 cursor-pointer border-b-[3px] text-[15px] font-bold whitespace-nowrap ${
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
