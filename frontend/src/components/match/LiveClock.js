"use client";

import { useSyncExternalStore } from "react";
import { formatMatchTime } from "@/lib/format";

// Time since the match started, ticking every second. The server shows "--:--",
// so the page does not depend on the server's clock.
const subscribe = (onTick) => {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);

export default function LiveClock({ startTime }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, () => null);
  if (now === null) return "--:--";
  const startSeconds = Math.floor(new Date(startTime).getTime() / 1000);
  return formatMatchTime(Math.max(0, now - startSeconds));
}
