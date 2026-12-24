"use client";

import { useEffect, useState } from "react";

const CHECK_MS = 1000;
const SLOW_AFTER_MS = 8000;

// Every loading placeholder has aria-busy="true". If one stays on screen too long, a small bar
// says why and offers a reload, so nobody is left looking at grey boxes.
export default function SlowNotice() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    let busySince = null;
    const timer = setInterval(() => {
      // Next.js keeps earlier pages in the DOM, hidden, so only visible placeholders count.
      const isBusy = [...document.querySelectorAll('main [aria-busy="true"]')].some((el) => el.checkVisibility());
      busySince = isBusy ? (busySince ?? Date.now()) : null;
      setIsSlow(isBusy && Date.now() - busySince >= SLOW_AFTER_MS);
    }, CHECK_MS);
    return () => clearInterval(timer);
  }, []);

  if (!isSlow) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-lg flex-wrap items-center gap-3 rounded-card bg-ink px-4 py-3 text-sm text-white shadow-lg">
      <span className="min-w-52 flex-1">This is taking longer than usual. The server may be starting up (up to a minute).</span>
      <button type="button" onClick={() => location.reload()} className="h-10 rounded-lg bg-white px-4 font-bold text-ink hover:bg-brand-soft">
        Reload
      </button>
    </div>
  );
}
