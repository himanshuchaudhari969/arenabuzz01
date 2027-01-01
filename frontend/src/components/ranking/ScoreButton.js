// A total that opens how it was made (owner's choice). label: for screen readers.
export default function ScoreButton({ value, label, open, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={label}
      className="inline-flex h-10 min-w-16 cursor-pointer items-center justify-end gap-2.5 text-[15px] font-extrabold hover:text-brand sm:text-base"
    >
      {value}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" className={`stroke-muted ${open ? "rotate-180" : ""}`} aria-hidden="true">
        <path d="M5 9l7 7 7-7" />
      </svg>
    </button>
  );
}
