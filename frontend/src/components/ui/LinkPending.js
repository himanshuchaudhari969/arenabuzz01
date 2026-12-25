"use client";

import { useLinkStatus } from "next/link";

const SHAPES = {
  // a green bar under a tab
  bar: "inset-x-0 bottom-0 h-[3px] bg-brand",
  // a green ring around a round pill tab
  pill: "inset-0 rounded-full ring-2 ring-brand",
};

// Put inside a <Link> (which needs the "relative" class). It shows the moment the link is clicked
// and goes away when the new page opens, so a click always gives instant feedback.
// The pulse animates opacity, so it is on only while pending: otherwise the hidden bar blinks all the time.
export default function LinkPending({ shape = "bar" }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      data-pending={pending ? "true" : "false"}
      className={`pointer-events-none absolute transition-opacity ${SHAPES[shape]} ${
        pending ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"
      }`}
    />
  );
}
