"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminToken } from "@/lib/adminSession";

const TABS = [
  { label: "Matches", href: "/admin", match: (path) => path === "/admin" || path.startsWith("/admin/matches") },
  { label: "Tournaments", href: "/admin/tournaments", match: (path) => path.startsWith("/admin/tournaments") },
  { label: "Teams", href: "/admin/teams", match: (path) => path.startsWith("/admin/teams") },
  { label: "Players", href: "/admin/players", match: (path) => path.startsWith("/admin/players") },
  { label: "Rankings", href: "/admin/rankings", match: (path) => path.startsWith("/admin/rankings") },
  { label: "News & Videos", href: "/admin/content", match: (path) => path.startsWith("/admin/content") },
  { label: "Security", href: "/admin/security", match: (path) => path.startsWith("/admin/security") },
];

// Sections of the admin panel. Hidden on the login page.
export default function AdminTabs() {
  const pathname = usePathname();
  const token = useAdminToken();
  if (!token || pathname.startsWith("/admin/login")) return null;

  return (
    <nav aria-label="Admin sections" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-screen-2xl gap-6 overflow-x-auto px-4 text-sm font-semibold whitespace-nowrap">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "border-b-[3px] border-brand pt-3.5 pb-[11px] text-ink"
                  : "py-3.5 text-muted hover:text-ink"
              }
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
