// Big numbers side by side on a dark header (player and team profiles). items: [[label, value, note]], best six.
export default function StatStrip({ items }) {
  return (
    <dl
      aria-label="Overall"
      className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-night-chip bg-night-chip md:grid-cols-6"
    >
      {items.map(([label, value, note]) => (
        <div key={label} className="bg-night-card px-3 py-3.5 sm:px-4">
          <dt className="text-xs font-semibold text-night-muted">{label}</dt>
          <dd className="text-[26px] leading-tight font-extrabold">{value}</dd>
          <dd className="text-xs text-night-muted">{note}</dd>
        </div>
      ))}
    </dl>
  );
}
