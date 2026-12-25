"use client";

import { useEffect, useRef, useState } from "react";

// One line of tabs that never wraps: what does not fit scrolls sideways.
// The open tab (aria-current) is always scrolled into view. activeKey = which one it is.
// A faded edge shows that there is more. With a mouse, arrows scroll the row; on a phone, swipe.
export default function ScrollRow({ activeKey, children }) {
  const rowRef = useRef(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const row = rowRef.current;
    const update = () => {
      const left = row.scrollLeft > 4;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      setMore((old) => (old.left === left && old.right === right ? old : { left, right }));
    };
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update); // also runs once at the start
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    const tab = row.querySelector("[aria-current]");
    if (tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [activeKey]);

  const scroll = (direction) =>
    rowRef.current.scrollBy({ left: direction * rowRef.current.clientWidth * 0.7, behavior: "smooth" });

  return (
    <div className="relative">
      <div
        ref={rowRef}
        className="relative flex scroll-px-12 gap-1.5 overflow-x-auto p-0.5 whitespace-nowrap [scrollbar-width:none]"
      >
        {children}
      </div>
      {more.left && <Edge side="left" onClick={() => scroll(-1)} />}
      {more.right && <Edge side="right" onClick={() => scroll(1)} />}
    </div>
  );
}

// Hidden from screen readers and the Tab key: those move through the tabs themselves, which scrolls the row.
function Edge({ side, onClick }) {
  const isLeft = side === "left";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 flex w-16 items-center from-page from-45% to-transparent ${
        isLeft ? "left-0 justify-start bg-linear-to-r" : "right-0 justify-end bg-linear-to-l"
      }`}
    >
      <button
        type="button"
        tabIndex={-1}
        onClick={onClick}
        className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-field-line bg-white text-ink hover:border-brand hover:text-brand pointer-coarse:hidden"
      >
        <svg viewBox="0 0 16 16" className={`h-4 w-4 ${isLeft ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
      </button>
    </div>
  );
}
