import Image from "next/image";

// Star players side by side, each in a slanted frame of their own with name and team below the photo.
export default function PlayerLineup({ players }) {
  return (
    <span className="flex justify-center @3xl:justify-end">
      {players.map((player, i) => (
        <span
          key={player.name}
          className={`relative isolate block h-36 w-[23%] max-w-36 overflow-hidden bg-linear-to-b from-brand to-ink [clip-path:polygon(16%_0,100%_0,84%_100%,0_100%)] @lg:h-48 @3xl:h-56 @3xl:w-36 ${i > 0 ? "-ml-[3%] @3xl:-ml-4" : ""}`}
        >
          <Image src={player.photo} alt="" width={400} height={400} className="absolute top-2 left-1/2 -z-10 h-[88%] w-auto max-w-none -translate-x-1/2" />
          <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink from-45% to-transparent pt-8 pr-[12%] pb-2 text-center leading-tight">
            <span className="block text-xs font-extrabold text-white @lg:text-[15px]">{player.name}</span>
            <span className="block text-[11px] font-semibold text-gold @lg:text-xs">{player.team}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
