// Big numbers side by side in a light grey box on the dark header of a player or team (owner's choice).
// Small on phones, so the buttons and the data under it are in view without scrolling.
// items: [[label, value, note]], best six.
export default function StatStrip({ items }) {
  return (
    <dl
      aria-label="Overall"
      className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-card bg-match-line sm:mt-5 md:grid-cols-6"
    >
      {items.map(([label, value, note]) => (
        <div key={label} className="bg-match-card px-2 py-1.5 text-[11px] text-ink-soft sm:px-4 sm:py-3.5 sm:text-xs">
          <dt className="font-semibold">{label}</dt>
          <dd className="text-xl leading-tight font-extrabold text-ink sm:text-[26px]">{value}</dd>
          <dd>{note}</dd>
        </div>
      ))}
    </dl>
  );
}
