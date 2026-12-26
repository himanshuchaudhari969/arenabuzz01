import { encode } from "uqr";

// A QR code drawn on this page itself, so its text is never sent to another website.
export default function QrCode({ text, label }) {
  const { data, size } = encode(text, { ecc: "M", border: 2 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");

  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="size-56 bg-white">
      <path d={path} className="fill-ink" />
    </svg>
  );
}
