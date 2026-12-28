"use client";

import { useEffect } from "react";

const PING_MS = 15_000;
const STOP_AFTER_MS = 5 * 60_000;
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"];

// On some mobile networks a connection to our host that is quiet for about 25 seconds dies silently.
// The browser then waits 10 seconds on it before it opens a new one, so the next click seems stuck.
// (Measured on 28 Dec 2026: gaps of 25 s or more often stalled, gaps of 20 s never did.)
// A tiny request every 15 seconds keeps the connection alive. It pauses while the tab is hidden and after
// 5 minutes without any activity, and pings at once when the visitor is back.
export default function KeepConnection() {
  useEffect(() => {
    let lastActive = Date.now();
    let lastPing = Date.now(); // the page itself has just loaded

    const pingIfQuiet = () => {
      if (Date.now() - lastPing < PING_MS) return;
      lastPing = Date.now();
      // Only the round trip matters, so a failed ping needs no message.
      fetch("/ping.txt", { method: "HEAD", cache: "no-store" }).catch(() => {});
    };
    const onActivity = () => {
      lastActive = Date.now();
      pingIfQuiet();
    };
    const onVisible = () => {
      if (!document.hidden) onActivity();
    };

    const timer = setInterval(() => {
      if (!document.hidden && Date.now() - lastActive < STOP_AFTER_MS) pingIfQuiet();
    }, 1000);
    document.addEventListener("visibilitychange", onVisible);
    ACTIVITY.forEach((name) => window.addEventListener(name, onActivity, { passive: true, capture: true }));

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      ACTIVITY.forEach((name) => window.removeEventListener(name, onActivity, { capture: true }));
    };
  }, []);

  return null;
}
