import Image from "next/image";

// 4 level-3 helmets: one per player. A dead player's helmet is faded and grey.
export default function Helmets({ alive, total = 4 }) {
  return (
    <div role="img" aria-label={`${alive} of ${total} alive`} className="flex gap-1">
      {Array.from({ length: total }, (_, index) => (
        <Image
          key={index}
          src="/images/helmet.png"
          alt=""
          width={24}
          height={22}
          className={`h-[22px] w-6 object-contain ${index < alive ? "" : "opacity-25 grayscale"}`}
        />
      ))}
    </div>
  );
}
