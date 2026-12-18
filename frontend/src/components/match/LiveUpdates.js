"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSocket } from "@/lib/socket";

// Many quick admin clicks become one reload.
const BATCH_MS = 2000;

/**
 * Keeps a page up to date through Socket.io.
 * Watch one match ({ matchId }) or every match of a game ({ game: "BGMI" }).
 * When the backend says "match:updated", the page loads fresh data from the server
 * (router.refresh), so all points still come from the backend.
 * If the socket is down, it reloads every `fallbackSeconds` instead (0 = never).
 */
export default function LiveUpdates({ matchId = null, game = null, fallbackSeconds = 0 }) {
  const router = useRouter();

  useEffect(() => {
    const socket = getSocket();
    let batchTimer = null;
    let pollTimer = null;
    let lostConnection = false;

    const refreshSoon = () => {
      batchTimer ??= setTimeout(() => {
        batchTimer = null;
        router.refresh();
      }, BATCH_MS);
    };
    const startPolling = () => {
      if (fallbackSeconds > 0) pollTimer ??= setInterval(() => router.refresh(), fallbackSeconds * 1000);
    };
    const stopPolling = () => {
      clearInterval(pollTimer);
      pollTimer = null;
    };

    const watch = () => socket.emit("watch", matchId ? { matchId } : { game });
    const onConnect = () => {
      watch();
      stopPolling();
      // Changes made while we were offline are missed, so load once now.
      if (lostConnection) router.refresh();
      lostConnection = false;
    };
    const onDisconnect = () => {
      lostConnection = true;
      startPolling();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", startPolling);
    socket.on("match:updated", refreshSoon);
    if (socket.connected) watch();
    else startPolling();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", startPolling);
      socket.off("match:updated", refreshSoon);
      socket.emit("watch", {}); // leave this page's rooms
      clearTimeout(batchTimer);
      stopPolling();
    };
  }, [router, matchId, game, fallbackSeconds]);

  return null;
}
