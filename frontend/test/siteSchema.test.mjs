import assert from "node:assert/strict";
import { test } from "node:test";
import { websiteSchema } from "../src/lib/siteSchema.js";

// Google reads this to show "ArenaBuzz" (not "Vercel") as the site name in search results.
test("website schema names the site ArenaBuzz at its home page", () => {
  assert.deepEqual(websiteSchema("https://arenabuzz.vercel.app"), {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ArenaBuzz",
    alternateName: ["Arena Buzz", "ArenaBuzz Esports"],
    url: "https://arenabuzz.vercel.app/",
  });
});
