"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDismiss } from "@/lib/useDismiss";

const ICONS = {
  teams: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.1.8 3.5 2.8 3.5 5.5",
  player: "M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5",
};
const MENU_WIDTH = 184;

// A menu item that opens a small list of pages, e.g. Rankings: Teams / Players.
// The menu row scrolls sideways on phones and would cut the list off, so the list is placed on the
// screen itself (fixed), and follows its button when something scrolls.
export default function NavMenu({ section, game, isActive }) {
  const [place, setPlace] = useState(null); // { top, left } while open
  const close = useCallback(() => setPlace(null), []);

  const button = useRef(null);
  const isOpen = place !== null;
  const box = useDismiss(isOpen, close);

  const putUnderButton = useCallback(() => {
    const at = button.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(at.left, document.documentElement.clientWidth - MENU_WIDTH - 8));
    setPlace({ top: at.bottom, left });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("scroll", putUnderButton, { capture: true, passive: true });
    window.addEventListener("resize", putUnderButton);
    return () => {
      window.removeEventListener("scroll", putUnderButton, { capture: true });
      window.removeEventListener("resize", putUnderButton);
    };
  }, [isOpen, putUnderButton]);

  return (
    <div ref={box} className="shrink-0">
      <button
        ref={button}
        type="button"
        onClick={isOpen ? close : putUnderButton}
        aria-expanded={isOpen}
        className={`flex items-center gap-1.5 border-b-[3px] pt-3.5 pb-[11px] text-white ${
          isActive || isOpen ? "border-white" : "border-transparent hover:border-white/50"
        }`}
      >
        {section.label}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={`stroke-current ${isOpen ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
      {isOpen && (
        <div
          style={{ ...place, width: MENU_WIDTH }}
          className="fixed z-50 overflow-hidden rounded-b-lg border-t-2 border-brand bg-night py-1 shadow-lg"
        >
          {section.items.map((item) => (
            <Link
              key={item.path}
              href={`/${game}${item.path}`}
              onClick={close}
              className="flex items-center gap-3 px-4 py-3 text-[15px] font-semibold text-night-muted hover:bg-night-hover hover:text-white"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 stroke-current" aria-hidden="true">
                <path d={ICONS[item.icon]} />
              </svg>
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
