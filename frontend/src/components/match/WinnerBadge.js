// The winner's trophy. Same icon for both games; the label ("Chicken dinner" or "Booyah!")
// is the tooltip and what screen readers say.
export default function WinnerBadge({ game, className = "h-6 w-6", onDark = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={game.winner.label}
      className={`inline-block shrink-0 ${onDark ? "fill-gold stroke-gold" : "fill-trophy stroke-trophy"} ${className}`}
    >
      <title>{game.winner.label}</title>
      {/* handles */}
      <path d="M7 5H4.5v1.2A3.3 3.3 0 0 0 7.8 9.5M17 5h2.5v1.2a3.3 3.3 0 0 1-3.3 3.3" fill="none" strokeWidth="1.6" />
      {/* cup, stem and base */}
      <path d="M7 3h10v5.5a5 5 0 0 1-10 0V3z" stroke="none" />
      <path d="M10.8 13.2h2.4v3.8h-2.4z" stroke="none" />
      <path d="M8 18.2c0-.7.5-1.2 1.2-1.2h5.6c.7 0 1.2.5 1.2 1.2V21H8v-2.8z" stroke="none" />
    </svg>
  );
}
