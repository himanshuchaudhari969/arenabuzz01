# Knock and Recall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four player states in live matches (alive, knocked, down, out), knocks with a knocker in the kill feed, and a per-match Recall switch, in the backend, the admin panel and the public site.

**Architecture:** A new `StatusEvent` collection (knock, revive, recall) sits next to `KillEvent`. A pure replay in `liveRules.js` walks both in `seq` order and gives each player's kills, status and recall use; the service saves that on `MatchPlayerStat`, like kills today. Undo removes the highest `seq` across kills, status events and placements. The frontend reads `status` from each player line (falling back to `alive` for old matches).

**Tech Stack:** Express 5, Mongoose 9, node:test (backend); Next.js 16, Tailwind v4, node:test `.mjs` (frontend).

**Spec:** `docs/superpowers/specs/2026-12-21-knock-recall-design.md`

## Global Constraints
- Status values exactly: `"alive"`, `"knocked"`, `"down"`, `"out"`. Status event types exactly: `"knock"`, `"revive"`, `"recall"`.
- Bar colours: alive `bg-brand`, knocked `bg-live`, down `bg-down` (new token), out `bg-field-line`.
- Never write `#hex` in a component. Add `--color-down: #5b6660;` (dark grey) to `frontend/src/app/globals.css` first.
- Every write stores `source: "admin" | "api"`. Points are calculated only in the backend; knocks never change points.
- `MatchPlayerStat.alive` stays and means "still in the game" (`alive` or `knocked`).
- Old data has no `status`: read it as `alive ? "alive" : "out"`.
- No writes to the live Atlas database from tests or by hand. The index migration script is written and tested here, but only run after the owner says yes.
- Real buttons, alt/aria labels, works on a phone.

## Review Focus
1. An old finished match (no `status` saved) must show survivors as alive and the dead as out, never dark grey: pinned in Task 1 (`statusOf`) and Task 4 (`lineStatus`).
2. Recall switched Off and then On again mid-match: down players go out, then back to down; nobody who used their recall comes back: pinned in Task 1.
3. A knocked player killed when no teammate is alive or knocked: every down teammate becomes out, and the team can then get a placement: pinned in Task 1.
4. A recalled player killed a second time must save (life 2), not hit the old unique index: pinned in Task 1 (`victimLife`) and Task 3 (index migration).
5. Undo of a recall puts the player back to down with the same kills: pinned in Task 1.

---

### Task 1: Pure live rules (states, checks, undo choice)

**Files:**
- Modify: `backend/src/services/liveRules.js`
- Test: `backend/test/liveRules.test.js`

**Interfaces:**
- Produces:
  - `statusOf(stat) → "alive"|"knocked"|"down"|"out"` (uses `stat.status`, else `stat.alive ? "alive" : "out"`).
  - `victimLife(stat) → 1 | 2` (2 when `stat.recalled` is true).
  - `checkKill({ playerStats, killerId, victimId }) → string|null` (victim must be alive or knocked; killer must be alive).
  - `checkKnock({ playerStats, knockerId, victimId }) → string|null`.
  - `checkRevive({ playerStats, playerId }) → string|null`.
  - `checkRecall({ playerStats, playerId, recallEnabled }) → string|null`.
  - `pickLastAction({ lastEvent, lastStatus, lastPlaced }) → "kill"|"status"|"placement"|null` (highest of `lastEvent.seq`, `lastStatus.seq`, `lastPlaced.placedSeq`).
  - `rebuildMatchStats({ events, statusEvents, playerStats, teamStats, pointsTable, recallEnabled })` → `{ players: [{ _id, teamId, kills, alive, status, recalled }], teams }` (teams unchanged in shape).
- Test players carry `status` (and optional `recalled`), e.g. `player("a1", "A", "knocked")`.

