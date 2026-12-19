import Image from "next/image";
import { initials } from "@/lib/format";

// A player's photo, or their initials when there is no photo.
export default function Avatar({ name, photo, size = 36, dark = false, rounded = "rounded-full" }) {
  if (photo) {
    return (
      <Image
        src={photo}
        alt={name}
        unoptimized
        width={size}
        height={size}
        className={`shrink-0 object-cover ${rounded}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size / 2.8) }}
      className={`flex shrink-0 items-center justify-center font-bold ${rounded} ${
        dark ? "bg-night-chip text-night-muted" : "bg-brand-soft text-brand"
      }`}
    >
      {initials(name)}
    </span>
  );
}
