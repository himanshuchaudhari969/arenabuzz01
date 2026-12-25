// What differs between the games in a live match. "Recall" is the code's word for bringing
// an eliminated player back; Free Fire players call it a revive, so messages use `words`.
//   maxRecalls: how many times one player can come back in one match
//   recallByDefault: is it on when a match starts (the admin can switch it at any time)
const GAME_RULES = {
  // Only maps with a recall machine have it, and only once per player.
  BGMI: {
    maxRecalls: 1,
    recallByDefault: false,
    words: { name: "Recall", verb: "recall", done: "recalled", getUp: "revive" },
  },
  // No limit, as long as one teammate is alive.
  FREE_FIRE: {
    maxRecalls: Infinity,
    recallByDefault: true,
    words: { name: "Revive", verb: "revive", done: "revived", getUp: "knock revive" },
  },
};

export const gameRules = (gameCode) => GAME_RULES[gameCode] ?? GAME_RULES.BGMI;
