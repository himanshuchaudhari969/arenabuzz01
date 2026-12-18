import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { io as connect } from "socket.io-client";
import { announceMatchChange } from "../src/realtime/matchEvents.js";
import { attachSocketServer, roomsToWatch } from "../src/realtime/socketServer.js";

const MATCH_ID = "64b000000000000000000001";
const OTHER_MATCH_ID = "64b000000000000000000002";

test("roomsToWatch accepts only real ids and game codes", () => {
  assert.deepEqual(roomsToWatch({ matchId: MATCH_ID }), [`match:${MATCH_ID}`]);
  assert.deepEqual(roomsToWatch({ game: "BGMI" }), ["game:BGMI"]);
  assert.deepEqual(roomsToWatch({ matchId: "x", game: "PUBG" }), []);
  assert.deepEqual(roomsToWatch({ matchId: { $ne: 1 } }), []);
  assert.deepEqual(roomsToWatch(null), []);
});

// A real Socket.io server on a free port, no database needed.
let httpServer;
let sockets;
let url;
const clients = [];

before(async () => {
  httpServer = createServer();
  sockets = attachSocketServer(httpServer, { clientOrigin: "http://localhost:3000" });
  await new Promise((resolve) => httpServer.listen(0, resolve));
  url = `http://localhost:${httpServer.address().port}`;
});

after(async () => {
  clients.forEach((client) => client.close());
  await sockets.close();
});

async function viewer(watch) {
  const client = connect(url, { transports: ["websocket"] });
  clients.push(client);
  const received = [];
  client.on("match:updated", (change) => received.push(change));
  await new Promise((resolve) => client.on("connect", resolve));
  // Give the server a moment to join the room.
  client.emit("watch", watch);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return received;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

test("a change reaches viewers of that match and of its game only", async () => {
  const onMatch = await viewer({ matchId: MATCH_ID });
  const onGame = await viewer({ game: "BGMI" });
  const onOtherMatch = await viewer({ matchId: OTHER_MATCH_ID });
  const onOtherGame = await viewer({ game: "FREE_FIRE" });

  announceMatchChange({ matchId: MATCH_ID, gameCode: "BGMI", status: "live" });
  await settle();

  const change = { matchId: MATCH_ID, gameCode: "BGMI", status: "live" };
  assert.deepEqual(onMatch, [change]);
  assert.deepEqual(onGame, [change]);
  assert.deepEqual(onOtherMatch, []);
  assert.deepEqual(onOtherGame, []);
});

test("watching a new page leaves the old rooms", async () => {
  const client = connect(url, { transports: ["websocket"] });
  clients.push(client);
  const received = [];
  client.on("match:updated", (change) => received.push(change));
  await new Promise((resolve) => client.on("connect", resolve));

  client.emit("watch", { matchId: MATCH_ID });
  client.emit("watch", { matchId: OTHER_MATCH_ID });
  await settle();

  announceMatchChange({ matchId: MATCH_ID, gameCode: "FREE_FIRE", status: "live" });
  await settle();
  assert.deepEqual(received, []);
});
