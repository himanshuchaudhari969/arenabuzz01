import { EventEmitter } from "node:events";

// The service layer announces every live change here. It does not know about Socket.io:
// the socket server (socketServer.js) listens and passes the news on to viewers.
// So the admin panel and any future data adapter get live updates for free.
export const matchEvents = new EventEmitter();
export const MATCH_CHANGED = "match-changed";

export function announceMatchChange({ matchId, gameCode, status }) {
  matchEvents.emit(MATCH_CHANGED, { matchId: String(matchId), gameCode, status });
}
