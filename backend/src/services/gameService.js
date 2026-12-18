import { Game } from "../models/index.js";
import { notFound } from "../utils/http.js";

export async function listGames() {
  return Game.find().sort({ name: 1 }).lean();
}

export async function findGameByCode(code) {
  const game = await Game.findOne({ code }).lean();
  if (!game) throw notFound("Game");
  return game;
}
