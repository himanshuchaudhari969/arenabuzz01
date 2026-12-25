// A player in a live match is alive, knocked, down (eliminated, a teammate can still
// recall them) or out (gone for this match). The backend works it out; we only show it.

export const STATUSES = ["alive", "knocked", "down", "out"];

export const STATUS_BADGE = {
  alive: "Alive",
  knocked: "Knocked",
  down: "Eliminated · can be recalled",
  out: "Eliminated",
};

// Bringing an eliminated player back: "Recall" in BGMI, "Revive" in Free Fire.
// `up` = a knocked player gets back up.
const RECALL_WORDS = {
  BGMI: { name: "Recall", done: "recalled", up: "revived" },
  FREE_FIRE: { name: "Revive", done: "revived", up: "back up" },
};
export const recallWords = (gameCode) => RECALL_WORDS[gameCode] ?? RECALL_WORDS.BGMI;

export function statusBadge(status, gameCode) {
  return status === "down" ? `Eliminated · can be ${recallWords(gameCode).done}` : STATUS_BADGE[status];
}

export function statusLegend(status, gameCode) {
  return status === "down" ? `Can ${recallWords(gameCode).name.toLowerCase()}` : STATUS_LEGEND[status];
}

// Short names for the legend under live tables.
export const STATUS_LEGEND = {
  alive: "Alive",
  knocked: "Knocked",
  down: "Can recall",
  out: "Eliminated",
};

// Legend states for a match: "Can recall" only when Recall is on.
export function legendStatuses(recallEnabled) {
  return recallEnabled ? STATUSES : STATUSES.filter((status) => status !== "down");
}

// Matches saved before knocks existed only have the alive flag.
export function lineStatus(line) {
  return line.status ?? (line.alive ? "alive" : "out");
}

// One bar per player, alive first, padded with "out" up to a full squad.
export function barStatuses(players, total = 4) {
  const statuses = players
    .map(lineStatus)
    .sort((a, b) => STATUSES.indexOf(a) - STATUSES.indexOf(b));
  while (statuses.length < total) statuses.push("out");
  return statuses;
}