- [ ] **Step 1: Write the failing tests** (replace the old kill test's helper so `player(id, team, status = "alive", recalled = false)` returns `{ _id: "s-"+id, playerId, teamId, status, alive: status === "alive" || status === "knocked", recalled }`; keep the placement, finish and env tests passing by updating their `player(..., false)` calls to `"out"`).

```js
test("statusOf reads old rows from the alive flag", () => {
  assert.equal(statusOf({ alive: true }), "alive");
  assert.equal(statusOf({ alive: false }), "out");
  assert.equal(statusOf({ alive: true, status: "knocked" }), "knocked");
  assert.equal(victimLife({}), 1);
  assert.equal(victimLife({ recalled: true }), 2);
});

test("kill: victim alive or knocked, killer alive, other team", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked"), player("b1", "B"), player("b2", "B", "down")];
  const kill = (killerId, victimId) => checkKill({ playerStats: stats, killerId, victimId });
  assert.equal(kill("b1", "a2"), null); // finishing a knocked player
  assert.equal(kill("a2", "b1"), "A knocked player cannot be the killer");
  assert.equal(kill("a1", "b2"), "The victim is already eliminated");
  assert.equal(kill(null, "a2"), null);
});

test("knock: two players of different teams, both alive", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked"), player("b1", "B"), player("b2", "B", "out")];
  const knock = (knockerId, victimId) => checkKnock({ playerStats: stats, knockerId, victimId });
  assert.equal(knock("a1", "b1"), null);
  assert.equal(knock("a1", "a2"), "Only a player who is alive can be knocked");
  assert.equal(knock("a1", "b2"), "Only a player who is alive can be knocked");
  assert.equal(knock("a2", "b1"), "The knocker must be alive");
  assert.equal(knock("b1", "x9"), "The victim is not playing in this match");
  assert.equal(knock("x9", "b1"), "The knocker is not playing in this match");
  assert.equal(checkKnock({ playerStats: [...stats, player("a3", "A")], knockerId: "a3", victimId: "a1" }), "A player cannot knock a teammate");
});

test("revive needs a knocked player", () => {
  const stats = [player("a1", "A"), player("a2", "A", "knocked")];
  assert.equal(checkRevive({ playerStats: stats, playerId: "a2" }), null);
  assert.equal(checkRevive({ playerStats: stats, playerId: "a1" }), "Only a knocked player can be revived");
  assert.equal(checkRevive({ playerStats: stats, playerId: "x9" }), "This player is not playing in this match");
});

test("recall: switch on, a down player, an alive teammate", () => {
  const stats = [player("a1", "A"), player("a2", "A", "down"), player("b1", "B", "knocked"), player("b2", "B", "down")];
  const recall = (playerId, recallEnabled = true) => checkRecall({ playerStats: stats, playerId, recallEnabled });
  assert.equal(recall("a2"), null);
  assert.equal(recall("a2", false), "Recall is off for this match");
  assert.equal(recall("a1"), "This player cannot be recalled");
  assert.equal(recall("b2"), "A teammate must be alive to recall");
});

test("undo picks the highest action number of kills, status events and placements", () => {
  assert.equal(pickLastAction({ lastEvent: null, lastStatus: null, lastPlaced: null }), null);
  assert.equal(pickLastAction({ lastEvent: { seq: 4 }, lastStatus: { seq: 5 }, lastPlaced: null }), "status");
  assert.equal(pickLastAction({ lastEvent: { seq: 6 }, lastStatus: { seq: 5 }, lastPlaced: { placedSeq: 2 } }), "kill");
  assert.equal(pickLastAction({ lastEvent: null, lastStatus: { seq: 1 }, lastPlaced: { placedSeq: 3 } }), "placement");
});
```

Replay test (`"replay: knock, kill, recall and wipe give the four states"`), two teams of two (A: a1 a2, B: b1 b2), pointsTable `[10, 6]`, team B placement null:
- status knock a1→b1 (seq 1, `byPlayerId: "a1"`), kill a1→b1 (seq 2), `recallEnabled: true` → b1 `status: "down"`, b2 `"alive"`, a1 `kills: 1`.
- add status recall b1 (seq 3): b1 `"alive"`, `recalled: true`, a1 still `kills: 1`.
- add kill a2→b1 (seq 4): b1 `"out"` (recall used), a2 `kills: 1`.
- with only seq 1–2 and `recallEnabled: false`: b1 `"out"`; same events with `true` again: `"down"` (switch off then on).
- with seq 1–2 plus kill a1→b2 (seq 5): b1 `"out"` (team wiped), b2 `"out"`, both `alive: false`.
- knock only (seq 1): b1 `"knocked"`, `alive: true`; plus revive b1 (seq 6): `"alive"`.
- Undo of recall = same events without seq 3: b1 back to `"down"`, a1 `kills: 1`.
- Team totals: A finishPts equals A's kills.

- [ ] **Step 2: Run to see them fail**

Run: `cd backend && node --test test/liveRules.test.js`
Expected: FAIL (`statusOf` / `checkKnock` not exported).

- [ ] **Step 3: Implement the rules in `backend/src/services/liveRules.js`**

Replay rule (the one algorithm the tests do not fully determine):
```
merge events (type "kill") and statusEvents by seq
per player: status "alive", kills 0, recalled false
kill   → killer.kills++ ; victim.status = "dead"
knock  → victim "knocked" ; revive → "alive" ; recall → "alive", recalled = true
then per team: inGame = some player alive or knocked
  "dead" → recallEnabled && !recalled && inGame ? "down" : "out"
alive flag = status is "alive" or "knocked"
```
Old kill events without `seq` sort before all others (treat missing seq as 0). Messages exactly as in the tests.

- [ ] **Step 4: Run the tests**

Run: `cd backend && node --test test/liveRules.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/liveRules.js backend/test/liveRules.test.js
git commit -m "feat: live rules for knock, revive, recall and four player states"
```

---

### Task 2: Models, live service and kill feed

**Files:**
- Create: `backend/src/models/StatusEvent.js`
- Modify: `backend/src/models/index.js`, `KillEvent.js`, `Match.js`, `MatchPlayerStat.js`
- Modify: `backend/src/services/liveMatchService.js`, `matchService.js`, `matchTable.js`
- Test: `backend/test/matchTable.test.js`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  - `StatusEvent` model: `{ matchId (requiredRef Match), playerId (requiredRef Player), byPlayerId (optionalRef Player), type: enum ["knock","revive","recall"] required, time (count, required), seq (count, required), source }`, index `{ matchId: 1, seq: -1 }`.
  - `KillEvent.life: { type: Number, min: 1, default: 1 }`; unique index `{ matchId: 1, victimId: 1, life: 1 }` replaces `{ matchId: 1, victimId: 1 }`.
  - `Match.recallEnabled: { type: Boolean, default: false }`.
  - `MatchPlayerStat.status: { type: String, enum: [the four], default: "alive" }`, `recalled: { type: Boolean, default: false }`.
  - Service: `recordKnock(matchId, { knockerId, victimId }, source)`, `recordRevive(matchId, { playerId }, source)`, `recordRecall(matchId, { playerId }, source)`, `setRecallEnabled(matchId, recallEnabled, source)`; all return `getControlState` shape and announce the change. `recordKill` saves `life: victimLife(victimStat)`. `undoLastAction` handles `"status"` with text `Undid knock: A → B`, `Undid revive: B`, `Undid recall: B`.
  - Match JSON: player line gets `status: statusOf(stat)`; match gets `recallEnabled: Boolean(match.recallEnabled)`. A finished match maps `down` to `out` (no recall after the end).
  - `buildKillFeed({ events, knocks, teamStats, playerStats })`: each item has `type: "kill" | "knock"`; knock items have `killer` = knocker and `teamEliminated: null`. Sorted by time, then seq, newest first.

- [ ] **Step 1: Failing feed test** in `matchTable.test.js`: `"kill feed mixes in knocks, newest first"`: one knock (time 30, seq 1, a1 knocks b1) and one kill (time 40, seq 2, a1 kills b1) → `feed.map(f => f.type)` is `["kill", "knock"]`, `feed[1].killer.ign` is a1's ign, `feed[1].teamEliminated` is `null`. Update the existing feed test call to pass `knocks: []`.
- [ ] **Step 2:** `cd backend && node --test test/matchTable.test.js` → FAIL (no `type`).
- [ ] **Step 3:** Implement models, `buildKillFeed`, `getKillFeed` (loads `StatusEvent.find({ matchId, type: "knock" })`), the service functions (same pattern as `recordKill`: find live match → check rule → `nextActionSeq` → create event → `rebuildMatch` → `afterChange`). `rebuildMatch` loads status events and passes `match.recallEnabled`, and saves `{ kills, alive, status, recalled }`. Duplicate key on a kill still → 409 "The victim is already eliminated".
- [ ] **Step 4:** `cd backend && npm test` → all pass.
- [ ] **Step 5: Commit** `feat: knock, revive and recall events in the live match service`

---

### Task 3: Admin routes, index migration, docs

**Files:**
- Modify: `backend/src/routes/admin.js`, `backend/package.json`
- Create: `backend/src/scripts/migrateKillIndex.js`
- Modify: `README.md` (API rows), `CLAUDE.md` (data model: `StatusEvent`, four states), `backend/ADAPTER.md` (one line: knocks are not read yet)
- Test: `backend/test/admin.test.js`

**Interfaces:**
- Consumes: Task 2 service functions.
- Produces routes:
  - `POST /api/admin/matches/:id/knocks` `{ knockerId, victimId, source? }`
  - `POST /api/admin/matches/:id/revives` `{ playerId, source? }`
  - `POST /api/admin/matches/:id/recalls` `{ playerId, source? }`
  - `PATCH /api/admin/matches/:id` accepts `{ recallEnabled }` (boolean) or `{ zonePhase }`.
  - `npm run migrate:kill-index` → `KillEvent.syncIndexes()` + `StatusEvent.syncIndexes()`, prints the dropped index names.

- [ ] **Step 1: Failing 400 cases** added to `"bad input is rejected with 400"`:
  - knocks `{ knockerId: "x", victimId: MATCH }` → `"knockerId is not a valid id"`
  - knocks `{ victimId: MATCH }` → `"knockerId is not a valid id"` (required)
  - revives `{}` → `"playerId is not a valid id"`
  - recalls `{ playerId: MATCH, source: "x" }` → `'source must be "admin" or "api"'`
  - PATCH `{ recallEnabled: "yes" }` → `"recallEnabled must be true or false"`
- [ ] **Step 2:** `cd backend && node --test test/admin.test.js` → FAIL (404s).
- [ ] **Step 3:** Implement routes and the script (pattern of `migratePlayerGame.js`; connect, sync, log, disconnect). Do **not** run the script against Atlas.
- [ ] **Step 4:** `cd backend && npm test` → all pass.
- [ ] **Step 5: Commit** `feat: admin routes for knock, revive, recall and the recall switch`

---

### Task 4: Public site: four colours, badges, legend, knocks in the feed

**Files:**
- Create: `frontend/src/lib/playerStatus.js`, `frontend/src/components/match/AliveLegend.js`
- Modify: `frontend/src/app/globals.css` (`--color-down`), `frontend/src/components/match/AliveBars.js`, `MatchPointsTable.js`, `KillFeed.js`, `frontend/src/app/[game]/page.js`
- Test: `frontend/test/playerStatus.test.mjs`

**Interfaces:**
- Produces:
  - `lineStatus(line) → status` (`line.status ?? (line.alive ? "alive" : "out")`).
  - `barStatuses(players, total = 4) → status[]`: sorted alive, knocked, down, out; padded with `"out"` to `max(total, players.length)`.
  - `STATUS_BADGE`: `{ alive: "Alive", knocked: "Knocked", down: "Eliminated · can be recalled", out: "Eliminated" }`.
  - `AliveBars({ players })` (replaces `alive`/`total` props); aria-label like `"2 alive, 1 knocked, 1 eliminated"` (zero counts left out).
  - `AliveLegend()`: four swatches + labels Alive · Knocked · Can recall · Eliminated.

- [ ] **Step 1: Failing tests** in `playerStatus.test.mjs`:
```js
assert.equal(lineStatus({ alive: false }), "out");
assert.equal(lineStatus({ alive: true, status: "down" }), "down");
assert.deepEqual(barStatuses([{ status: "out" }, { status: "alive" }, { status: "knocked" }, { status: "down" }]), ["alive", "knocked", "down", "out"]);
assert.deepEqual(barStatuses([{ alive: true }, { alive: false }]), ["alive", "out", "out", "out"]);
assert.equal(STATUS_BADGE.down, "Eliminated · can be recalled");
```
- [ ] **Step 2:** `cd frontend && npm test` → FAIL (module missing).
- [ ] **Step 3:** Implement. Badge colours: alive `bg-brand-soft text-brand`, knocked `bg-live-soft text-live-dark`, down `bg-down text-white`, out `bg-page text-muted`. `AliveLegend` under the live `MatchPointsTable` and under the home featured table. Knock line in `KillFeed`: `<b>A</b> <span className="text-live">knocked</span> <b>B</b>`. Empty text stays "No kills yet."
- [ ] **Step 4:** `cd frontend && npm test && npm run lint && npm run build` → pass.
- [ ] **Step 5: Commit** `feat: four player colours, knocked badge and knocks in the kill feed`

---

### Task 5: Admin live control: knock mode, recall mode, recall switch

**Files:**
- Create: `frontend/src/components/admin/liveClick.js`
- Modify: `frontend/src/components/admin/LiveControl.js`
- Test: `frontend/test/liveClick.test.mjs`

**Interfaces:**
- Consumes: `lineStatus` (Task 4); routes (Task 3).
- Produces: `decideClick({ mode, selection, status, playerId, teamId }) → { type, ... }` where `mode` is `"kill" | "knock" | "recall"`, `selection` is `null | { playerId, teamId } | { zone: true }`, and `type` is one of `"select"`, `"clear"`, `"kill"`, `"knock"`, `"revive"`, `"recall"`, `"error"` (with `message`).

- [ ] **Step 1: Failing tests** in `liveClick.test.mjs`:
  - kill mode, no selection, alive → `select`; knocked → `error` "A knocked player cannot be the killer"; down/out → `error` "This player is eliminated".
  - kill mode, selection a1 (team A), click knocked b1 → `kill`; click same player → `clear`; click teammate → `select` (changes killer).
  - zone selection, click knocked b1 → `kill` with killer null.
  - knock mode, no selection, knocked → `revive`; alive → `select`; with selection, click alive enemy → `knock`; click knocked enemy → `error` "Only a player who is alive can be knocked".
  - recall mode, down → `recall`; anything else → `error` "Only a dark grey player can be recalled".
- [ ] **Step 2:** `cd frontend && npm test` → FAIL.
- [ ] **Step 3:** Implement `decideClick`, then wire `LiveControl`: `mode` state; buttons **Knock (K)**, **Recall (R)** (shown only when `match.recallEnabled`), **Recall On/Off** switch (`PATCH { recallEnabled }`, `aria-pressed`); keys K and R toggle modes, Esc → kill mode and clears the selection; instruction line per mode; player button styles: knocked `border-live text-live`, down `bg-down text-white`, out `bg-page text-muted line-through`; out buttons disabled, down buttons enabled only in recall mode. Admin feed shows knock lines like the public feed.
- [ ] **Step 4:** `cd frontend && npm test && npm run lint && npm run build` → pass.
- [ ] **Step 5: Commit** `feat: knock and recall in the admin live control`

---

## After all tasks
- `cd backend && npm test`; `cd frontend && npm test && npm run lint && npm run build`: all pass.
- Ask the owner before running `npm run migrate:kill-index` against Atlas (after the backend deploy, before the next live match).
