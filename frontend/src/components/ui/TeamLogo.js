"use client";

import Image from "next/image";
import { useState } from "react";

// A team's logo, or its short name in a dark box when there is no logo or its image does not load
// (many logos are links to other sites, which can disappear).
// sizeClass: classes for another size on phones, e.g. "size-18! sm:size-28!" (they win over `size`).
// onDark: a white tile behind the logo, so dark logos can be seen on a dark background.
export default function TeamLogo({ team, size = 52, className = "bg-ink", onDark = false, sizeClass = "" }) {
  const [brokenLogo, setBrokenLogo] = useState(null); // the link that failed, so a new link is tried again

  if (team.logo && team.logo !== brokenLogo) {
    return (
      <Image
        src={team.logo}
        alt=""
        unoptimized
        width={size}
        height={size}
        onError={() => setBrokenLogo(team.logo)}
        className={`shrink-0 rounded-xl object-contain ${onDark ? "bg-white p-1.5" : ""} ${sizeClass}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size / 3.2) }}
      className={`flex shrink-0 items-center justify-center rounded-xl font-extrabold text-white ${className} ${sizeClass}`}
    >
      {team.shortName}
    </span>
  );
}
