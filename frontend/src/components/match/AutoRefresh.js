"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reloads the page data every few seconds while a match is live.
// Step 6 replaces this with Socket.io updates.
export default function AutoRefresh({ seconds = 15 }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return null;
}
