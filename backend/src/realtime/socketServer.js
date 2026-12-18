import { Server } from "socket.io";
import { GAME_CODES } from "../models/Game.js";
import { MATCH_CHANGED, matchEvents } from "./matchEvents.js";

// Viewers only listen. They send one message, "watch", to say which page they are on:
//   { matchId }  a match page            → room "match:<id>"
//   { game }     a game's home/schedule  → room "game:<code>"
// When a match changes, both rooms get "match:updated" and the page loads fresh data.

export const matchRoom = (matchId) => `match:${matchId}`;
export const gameRoom = (gameCode) => `game:${gameCode}`;

const OBJECT_ID = /^[a-f0-9]{24}$/i;

// Turns a "watch" message into room names. Anything unknown is ignored.
export function roomsToWatch(payload) {
  const rooms = [];
  if (typeof payload?.matchId === "string" && OBJECT_ID.test(payload.matchId)) {
    rooms.push(matchRoom(payload.matchId.toLowerCase()));
  }
  if (GAME_CODES.includes(payload?.game)) rooms.push(gameRoom(payload.game));
  return rooms;
}

export function attachSocketServer(httpServer, { clientOrigin }) {
  const io = new Server(httpServer, {
    cors: { origin: clientOrigin },
    serveClient: false,
  });

  io.on("connection", (socket) => {
    socket.on("watch", (payload) => {
      // One page at a time: leave the rooms of the previous page first.
      for (const room of socket.rooms) {
        if (room !== socket.id) socket.leave(room);
      }
      socket.join(roomsToWatch(payload));
    });
  });

  const onChange = (change) => {
    io.to([matchRoom(change.matchId), gameRoom(change.gameCode)]).emit("match:updated", change);
  };
  matchEvents.on(MATCH_CHANGED, onChange);

  return {
    io,
    close: () => {
      matchEvents.off(MATCH_CHANGED, onChange);
      return io.close();
    },
  };
}
