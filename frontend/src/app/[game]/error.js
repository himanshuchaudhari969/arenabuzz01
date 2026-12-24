"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import Notice from "@/components/site/Notice";

const RETRY_SECONDS = 15;
const MAX_AUTO_TRIES = 6;
const FORGET_AFTER_MS = 3 * 60_000;

// Kept outside the component, because a failed try mounts this page again.
const auto = { tries: 0, last: 0 };

// Shown inside the site's header and footer when a page's data cannot be loaded.
// The backend sleeps on Render's free plan and needs up to a minute to wake up, so the page also
// tries again by itself a few times.
export default function GameError({ error, retry }) {
  const { game } = useParams();
  const [isRetrying, startRetry] = useTransition();
  const [willRetry, setWillRetry] = useState(true);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (Date.now() - auto.last > FORGET_AFTER_MS) auto.tries = 0;
    const timer = setTimeout(() => {
      if (auto.tries >= MAX_AUTO_TRIES) return setWillRetry(false);
      auto.tries += 1;
      auto.last = Date.now();
      startRetry(() => retry());
    }, RETRY_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [error, retry]);

  return (
    <Notice title="This page could not load" onRetry={() => startRetry(() => retry())} homeHref={`/${game ?? "bgmi"}`}>
      <p>Our server is not answering right now. It may be starting up, which can take up to a minute.</p>
      <p role="status" className="mt-2 font-semibold">
        {isRetrying ? "Trying again…" : willRetry ? "We will try again automatically." : "Please try again in a few minutes."}
      </p>
    </Notice>
  );
}
