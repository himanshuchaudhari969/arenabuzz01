"use client";

import { io } from "socket.io-client";
import { API_URL } from "./api";

// One Socket.io connection per browser tab, shared by every page.
// It connects to our own backend only, like the rest of the frontend.
let socket = null;

export function getSocket() {
  socket ??= io(API_URL);
  return socket;
}
