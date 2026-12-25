import Link from "next/link";
import LinkPending from "./LinkPending";
import ScrollRow from "./ScrollRow";

// Round tab links, e.g. stages or Upcoming / Results. Each tab is its own URL.
// sub: tabs inside another tab, e.g. the days of a stage. Smaller, and on one line that scrolls sideways.
export default function PillTabs({ tabs, label, sub = false }) {
  const pills = tabs.map((tab) => (
    <Link
      key={tab.href}
      href={tab.href}
      aria-current={tab.active ? "page" : undefined}
      className={`relative flex shrink-0 items-center rounded-full border ${
        sub ? "h-9 px-3.5 text-[13px] font-semibold" : "h-11 px-5 text-sm font-bold"
      } ${tab.active ? "border-brand bg-brand text-white" : "border-field-line bg-white text-ink hover:border-brand"}`}
    >
      {tab.label}
      <LinkPending shape="pill" />
    </Link>
  ));
  return (
    <nav aria-label={label} className="mb-4">
      {sub ? (
        <ScrollRow activeKey={tabs.find((tab) => tab.active)?.href}>{pills}</ScrollRow>
      ) : (
        <div className="flex flex-wrap gap-2">{pills}</div>
      )}
    </nav>
  );
}
