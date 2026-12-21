import assert from "node:assert/strict";
import { test } from "node:test";
import { withMatchLock } from "../src/utils/matchLock.js";

// Admin and the adapter can write to one match at the same moment.
// Each write must run start to finish before the next one starts.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("writes to the same match run one after another", async () => {
  const log = [];
  const write = (name, ms) =>
    withMatchLock("m1", async () => {
      log.push(`${name} start`);
      await sleep(ms);
      log.push(`${name} end`);
      return name;
    });
  const results = await Promise.all([write("kill", 20), write("knock", 1)]);
  assert.deepEqual(results, ["kill", "knock"]);
  assert.deepEqual(log, ["kill start", "kill end", "knock start", "knock end"]);
});

test("a failed write does not block the next one", async () => {
  const failing = withMatchLock("m2", async () => {
    throw new Error("409");
  });
  await assert.rejects(failing, /409/);
  assert.equal(await withMatchLock("m2", async () => "ok"), "ok");
});

test("different matches do not wait for each other", async () => {
  const log = [];
  await Promise.all([
    withMatchLock("a", async () => {
      await sleep(20);
      log.push("a");
    }),
    withMatchLock("b", async () => log.push("b")),
  ]);
  assert.deepEqual(log, ["b", "a"]);
});
