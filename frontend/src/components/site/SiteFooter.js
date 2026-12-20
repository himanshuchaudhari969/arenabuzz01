import Link from "next/link";
import { INFO_PAGES } from "@/lib/infoPages";

// Site footer: copyright, info page links and the trademark note.
export default function SiteFooter() {
  return (
    <footer className="bg-ink text-sm text-night-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <span>© 2026 ArenaBuzz. All rights reserved.</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1">
            {INFO_PAGES.map((page) => (
              <Link key={page.slug} href={`/info/${page.slug}`} className="hover:text-white">
                {page.title}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-xs">
          BGMI and Free Fire are trademarks of Krafton and Garena. ArenaBuzz is not affiliated with them. Scores
          shown are demo data.
        </p>
      </div>
    </footer>
  );
}
