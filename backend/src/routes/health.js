import { Router } from "express";

const router = Router();

// Used to check that the server is up (locally and on Render).
router.get("/", (req, res) => {
  res.json({ status: "ok", service: "arenabuzz-backend" });
});

export default router;
