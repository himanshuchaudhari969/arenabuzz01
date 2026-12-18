import { Router } from "express";
import { listGames } from "../services/gameService.js";

const router = Router();

router.get("/", async (req, res) => {
  res.json({ games: await listGames() });
});

export default router;
