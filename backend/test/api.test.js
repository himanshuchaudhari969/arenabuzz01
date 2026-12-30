import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";

// These requests are rejected before any database call, so no database is needed.

let server;
let baseUrl;

before(async () => {
  const app = createApp({ clientOrigin: "http://localhost:3000" });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => server.close());

async function get(path) {
  const res = await fetch(`${baseUrl}${path}`);
  return { status: res.status, body: await res.json() };
}

test("GET /api/health returns ok", async () => {
  const { status, body } = await get("/api/health");
  assert.equal(status, 200);
  assert.equal(body.status, "ok");
});

test("unknown routes return a JSON 404", async () => {
  const { status, body } = await get("/api/nope");
  assert.equal(status, 404);
  assert.deepEqual(body, { error: "Not found" });
});

const GAME_ERROR = "game must be one of: BGMI, FREE_FIRE";

const badRequests = [
  ["/api/matches", GAME_ERROR],
  ["/api/matches?game=PUBG", GAME_ERROR],
  ["/api/matches?game=BGMI&status=done", "status must be one of: upcoming, live, finished"],
  ["/api/matches?game=BGMI&limit=0", "limit must be a whole number from 1 to 300"],
  ["/api/matches?game=BGMI&tournamentId=abc", "tournamentId is not a valid id"],
  ["/api/matches/not-an-id", "id is not a valid id"],
  ["/api/matches/not-an-id/kill-feed", "id is not a valid id"],
  ["/api/tournaments?game=BGMI&status=live", "status must be one of: upcoming, ongoing, completed"],
  ["/api/tournaments/123/standings", "id is not a valid id"],
  ["/api/tournaments/64b000000000000000000000/standings?stageId=x", "stageId is not a valid id"],
  ["/api/teams", GAME_ERROR],
  ["/api/players", GAME_ERROR],
  ["/api/rankings", GAME_ERROR],
  ["/api/rankings?game=BGMI&list=asia", "list must be one of: india, global"],
  ["/api/rankings/players", GAME_ERROR],
  ["/api/rankings/players?game=BGMI&list=asia", "list must be one of: india, global"],
  [`/api/players?game=BGMI&search=${"a".repeat(51)}`, "search must be text of at most 50 characters"],
  ["/api/news", GAME_ERROR],
  ["/api/news?game=BGMI&limit=51", "limit must be a whole number from 1 to 50"],
  ["/api/videos?game=FREE_FIRE&category=shorts", "category must be one of: highlights, full-match, interview"],
];

for (const [path, message] of badRequests) {
  test(`400 for ${path.slice(0, 70)}`, async () => {
    const { status, body } = await get(path);
    assert.equal(status, 400);
    assert.deepEqual(body, { error: message });
  });
}
