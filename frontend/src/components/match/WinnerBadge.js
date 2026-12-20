// The match winner's gold medal (a trophy is for a tournament champion). Same icon for both
// games; the label ("Chicken dinner" or "Booyah!") is the tooltip and what screen readers say.
export default function WinnerBadge({ game, className = "h-6 w-6", onDark = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={game.winner.label}
      className={`inline-block shrink-0 ${onDark ? "fill-gold" : "fill-medal"} ${className}`}
    >
      <title>{game.winner.label}</title>
      {/* ribbon */}
      <path d="M6.5 1.5h3.6l2.6 6.8h-3.6zM17.5 1.5h-3.6l-2.6 6.8h3.6z" opacity="0.55" />
      {/* medal with a "1" cut out */}
      <path
        fillRule="evenodd"
        d="M12 8.4a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6zM11.75 11.7H13.45V17.15H14.75V18.6H10.35V17.15H11.75V13.75L10.75 14.55L10.0 13.35Z"
      />
    </svg>
  );
}
