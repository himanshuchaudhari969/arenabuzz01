import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { createManageRouter } from "./manage.js";
import { isAdminConfigured, login } from "../services/authService.js";
import { createTwoStep } from "../services/twoStepService.js";
import {
  finishMatch,
  getControlState,
  recordKill,
  recordKnock,
  recordRecall,
  recordRevive,
  saveFinalResult,
  savePlayerResults,
  setPlacement,
  setRecallEnabled,
  setZonePhase,
  startMatch,
  undoLastAction,
} from "../services/liveMatchService.js";
import { parseFinalResult } from "../utils/tournamentInput.js";
import {
  HttpError,
  parseId,
  parseInteger,
  parseOptionalInteger,
  parseText,
} from "../utils/http.js";

const SOURCE = "admin";
const MAX_RESULT_ROWS = 200;

// Kills and placements may come from the admin panel or from a data adapter
// (src/adapters/). The adapter sends { source: "api" } so we can tell them apart.
const WRITE_SOURCES = new Set(["admin", "api"]);
function parseSource(value) {
  if (value === undefined) return SOURCE;
  if (!WRITE_SOURCES.has(value)) throw new HttpError(400, 'source must be "admin" or "api"');
  return value;
}

// cache = the memory of public answers (middleware/responseCache.js).
// twoStepStore = where the two-step login record is kept (services/twoStepStore.js).
export function createAdminRouter(admin, cache, twoStepStore) {
  const router = Router();
  const twoStep = createTwoStep(admin, twoStepStore);

  router.use((req, res, next) => {
    if (!isAdminConfigured(admin)) {
      throw new HttpError(503, "Admin login is not set up. Run: npm run create-admin");
    }
    next();
  });

  // 10 wrong tries per address. Right ones do not count: a two-step login takes two requests.
  const passwordLimiter = () =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 10,
      skipSuccessfulRequests: true,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (req, res) => {
        res.status(429).json({ error: "Too many login attempts. Try again in 15 minutes." });
      },
    });

  // POST /api/admin/login  { username, password, code? } → { token, username }, or { needsCode: true }
  router.post("/login", passwordLimiter(), async (req, res) => {
    const body = req.body ?? {};
    const username = parseText(body.username, "username");
    const password = parseText(body.password, "password");
    const code = body.code ? parseText(body.code, "code") : null;
    res.json(await login(admin, twoStep, { username, password, code }));
  });

  // Everything below needs a token.
  router.use(requireAdmin(admin));
  // After the login check, so a stranger's request cannot empty the memory and slow the site down.
  router.use(cache.clearOnWrite);

  // Teams and players (the "Manage" section).
  router.use(createManageRouter());

  router.get("/me", (req, res) => {
    res.json({ username: req.admin.sub });
  });

  // Two-step login settings (/admin/security).
  router.get("/two-step", async (req, res) => {
    res.json(await twoStep.status());
  });
  const twoStepLimiter = passwordLimiter();
  // { password } → { secret, link } for the phone app
  router.post("/two-step/setup", twoStepLimiter, async (req, res) => {
    res.json(await twoStep.setup(parseText(req.body?.password, "password")));
  });
  // { code } → { backupCodes }, shown only this once
  router.post("/two-step/confirm", twoStepLimiter, async (req, res) => {
    res.json(await twoStep.confirm(parseText(req.body?.code, "code")));
  });
  // { password, code }
  router.post("/two-step/disable", twoStepLimiter, async (req, res) => {
    const password = parseText(req.body?.password, "password");
    await twoStep.disable(password, parseText(req.body?.code, "code"));
    res.json(await twoStep.status());
  });

  router.get("/matches/:id", async (req, res) => {
    res.json(await getControlState(parseId(req.params.id)));
  });

  router.post("/matches/:id/start", async (req, res) => {
    res.json(await startMatch(parseId(req.params.id), SOURCE));
  });

  // { killerId: id or null for a zone death, victimId, source?: "admin" | "api" }
  router.post("/matches/:id/kills", async (req, res) => {
    const matchId = parseId(req.params.id);
    const body = req.body ?? {};
    const killerId = parseId(body.killerId, "killerId", { required: false });
    const victimId = parseId(body.victimId, "victimId");
    const source = parseSource(body.source);
    res.json(await recordKill(matchId, { killerId, victimId }, source));
  });

  // { teamId, placement, source?: "admin" | "api" }
  router.post("/matches/:id/placements", async (req, res) => {
    const matchId = parseId(req.params.id);
    const body = req.body ?? {};
    const teamId = parseId(body.teamId, "teamId");
    const placement = parseInteger(body.placement, "placement", { min: 1, max: 100 });
    const source = parseSource(body.source);
    res.json(await setPlacement(matchId, { teamId, placement }, source));
  });

  // { knockerId, victimId, source?: "admin" | "api" }
  router.post("/matches/:id/knocks", async (req, res) => {
    const matchId = parseId(req.params.id);
    const body = req.body ?? {};
    const knockerId = parseId(body.knockerId, "knockerId");
    const victimId = parseId(body.victimId, "victimId");
    const source = parseSource(body.source);
    res.json(await recordKnock(matchId, { knockerId, victimId }, source));
  });

  // { playerId, source? }: a knocked player is back up.
  router.post("/matches/:id/revives", async (req, res) => {
    const matchId = parseId(req.params.id);
    const body = req.body ?? {};
    const playerId = parseId(body.playerId, "playerId");
    res.json(await recordRevive(matchId, { playerId }, parseSource(body.source)));
  });

  // { playerId, source? }: a down player is brought back (BGMI recall, Free Fire revive).
  router.post("/matches/:id/recalls", async (req, res) => {
    const matchId = parseId(req.params.id);
    const body = req.body ?? {};
    const playerId = parseId(body.playerId, "playerId");
    res.json(await recordRecall(matchId, { playerId }, parseSource(body.source)));
  });

  router.post("/matches/:id/undo", async (req, res) => {
    res.json(await undoLastAction(parseId(req.params.id), SOURCE));
  });

  // { zonePhase } or { recallEnabled }
  router.patch("/matches/:id", async (req, res) => {
    const matchId = parseId(req.params.id);
    if (req.body?.recallEnabled !== undefined) {
      const { recallEnabled } = req.body;
      if (typeof recallEnabled !== "boolean") {
        throw new HttpError(400, "recallEnabled must be true or false");
      }
      res.json(await setRecallEnabled(matchId, recallEnabled, SOURCE));
      return;
    }
    const zonePhase = parseInteger(req.body?.zonePhase, "zonePhase", { min: 0, max: 15 });
    res.json(await setZonePhase(matchId, zonePhase, SOURCE));
  });

  router.post("/matches/:id/finish", async (req, res) => {
    res.json(await finishMatch(parseId(req.params.id), SOURCE));
  });

  // The whole result at once, for a match that was not run live:
  // { teams: [{ teamId, placement, finishPts, penaltyPts? }], startTime?, map? }
  router.put("/matches/:id/final-result", async (req, res) => {
    const matchId = parseId(req.params.id);
    res.json(await saveFinalResult(matchId, parseFinalResult(req.body), SOURCE));
  });

  // { stats: [{ playerId, damage, knocks }] }  damage/knocks may be null
  router.put("/matches/:id/player-stats", async (req, res) => {
    const matchId = parseId(req.params.id);
    const rows = req.body?.stats;
    if (!Array.isArray(rows) || rows.length > MAX_RESULT_ROWS) {
      throw new HttpError(400, `stats must be a list of at most ${MAX_RESULT_ROWS} rows`);
    }
    const entries = rows.map((row) => ({
      playerId: parseId(row?.playerId, "playerId"),
      damage: parseOptionalInteger(row?.damage, "damage", { min: 0, max: 100000 }),
      knocks: parseOptionalInteger(row?.knocks, "knocks", { min: 0, max: 100 }),
    }));
    res.json(await savePlayerResults(matchId, entries, SOURCE));
  });

  return router;
}
