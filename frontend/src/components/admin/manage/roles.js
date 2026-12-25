// Same list as the backend (backend/src/utils/manageInput.js).
export const PLAYER_ROLES = {
  BGMI: ["IGL", "Assaulter", "Support", "Sniper", "Substitute"],
  FREE_FIRE: ["IGL", "Rusher", "Bomber", "Rifler", "Support", "Sniper", "Player", "Substitute"], // Player = role not known
};

// Roles the "new team" form starts with, one per squad row.
export const DEFAULT_ROLES = {
  BGMI: ["IGL", "Assaulter", "Support", "Sniper", "Substitute"],
  FREE_FIRE: ["Rusher", "Bomber", "Support", "Sniper", "Substitute"],
};
