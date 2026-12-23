import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import { createResponseCache } from "../src/middleware/responseCache.js";

// A tiny app with counting routes, so we can see when the real handler runs.
let server;
let baseUrl;
let clock;
let hits;
let cache;
let releaseSlow;

before(async () => {
  clock = 0;
  cache = createResponseCache({ ttlMs: 60_000, now: () => clock });
  const app = express();
  app.use(cache.clearOnWrite);
  app.use("/api/public", cache.middleware);
  app.get("/api/public/items", (req, res) => {
    hits.items++;
    res.json({ n: hits.items, q: req.query.q ?? null });
  });
  app.get("/api/public/missing", (req, res) => {
    hits.missing++;
    res.status(404).json({ error: "Not found" });
  });
  app.get("/api/public/slow", async (req, res) => {
    hits.slow++;
    await new Promise((resolve) => (releaseSlow = resolve));
    res.json({ n: hits.slow });
  });
  app.post("/api/admin/change", (req, res) => res.json({ ok: true }));
  app.get("/api/admin/secret", (req, res) => {
    hits.admin++;
    res.json({ n: hits.admin });
  });
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => server.close());

beforeEach(() => {
  cache.clear();
  clock = 0;
  hits = { items: 0, missing: 0, slow: 0, admin: 0 };
});

async function get(path, headers = {}) {
  const res = await fetch(`${baseUrl}${path}`, { headers });
  return { status: res.status, body: await res.json(), cache: res.headers.get("x-cache") };
}

test("a second GET within the time limit is answered from memory", async () => {
  const first = await get("/api/public/items");
  const second = await get("/api/public/items");
  assert.equal(hits.items, 1);
  assert.deepEqual(second.body, first.body);
  assert.equal(first.cache, "MISS");
  assert.equal(second.cache, "HIT");
});

test("after the time limit the real handler runs again", async () => {
  await get("/api/public/items");
  clock = 60_001;
  const again = await get("/api/public/items");
  assert.equal(hits.items, 2);
  assert.equal(again.body.n, 2);
});

test("any write (POST, PUT, PATCH, DELETE) empties the memory", async () => {
  await get("/api/public/items");
  await fetch(`${baseUrl}/api/admin/change`, { method: "POST" });
  const after = await get("/api/public/items");
  assert.equal(hits.items, 2);
  assert.equal(after.cache, "MISS");
});

test("a GET that was running while a write happened is not kept", async () => {
  const slow = get("/api/public/slow");
  while (!releaseSlow) await new Promise((r) => setTimeout(r, 5));
  await fetch(`${baseUrl}/api/admin/change`, { method: "POST" });
  releaseSlow();
  releaseSlow = null;
  await slow;
  const next = get("/api/public/slow");
  while (!releaseSlow) await new Promise((r) => setTimeout(r, 5));
  releaseSlow();
  releaseSlow = null;
  await next;
  assert.equal(hits.slow, 2);
});

test("different query strings are kept separately", async () => {
  const a = await get("/api/public/items?q=a");
  const b = await get("/api/public/items?q=b");
  assert.equal(a.body.q, "a");
  assert.equal(b.body.q, "b");
  assert.equal(hits.items, 2);
});

test("error answers are not kept", async () => {
  await get("/api/public/missing");
  await get("/api/public/missing");
  assert.equal(hits.missing, 2);
});

test("requests with a login token are not answered from memory", async () => {
  await get("/api/public/items");
  const withToken = await get("/api/public/items", { Authorization: "Bearer x" });
  assert.equal(hits.items, 2);
  assert.equal(withToken.cache, null);
});

test("routes outside the cached part (admin) are never kept", async () => {
  await get("/api/admin/secret");
  await get("/api/admin/secret");
  assert.equal(hits.admin, 2);
});
