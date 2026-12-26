import bcrypt from "bcryptjs";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { createMemoryTwoStep } from "../test-support/memoryTwoStep.js";

// No database needed: every request here is answered before any database call.

const admin = {
  username: "tester",
  passwordHash: bcrypt.hashSync("right-password", 4),
  jwtSecret: "test-secret",
};
const MATCH = "64b000000000000000000000";

const servers = [];
async function startApp(adminConfig) {
  const app = createApp({
    clientOrigin: "http://localhost:3000",
    admin: adminConfig,
    twoStepStore: createMemoryTwoStep(),
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  servers.push(server);
  return `http://localhost:${server.address().port}`;
}

let baseUrl;
let token;

before(async () => {
  baseUrl = await startApp(admin);
});

after(() => servers.forEach((server) => server.close()));

async function call(path, { method = "GET", body, auth } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

test("login with the right password gives a token", async () => {
  const res = await call("/api/admin/login", {
    method: "POST",
    body: { username: "tester", password: "right-password" },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.username, "tester");
  token = res.body.token;
  assert.ok(token);

  const me = await call("/api/admin/me", { auth: token });
  assert.deepEqual(me, { status: 200, body: { username: "tester" } });
});

test("login fails with a wrong password or username", async () => {
  for (const body of [
    { username: "tester", password: "wrong-password" },
    { username: "someone", password: "right-password" },
  ]) {
    const res = await call("/api/admin/login", { method: "POST", body });
    assert.deepEqual(res, { status: 401, body: { error: "Wrong username or password" } });
  }
  const empty = await call("/api/admin/login", { method: "POST", body: {} });
  assert.equal(empty.status, 400);
});

test("admin routes need a valid token", async () => {
  assert.equal((await call("/api/admin/me")).status, 401);
  assert.equal((await call("/api/admin/me", { auth: "not-a-token" })).status, 401);
  const res = await call(`/api/admin/matches/${MATCH}/undo`, { method: "POST" });
  assert.deepEqual(res, { status: 401, body: { error: "Please log in" } });
});

test("bad input is rejected with 400", async () => {
  const cases = [
    [`/api/admin/matches/${MATCH}/kills`, "POST", { killerId: null }, "victimId is not a valid id"],
    [`/api/admin/matches/${MATCH}/kills`, "POST", { killerId: "x", victimId: MATCH }, "killerId is not a valid id"],
    [`/api/admin/matches/${MATCH}/kills`, "POST", { victimId: MATCH, source: "hacker" }, 'source must be "admin" or "api"'],
    [`/api/admin/matches/${MATCH}/placements`, "POST", { teamId: MATCH, placement: 0 }, "placement must be a whole number from 1 to 100"],
    [`/api/admin/matches/${MATCH}/placements`, "POST", { teamId: MATCH, placement: 2, source: 1 }, 'source must be "admin" or "api"'],
    [`/api/admin/matches/${MATCH}`, "PATCH", { zonePhase: "3" }, "zonePhase must be a whole number from 0 to 15"],
    [`/api/admin/matches/${MATCH}/player-stats`, "PUT", { stats: "x" }, "stats must be a list of at most 200 rows"],
    [`/api/admin/matches/${MATCH}/player-stats`, "PUT", { stats: [{ playerId: MATCH, damage: -1 }] }, "damage must be a whole number from 0 to 100000"],
    ["/api/admin/matches/abc/start", "POST", undefined, "id is not a valid id"],
    [`/api/admin/matches/${MATCH}/knocks`, "POST", { knockerId: "x", victimId: MATCH }, "knockerId is not a valid id"],
    [`/api/admin/matches/${MATCH}/knocks`, "POST", { victimId: MATCH }, "knockerId is not a valid id"],
    [`/api/admin/matches/${MATCH}/knocks`, "POST", { knockerId: MATCH }, "victimId is not a valid id"],
    [`/api/admin/matches/${MATCH}/revives`, "POST", {}, "playerId is not a valid id"],
    [`/api/admin/matches/${MATCH}/recalls`, "POST", { playerId: MATCH, source: "x" }, 'source must be "admin" or "api"'],
    [`/api/admin/matches/${MATCH}`, "PATCH", { recallEnabled: "yes" }, "recallEnabled must be true or false"],
  ];
  for (const [path, method, body, error] of cases) {
    const res = await call(path, { method, body, auth: token });
    assert.deepEqual(res, { status: 400, body: { error } }, `${method} ${path}`);
  }
});

test("without admin settings, admin routes say how to set them up", async () => {
  const url = await startApp({ username: "", passwordHash: "", jwtSecret: "" });
  const res = await fetch(`${url}/api/admin/login`, { method: "POST" });
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /npm run create-admin/);
});

test("team admin: needs a token and checks input before saving", async () => {
  assert.equal((await call("/api/admin/teams", { method: "POST", body: {} })).status, 401);
  const post = (body) => call("/api/admin/teams", { method: "POST", body, auth: token });

  assert.deepEqual(await post({ game: "PUBG" }), {
    status: 400,
    body: { error: "game must be one of: BGMI, FREE_FIRE" },
  });
  const team = { game: "BGMI", name: "X", shortName: "XX" };
  assert.deepEqual(
    await post({ ...team, players: [{ ign: "Ace", role: "IGL" }, { ign: "ace ", role: "Support" }] }),
    { status: 400, body: { error: 'IGN "ace" is used twice' } },
  );
  const starters = ["A", "B", "C", "D", "E"].map((ign) => ({ ign, role: "Assaulter" }));
  assert.deepEqual(await post({ ...team, players: starters }), {
    status: 400,
    body: { error: "A squad can have at most 4 starters; make the 5th a Substitute" },
  });
  assert.equal((await call("/api/admin/teams/abc", { method: "DELETE", auth: token })).status, 400);
});

test("player admin: checks ids and input before saving", async () => {
  const transfer = (id, body) =>
    call(`/api/admin/players/${id}/transfer`, { method: "POST", body, auth: token });
  assert.deepEqual(await transfer("not-an-id", { teamId: null }), {
    status: 400,
    body: { error: "id is not a valid id" },
  });
  assert.deepEqual(await transfer(MATCH, { teamId: 5 }), {
    status: 400,
    body: { error: "teamId is not a valid id" },
  });
  const create = await call("/api/admin/players", {
    method: "POST",
    body: { game: "BGMI", ign: "", role: "IGL" },
    auth: token,
  });
  assert.deepEqual(create, { status: 400, body: { error: "ign is required" } });
  assert.equal((await call("/api/admin/players/abc", { method: "PATCH", body: {}, auth: token })).status, 400);
});

test("tournament admin: needs a token and checks input before saving", async () => {
  const noToken = await call("/api/admin/tournaments", { method: "POST", body: {} });
  assert.equal(noToken.status, 401);

  const badGame = await call("/api/admin/tournaments", { method: "POST", body: { game: "PUBG" }, auth: token });
  assert.deepEqual(badGame, { status: 400, body: { error: "game must be one of: BGMI, FREE_FIRE" } });

  const badDates = await call("/api/admin/tournaments", {
    method: "POST",
    auth: token,
    body: { game: "BGMI", name: "X", startDate: "2026-12-21", endDate: "2026-12-20", pointsTable: [10], stages: [{ name: "F" }] },
  });
  assert.deepEqual(badDates, { status: 400, body: { error: "endDate cannot be before startDate" } });

  const badId = await call("/api/admin/tournaments/bad-id/teams", { method: "PUT", auth: token, body: {} });
  assert.deepEqual(badId, { status: 400, body: { error: "id is not a valid id" } });

  const noChampion = await call(`/api/admin/tournaments/${MATCH}/complete`, { method: "POST", auth: token, body: {} });
  assert.deepEqual(noChampion, { status: 400, body: { error: "championTeamId is not a valid id" } });
});

test("match schedule admin: checks input before saving", async () => {
  const badCount = await call(`/api/admin/tournaments/${MATCH}/matches`, {
    method: "POST",
    auth: token,
    body: { stageId: MATCH, count: 0, firstNumber: 1, firstStart: "2026-12-21T12:30:00.000Z", gapMinutes: 45, maps: ["Erangel"] },
  });
  assert.deepEqual(badCount, { status: 400, body: { error: "count must be a whole number from 1 to 30" } });

  const badId = await call("/api/admin/matches/bad/schedule", { method: "PATCH", auth: token, body: {} });
  assert.deepEqual(badId, { status: 400, body: { error: "id is not a valid id" } });

  const noToken = await call(`/api/admin/matches/${MATCH}`, { method: "DELETE" });
  assert.equal(noToken.status, 401);
});

test("news and video admin: needs a token and checks input before saving", async () => {
  assert.equal((await call("/api/admin/news", { method: "POST", body: {} })).status, 401);
  const post = (path, body) => call(path, { method: "POST", body, auth: token });

  assert.deepEqual(await post("/api/admin/news", { game: "BGMI" }), {
    status: 400,
    body: { error: "title is required" },
  });
  assert.equal((await post("/api/admin/news", { game: "PUBG", title: "t" })).status, 400);
  assert.deepEqual(await post("/api/admin/news", { game: "BGMI", title: "t", tournamentId: "bad" }), {
    status: 400,
    body: { error: "tournamentId is not a valid id" },
  });

  const badId = await call("/api/admin/videos/not-an-id", { method: "PATCH", auth: token, body: {} });
  assert.deepEqual(badId, { status: 400, body: { error: "id is not a valid id" } });
  assert.deepEqual(await post("/api/admin/videos", { game: "BGMI", title: "t", category: "shorts" }), {
    status: 400,
    body: { error: "category must be one of: highlights, full-match, interview" },
  });
  assert.equal((await call("/api/admin/news/bad", { method: "DELETE", auth: token })).status, 400);
  assert.equal((await call("/api/admin/videos/bad", { auth: token })).status, 400);
});

test("public news can be filtered by tournament; a bad id is refused", async () => {
  const res = await call("/api/news?game=BGMI&tournamentId=bad");
  assert.deepEqual(res, { status: 400, body: { error: "tournamentId is not a valid id" } });
});

test("team archive: needs a token and a valid id", async () => {
  assert.equal((await call(`/api/admin/teams/${MATCH}/archive`, { method: "POST" })).status, 401);
  const bad = await call("/api/admin/teams/bad/archive", { method: "POST", auth: token });
  assert.deepEqual(bad, { status: 400, body: { error: "id is not a valid id" } });
  assert.equal((await call("/api/admin/teams/bad/restore", { method: "POST", auth: token })).status, 400);
});
