import bcrypt from "bcryptjs";
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { createApiClient } from "../src/adapters/youtube/apiClient.js";
import { createApp } from "../src/app.js";
import { fromBase32, totpCode } from "../src/utils/totp.js";
import { createMemoryTwoStep } from "../test-support/memoryTwoStep.js";

const PASSWORD = "right-password";
const admin = { username: "boss", passwordHash: bcrypt.hashSync(PASSWORD, 4), jwtSecret: "test-secret" };
const codeAt = (secret, step = 0) => totpCode(fromBase32(secret), Math.floor(Date.now() / 30000) + step);

const servers = [];
let store;
let baseUrl;
let token;

async function start(adminConfig) {
  const app = createApp({ clientOrigin: "http://localhost:3000", admin: adminConfig, twoStepStore: store });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  servers.push(server);
  return `http://localhost:${server.address().port}/api/admin`;
}

async function call(path, body, { auth = token, url = baseUrl } = {}) {
  const res = await fetch(url + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(auth && { Authorization: `Bearer ${auth}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const login = (extra = {}, url) => call("/login", { username: "boss", password: PASSWORD, ...extra }, { auth: null, url });

// A new server for every test, because login attempts are limited per server.
beforeEach(async () => {
  store = createMemoryTwoStep();
  baseUrl = await start(admin);
  token = (await login()).body.token;
});
after(() => servers.forEach((server) => server.close()));

async function turnOn() {
  const { secret } = (await call("/two-step/setup", { password: PASSWORD })).body;
  // The previous step's code, so the current one is still free for a login.
  const { backupCodes } = (await call("/two-step/confirm", { code: codeAt(secret, -1) })).body;
  return { secret, backupCodes };
}

test("off at first: the password alone logs in", async () => {
  assert.ok(token);
  assert.deepEqual(await call("/two-step"), { status: 200, body: { enabled: false, backupCodesLeft: 0 } });
});

test("two-step settings need a login", async () => {
  for (const [path, body] of [["/two-step"], ["/two-step/setup", {}], ["/two-step/confirm", {}], ["/two-step/disable", {}]]) {
    assert.equal((await call(path, body, { auth: null })).status, 401, path);
  }
});

test("setup needs the password again and does nothing until a code is confirmed", async () => {
  assert.deepEqual(await call("/two-step/setup", { password: "wrong" }), { status: 403, body: { error: "Wrong password" } });
  const { secret, link } = (await call("/two-step/setup", { password: PASSWORD })).body;
  assert.match(link, new RegExp(`^otpauth://totp/ArenaBuzz:boss\\?secret=${secret}&`));
  assert.ok((await login()).body.token);

  assert.equal((await call("/two-step/confirm", { code: codeAt(secret, 5) })).status, 400);
  assert.equal((await call("/two-step")).body.enabled, false);
});

test("the secret is not saved as readable text", async () => {
  const { secret } = (await call("/two-step/setup", { password: PASSWORD })).body;
  assert.equal(JSON.stringify(await store.get()).includes(secret), false);
  await call("/two-step/confirm", { code: codeAt(secret) });
  assert.equal(JSON.stringify(await store.get()).includes(secret), false);
});

test("when on, the right password alone gives no token but asks for the code", async () => {
  const { secret } = await turnOn();
  assert.deepEqual(await login(), { status: 200, body: { needsCode: true } });
  assert.deepEqual(await login({ code: codeAt(secret, 5) }), {
    status: 401,
    body: { error: "Wrong code. Type the one your app shows now." },
  });
  const res = await login({ code: codeAt(secret) });
  assert.equal(res.status, 200);
  assert.equal((await call("/me", undefined, { auth: res.body.token })).status, 200);
});

test("a wrong password never says that a code is needed", async () => {
  const { secret } = await turnOn();
  const wrong = { status: 401, body: { error: "Wrong username or password" } };
  assert.deepEqual(await login({ password: "wrong" }), wrong);
  assert.deepEqual(await login({ password: "wrong", code: codeAt(secret) }), wrong);
});

test("a code works only once", async () => {
  const { secret } = await turnOn();
  const code = codeAt(secret);
  assert.equal((await login({ code })).status, 200);
  assert.equal((await login({ code })).status, 401);
});

test("each backup code logs in once, typed in any case or spacing", async () => {
  const { backupCodes } = await turnOn();
  assert.equal(new Set(backupCodes).size, 8);
  const typed = ` ${backupCodes[0].toLowerCase().replace("-", " ")} `;
  assert.equal((await login({ code: typed })).status, 200);
  assert.equal((await login({ code: backupCodes[0] })).status, 401);
  assert.equal((await call("/two-step")).body.backupCodesLeft, 7);
});

test("while on, setup cannot replace the phone; turning off needs password and code", async () => {
  const { secret, backupCodes } = await turnOn();
  assert.equal((await call("/two-step/setup", { password: PASSWORD })).status, 409);
  assert.equal((await call("/two-step/disable", { password: "wrong", code: codeAt(secret) })).status, 403);
  assert.equal((await call("/two-step/disable", { password: PASSWORD, code: "000" })).status, 400);
  assert.equal((await call("/two-step")).body.enabled, true);

  assert.equal((await call("/two-step/disable", { password: PASSWORD, code: backupCodes[1] })).status, 200);
  assert.ok((await login()).body.token);
});

test("ten wrong codes in 15 minutes close the login for that address; right logins do not count", async () => {
  await turnOn();
  for (let i = 0; i < 12; i++) assert.deepEqual((await login()).body, { needsCode: true });
  for (let i = 0; i < 10; i++) assert.equal((await login({ code: "000" })).status, 401);
  assert.equal((await login({ code: "000" })).status, 429);
});

test("the YouTube adapter asks for the code only when it is needed", async () => {
  const api = createApiClient(baseUrl.replace("/api/admin", ""));
  const never = () => assert.fail("asked for a code");
  await api.login("boss", PASSWORD, never);

  const { backupCodes } = await turnOn();
  await api.login("boss", PASSWORD, async () => backupCodes[0]);
  assert.equal((await call("/two-step")).body.backupCodesLeft, 7);
});

test("after a new JWT_SECRET the login stays closed and says how to reset", async () => {
  const { secret } = await turnOn();
  const url = await start({ ...admin, jwtSecret: "another-secret" });
  const res = await login({ code: codeAt(secret) }, url);
  assert.equal(res.status, 503);
  assert.match(res.body.error, /npm run reset-two-step/);
});
