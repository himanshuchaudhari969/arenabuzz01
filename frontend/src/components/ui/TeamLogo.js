import Image from "next/image";

// A team's logo, or its short name in a dark box when there is no logo.
// onDark: a white tile behind the logo, so dark logos can be seen on a dark background.
export default function TeamLogo({ team, size = 52, className = "bg-ink", onDark = false }) {
  if (team.logo) {
    return (
      <Image
        src={team.logo}
        alt=""
        unoptimized
        width={size}
        height={size}
        className={`shrink-0 rounded-xl object-contain ${onDark ? "bg-white p-1.5" : ""}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size / 3.2) }}
      className={`flex shrink-0 items-center justify-center rounded-xl font-extrabold text-white ${className}`}
    >
      {team.shortName}
    </span>
  );
}
