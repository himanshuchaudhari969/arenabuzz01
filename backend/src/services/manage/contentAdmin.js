import { News, Tournament, Video } from "../../models/index.js";
import { HttpError, notFound } from "../../utils/http.js";
import { findGameByCode } from "../gameService.js";

// Adding, editing and deleting news stories and videos from the admin panel.
// `kind` is "news" or "videos". Neither has history attached, so delete is allowed.

const KINDS = {
  news: { Model: News, label: "News story" },
  videos: { Model: Video, label: "Video" },
};

const HIDDEN = "-source -__v";

async function findItem(kind, id) {
  const { Model, label } = KINDS[kind];
  const item = await Model.findById(id).select(HIDDEN).lean();
  if (!item) throw notFound(label);
  return item;
}

// A story or video can only be linked to a tournament of its own game.
async function assertTournamentOfGame(tournamentId, gameId) {
  if (!tournamentId) return;
  const tournament = await Tournament.findById(tournamentId).select("gameId").lean();
  if (!tournament) throw notFound("Tournament");
  if (!tournament.gameId.equals(gameId)) throw new HttpError(409, "That tournament belongs to another game");
}

// One item for the edit form, with its game ({ _id, code, name }) in place of gameId.
export async function getContent(kind, id) {
  const { Model, label } = KINDS[kind];
  const item = await Model.findById(id).select(HIDDEN).populate("gameId", "code name").lean();
  if (!item) throw notFound(label);
  const { gameId: game, ...rest } = item;
  return { ...rest, game };
}

export async function createContent(kind, gameCode, input, tournamentId) {
  const game = await findGameByCode(gameCode);
  await assertTournamentOfGame(tournamentId, game._id);
  const [created] = await KINDS[kind].Model.create([
    { ...input, gameId: game._id, tournamentId: tournamentId ?? null, source: "admin" },
  ]);
  return findItem(kind, created._id);
}

// `tournamentId` undefined leaves the link as it is; null removes it.
export async function updateContent(kind, id, changes, tournamentId) {
  const item = await findItem(kind, id);
  const update = { ...changes, source: "admin" };
  if (tournamentId !== undefined) {
    await assertTournamentOfGame(tournamentId, item.gameId);
    update.tournamentId = tournamentId;
  }
  await KINDS[kind].Model.updateOne({ _id: id }, update, { runValidators: true });
  return findItem(kind, id);
}

export async function deleteContent(kind, id) {
  await findItem(kind, id);
  await KINDS[kind].Model.deleteOne({ _id: id });
  return { deleted: true };
}
