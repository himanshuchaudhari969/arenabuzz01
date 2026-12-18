import Image from "next/image";

// Chicken dinner plate (BGMI) or Booyah! badge (Free Fire).
export default function WinnerBadge({ game, className = "h-6 w-9" }) {
  return (
    <Image
      src={game.winner.image}
      alt={game.winner.label}
      title={game.winner.label}
      width={80}
      height={54}
      className={`inline-block object-contain ${className}`}
    />
  );
}
