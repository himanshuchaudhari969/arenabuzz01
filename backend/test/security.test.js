import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { createResponseCache } from "../src/middleware/responseCache.js";

const admin = { username: "boss", passwordHash: "x", jwtSecret: "test-secret" };
let server;
let baseUrl;
let clears = 0;

before(async () => {
  const cache = createResponseCache();
  const clearOnWrite = (req, res, next) => {
    clears++;
    cache.clearOnWrite(req, res, next);
  };
  const app = createApp({ clientOrigin: "http://localhost:3000", admin, cache: { ...cache, clearOnWrite }, perMinute: 3 });
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  baseUrl = `http://localhost:${server.address().port}/api`;
});

after(() => server.close());

test("a write without a login is refused and does not empty the memory", async () => {
  const res = await fetch(`${baseUrl}/admin/teams`, { method: "POST" });
  assert.equal(res.status, 401);
  assert.equal((await fetch(`${baseUrl}/matches`, { method: "POST" })).status, 404);
  assert.equal(clears, 0);
});

test("one address that floods the public API gets a 429", async () => {
  const statuses = [];
  // A wrong id is answered before the database is asked, but it counts like any other request.
  for (let i = 0; i < 4; i++) statuses.push((await fetch(`${baseUrl}/tournaments/wrong-id`)).status);
  assert.equal(statuses.includes(429), true);
  assert.equal(statuses.at(-1), 429);
});

test("the API does not say what it runs on", async () => {
  assert.equal((await fetch(`${baseUrl}/health`)).headers.get("x-powered-by"), null);
});
