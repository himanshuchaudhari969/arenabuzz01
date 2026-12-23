// What one click on a player button does in the admin live control. Pure, so it is easy to test.
//   mode: "kill" (killer, then victim), "knock" (knocker, then victim; a knocked player = revive)
//         or "recall" (a dark grey player comes back)
//   selection: null, the first player clicked { playerId, teamId }, or { zone: true }
//   status: the clicked player's state: alive, knocked, down or out
// Returns { type: "select" | "clear" | "kill" | "knock" | "revive" | "recall" | "error", ... }

const IN_GAME = new Set(["alive", "knocked"]);
const error = (message) => ({ type: "error", message });
const ELIMINATED = "This player is eliminated";

export function decideClick({ mode, selection, status, playerId, teamId }) {
  if (mode === "recall") {
    return status === "down" ? { type: "recall", playerId } : error("Only a dark grey player can be recalled");
  }

  if (selection?.zone) {
    return IN_GAME.has(status) ? { type: "kill", killerId: null, victimId: playerId } : error(ELIMINATED);
  }

  if (mode === "knock" && !selection && status === "knocked") return { type: "revive", playerId };

  // First click, or a click on a teammate: pick (or change) who acts.
  if (!selection || (selection.teamId === teamId && selection.playerId !== playerId)) {
    if (status === "alive") return { type: "select", playerId, teamId };
    if (status === "knocked") {
      return error(mode === "knock" ? "A knocked player cannot knock anyone" : "A knocked player cannot be the killer");
    }
    return error(ELIMINATED);
  }
  if (selection.playerId === playerId) return { type: "clear" };

  if (mode === "knock") {
    return status === "alive"
      ? { type: "knock", knockerId: selection.playerId, victimId: playerId }
      : error("Only a player who is alive can be knocked");
  }
  return IN_GAME.has(status)
    ? { type: "kill", killerId: selection.playerId, victimId: playerId }
    : error(ELIMINATED);
}

// The mode after a click. A knock, revive or recall is a one-off action, so the control
// goes back to kill mode; picking, clearing or an error keeps the mode for the next try.
export function modeAfter(mode, decisionType) {
  return ["knock", "revive", "recall"].includes(decisionType) ? "kill" : mode;
}
