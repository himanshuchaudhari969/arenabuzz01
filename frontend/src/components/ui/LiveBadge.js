// "LIVE" with a solid red dot before it, everywhere the site marks a live match.
// onDark: on the dark match headers (brighter dot, white text).
export default function LiveBadge({ onDark = false, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-extrabold ${onDark ? "text-white" : "text-live"} ${className}`}>
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${onDark ? "bg-live-dot" : "bg-live"}`} />
      LIVE
    </span>
  );
}
