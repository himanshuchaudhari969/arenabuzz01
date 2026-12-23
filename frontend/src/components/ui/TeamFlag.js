import Image from "next/image";
import { flagPath } from "@/lib/flags";

// A small flag of the team's country. Nothing when the country is not known.
// In tables it sits before the logo; inline: inside a line of text, after the country or team name.
export default function TeamFlag({ team, inline = false }) {
  const src = flagPath(team.country);
  if (!src) return null;
  return (
    <Image
      src={src}
      alt={team.country}
      title={team.country}
      unoptimized
      width={18}
      height={14}
      className={`shrink-0 rounded-[2px] object-cover ${
        inline ? "ml-2 inline-block h-[15px] w-5 align-[-2px]" : "h-3 w-4 border border-line sm:h-3.5 sm:w-[18px]"
      }`}
    />
  );
}
