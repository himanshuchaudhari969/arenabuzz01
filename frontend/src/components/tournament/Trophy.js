// The tournament champion's gold trophy, our own drawing. (A single match's winner gets the medal: WinnerBadge.)
// Decorative: the word "Champion" is always written next to it.
// onDark: a lighter base, so it does not disappear on a dark background.
export default function Trophy({ className = "h-14 w-14", onDark = false }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
      {/* handles */}
      <path
        className="fill-none stroke-medal"
        strokeWidth="4"
        strokeLinecap="round"
        d="M17 13H8.5c0 10 4 16.5 12.5 18.5M47 13h8.5c0 10-4 16.5-12.5 18.5"
      />
      {/* cup: body, light on the left, shade on the right */}
      <path className="fill-gold" d="M15 7h34v13c0 11.5-6.5 19-17 19s-17-7.5-17-19z" />
      <path className="fill-gold-light" d="M19.5 10h5v11c0 6 1.5 10 4.5 13.5-6-1.5-9.5-7-9.5-14.5z" />
      <path className="fill-medal" d="M42.5 10H49v10c0 11.5-6.5 19-17 19 7-2.5 10.5-9 10.5-18z" opacity="0.55" />
      <rect className="fill-gold-light" x="12.5" y="4.5" width="39" height="5.5" rx="2.75" />
      {/* star */}
      <path
        className="fill-white"
        d="M32 13.5l2.5 5.1 5.6.8-4.05 3.95.95 5.6L32 26.3l-5 2.65.95-5.6-4.05-3.95 5.6-.8z"
      />
      {/* stem and base */}
      <path className="fill-medal" d="M29 38.5h6l1.2 8.5h-8.4z" />
      <rect className="fill-gold" x="22.5" y="46" width="19" height="4.5" rx="2" />
      <path className={onDark ? "fill-down" : "fill-ink"} d="M19.5 50.5h25a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5h-25a1.5 1.5 0 0 1-1.5-1.5V52a1.5 1.5 0 0 1 1.5-1.5z" />
      <rect className="fill-gold" x="26" y="53.5" width="12" height="3.5" rx="1" />
    </svg>
  );
}
