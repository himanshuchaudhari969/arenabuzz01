"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INFO_PAGES } from "@/lib/infoPages";

const LINKS = INFO_PAGES.map((p) => ({ href: `/info/${p.slug}`, title: p.title }));

// The ☰ button at the top left. Opens a small menu with the site's info pages.
// The admin login is not linked anywhere on the site (owner's choice): open /admin by hand.
// Closes on a link click, Escape, or a click outside.
export default function SiteMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onClick = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-page"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-ink" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav
          id="site-menu"
          aria-label="Site menu"
          className="absolute top-12 left-0 z-50 w-60 overflow-hidden rounded-card border border-line bg-white py-1 shadow-lg"
        >
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block px-4 py-3 text-sm font-semibold text-ink hover:bg-row-hover hover:text-brand"
            >
              {link.title}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
