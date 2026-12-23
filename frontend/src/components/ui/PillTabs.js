import Link from "next/link";
import LinkPending from "./LinkPending";

// Round tab links, e.g. stages or Upcoming / Results. Each tab is its own URL.
export default function PillTabs({ tabs, label }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={`relative flex h-11 items-center rounded-full border px-5 text-sm font-bold ${
            tab.active ? "border-brand bg-brand text-white" : "border-field-line bg-white text-ink hover:border-brand"
          }`}
        >
          {tab.label}
          <LinkPending shape="pill" />
        </Link>
      ))}
    </nav>
  );
}
