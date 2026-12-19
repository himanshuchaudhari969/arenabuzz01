import { Player, Team } from "../../models/index.js";
import { HttpError } from "../../utils/http.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exactly = (text) => new RegExp(`^${escapeRegex(text.trim())}$`, "i");

// 409 if another player of this game already uses one of these IGNs (capitals ignored).
export async function assertIgnsFree(game, igns, exceptPlayerId = null) {
  const filter = { gameId: game._id, ign: { $in: igns.map(exactly) } };
  if (exceptPlayerId) filter._id = { $ne: exceptPlayerId };
  const clash = await Player.findOne(filter).select("ign").lean();
  if (clash) {
    throw new HttpError(409, `IGN ${clash.ign} is already used by another ${game.name} player`);
  }
}

// 409 if another team of this game already has this name (capitals ignored).
export async function assertTeamNameFree(game, name, exceptTeamId = null) {
  const filter = { gameId: game._id, name: exactly(name) };
  if (exceptTeamId) filter._id = { $ne: exceptTeamId };
  if (await Team.exists(filter)) {
    throw new HttpError(409, `A ${game.name} team named ${name} already exists`);
  }
}
