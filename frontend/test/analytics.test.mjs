import assert from "node:assert/strict";
import { test } from "node:test";
import { keepAnalyticsEvent } from "../src/lib/analytics.js";

// Visits to the admin panel are the owner's own, so they are not counted.
test("admin pages are left out of the visitor count", () => {
  const event = (url) => ({ type: "pageview", url });
  assert.equal(keepAnalyticsEvent(event("https://arenabuzz.vercel.app/admin/matches/1")), null);
  assert.equal(keepAnalyticsEvent(event("https://arenabuzz.vercel.app/admin")), null);
  assert.deepEqual(keepAnalyticsEvent(event("https://arenabuzz.vercel.app/bgmi")), event("https://arenabuzz.vercel.app/bgmi"));
  assert.deepEqual(
    keepAnalyticsEvent(event("https://arenabuzz.vercel.app/administrators")),
    event("https://arenabuzz.vercel.app/administrators"),
  );
});
