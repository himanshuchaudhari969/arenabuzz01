"use client";

import { useState } from "react";

// The buttons under a player's header. Each one shows its part on the same page.
// tabs: [{ key, label, content }]; the first one is open at the start.
export default function ProfileTabs({ tabs }) {
  const [open, setOpen] = useState(tabs[0].key);
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-4 sm:px-6">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === open}
              onClick={() => setOpen(key)}
              className={`h-[52px] cursor-pointer border-b-[3px] text-[15px] font-bold ${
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
