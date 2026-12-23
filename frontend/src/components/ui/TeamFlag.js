import Image from "next/image";
import { flagPath } from "@/lib/flags";

// A small flag of the team's country, shown before its logo in tables. Nothing when the country is not known.
export default function TeamFlag({ team }) {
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
      className="h-3 w-4 shrink-0 rounded-[2px] border border-line object-cover sm:h-3.5 sm:w-[18px]"
    />
  );
}
