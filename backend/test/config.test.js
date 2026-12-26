import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";

// The Access-Control-Allow-Origin header the API sends back to a page on this address.
async function allowedOrigin(origin) {
  const server = createApp({ clientOrigin: config.clientOrigin }).listen(0);
  try {
    const res = await fetch(`http://localhost:${server.address().port}/api/none`, { headers: { Origin: origin } });
    return res.headers.get("access-control-allow-origin");
  } finally {
    server.close();
  }
}

test("the live site may call the API from both of its addresses, other sites may not", async () => {
  assert.equal(await allowedOrigin("https://arenabuzz.in"), "https://arenabuzz.in");
  assert.equal(await allowedOrigin("https://arenabuzz.vercel.app"), "https://arenabuzz.vercel.app");
  assert.equal(await allowedOrigin("https://example.com"), null);
});
