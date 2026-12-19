# Manage Part 2 (Tournaments + Matches) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the admin create and run a tournament series from the admin panel: details, stages, a position-points table that locks, a team list per stage (and per match), bulk match scheduling, and finishing the series with a champion.

**Architecture:** Pure rule functions in `backend/src/services/manage/tournamentRules.js` (unit-tested, no database) decide what is allowed. Input parsers live in `backend/src/utils/tournamentInput.js`. Two thin services (`tournamentAdmin.js`, `matchAdmin.js`) apply them to MongoDB, using transactions for multi-document writes. Routes are added to the existing `createManageRouter()` behind `requireAdmin`. The live match service picks a match's teams from match → stage → tournament. The admin frontend gets a Tournaments tab with a list, a new-tournament form and a tournament page with sections.

**Tech Stack:** Express 5, Mongoose 9, `node --test`; Next.js 16 App Router, React 19, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-19-manage-section-design.md` (Rules → Tournaments, Matches; "Part 2 update: teams per stage"; Part 2 of "Build in three parts")

## Global Constraints

- All rules are enforced in the backend; the frontend only shows the backend's `{ error }` message.
- Errors: 400 bad input, 404 missing, 409 a rule blocks the change. Shape `{ "error": "message" }`.
- History is never changed: finished matches, their stats, positions points already stored, and past tables stay as they are.
- No edit may break a **live** match.
- Empty `stage.teamIds` = all the tournament's teams; empty `match.teamIds` = all the stage's teams. Existing data needs no migration.
- Game of a tournament never changes. Only teams of the tournament's game can be added.
- Points table editable until the tournament's first match starts, then locked.
- Only `upcoming` matches can be edited or deleted. Match number is unique per stage.
- Status `upcoming → ongoing` happens automatically when the first match starts. `completed` is set by the admin with a champion; the champion team gets the achievement `{ place: "Champion", event: <tournament name>, date: endDate }` once.
- Live match control shows up to 16 teams on one 1366×768 screen without scrolling.
- Never show the text "WWCD". Replies to the owner in Hinglish; code, comments and docs in English. Commit after each task; push only with the owner's yes. Ask before writing to the live Atlas database.

## Review Focus

1. Starting a match whose stage list holds a team with **no starters** (all Substitutes or no players) → 409 naming the team, the match stays `upcoming`. (Task 1 `checkStartable`, Task 2)
2. Removing from a stage a team that **already played** in that stage (or from the series a team that played anywhere in it) → 409 naming the team, nothing saved. (Task 1 `teamRemovalBlock`)
3. Bulk schedule whose numbers **clash** with existing matches of the stage (e.g. first number 5 when 1–6 exist) → 409 listing the clashing numbers, nothing saved. (Task 1 `numberClashes`)
4. Editing the points table after the first match started → 409 "The points table is locked because a match has started"; editing other details in the same form still works when the table is unchanged. (Task 1 `pointsTableChange`)
5. Finishing a tournament twice → the champion achievement is added only once. (Task 1 `withChampionAchievement`)

---

### Task 1: Tournament rules (pure functions)

**Files:**
- Create: `backend/src/services/manage/tournamentRules.js`
- Test: `backend/test/tournamentRules.test.js`

**Interfaces:**
- Produces (all pure, ids may be ObjectIds or strings; compare with `String()`):
  - `resolveMatchTeamIds({ match, stage, tournament }) → id[]` — `match.teamIds` if non-empty, else `stage.teamIds` if non-empty, else `tournament.teamIds`.
  - `stageTeamIds(stage, tournament) → id[]` — `stage.teamIds` if non-empty, else `tournament.teamIds`.
  - `checkStartable({ teams: [{ _id, name, starterCount }] }) → string | null`
  - `teamRemovalBlock({ before: id[], after: id[], playedIds: id[], teamNames: Map<string,string>, where: string }) → string | null`
  - `pointsTableChange({ current: number[], next: number[] | undefined, started: boolean }) → string | null`
  - `stageChanges({ current: [{ _id, name }], next: [{ _id?, name }], stageIdsWithMatches: id[] }) → { error: string } | { stages: [{ _id?, name, order }] }`
  - `buildSchedule({ count, firstNumber, firstStart: Date, gapMinutes, maps: string[] }) → [{ number, startTime: Date, map }]`
  - `numberClashes(existing: number[], wanted: number[]) → number[]`
  - `withChampionAchievement(achievements, { event, date }) → achievements` (same array contents if already there)

- [ ] **Step 1: Write the failing tests** in `test/tournamentRules.test.js`:

```js
test("match teams come from match, else stage, else tournament", () => {
  const tournament = { teamIds: ["a", "b", "c"] };
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: [] }, stage: { teamIds: [] }, tournament }), ["a", "b", "c"]);
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: [] }, stage: { teamIds: ["a", "b"] }, tournament }), ["a", "b"]);
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: ["b"] }, stage: { teamIds: ["a", "b"] }, tournament }), ["b"]);
  assert.deepEqual(stageTeamIds({ teamIds: undefined }, tournament), ["a", "b", "c"]);
});

test("a match needs 2 teams and every team needs a starter", () => {
  assert.equal(checkStartable({ teams: [{ _id: "a", name: "Alpha", starterCount: 4 }] }), "A match needs at least 2 teams");
  assert.equal(
    checkStartable({ teams: [{ _id: "a", name: "Alpha", starterCount: 4 }, { _id: "b", name: "Bravo", starterCount: 0 }] }),
    "Bravo has no players who are not Substitutes. Add players or remove the team from this match.",
  );
  assert.equal(checkStartable({ teams: [{ _id: "a", name: "A", starterCount: 1 }, { _id: "b", name: "B", starterCount: 4 }] }), null);
});

test("a team that played cannot be removed", () => {
  const teamNames = new Map([["a", "Alpha"], ["b", "Bravo"]]);
  assert.equal(teamRemovalBlock({ before: ["a", "b"], after: ["a"], playedIds: ["b"], teamNames, where: "Grand Finals" }),
    "Bravo has played in Grand Finals, so it cannot be removed");
  assert.equal(teamRemovalBlock({ before: ["a", "b"], after: ["a"], playedIds: [], teamNames, where: "Grand Finals" }), null);
  assert.equal(teamRemovalBlock({ before: ["a"], after: ["a", "b"], playedIds: ["a"], teamNames, where: "x" }), null);
});

test("points table locks once a match has started", () => {
  assert.equal(pointsTableChange({ current: [10, 6], next: [15, 12], started: true }), "The points table is locked because a match has started");
  assert.equal(pointsTableChange({ current: [10, 6], next: [10, 6], started: true }), null);
  assert.equal(pointsTableChange({ current: [10, 6], next: undefined, started: true }), null);
  assert.equal(pointsTableChange({ current: [10, 6], next: [15, 12], started: false }), null);
});

test("stages: renamed and reordered freely, a stage with matches cannot be removed", () => {
  const current = [{ _id: "s1", name: "League" }, { _id: "s2", name: "Finals" }];
  assert.deepEqual(stageChanges({ current, next: [{ _id: "s2", name: "Grand Finals" }, { _id: "s1", name: "League" }, { name: "Semis" }], stageIdsWithMatches: ["s1"] }),
    { stages: [{ _id: "s2", name: "Grand Finals", order: 1 }, { _id: "s1", name: "League", order: 2 }, { name: "Semis", order: 3 }] });
  assert.deepEqual(stageChanges({ current, next: [{ _id: "s2", name: "Finals" }], stageIdsWithMatches: ["s1"] }),
    { error: "League has matches, so it cannot be deleted" });
  assert.deepEqual(stageChanges({ current, next: [{ _id: "s9", name: "X" }], stageIdsWithMatches: [] }), { error: "Unknown stage s9" });
  assert.deepEqual(stageChanges({ current, next: [{ name: "A" }, { name: "a " }], stageIdsWithMatches: [] }), { error: 'Stage name "a" is used twice' });
});

test("bulk schedule numbers, times and maps", () => {
  const firstStart = new Date("2026-12-21T12:30:00Z");
  const rows = buildSchedule({ count: 4, firstNumber: 7, firstStart, gapMinutes: 45, maps: ["Erangel", "Miramar", "Sanhok"] });
  assert.deepEqual(rows.map((r) => r.number), [7, 8, 9, 10]);
  assert.deepEqual(rows.map((r) => r.map), ["Erangel", "Miramar", "Sanhok", "Erangel"]);
  assert.equal(rows[3].startTime.toISOString(), "2026-12-21T14:45:00.000Z");
  assert.deepEqual(numberClashes([1, 2, 3, 4, 5, 6], [5, 6, 7]), [5, 6]);
});

test("champion achievement is added once", () => {
  const date = new Date("2026-12-25T00:00:00Z");
  const once = withChampionAchievement([], { event: "Campus Cup", date });
  assert.deepEqual(once, [{ place: "Champion", event: "Campus Cup", date }]);
  assert.equal(withChampionAchievement(once, { event: "Campus Cup", date }).length, 1);
});
```

- [ ] **Step 2: Run** `cd backend && node --test test/tournamentRules.test.js`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the functions in `src/services/manage/tournamentRules.js` with the signatures above. Stage names are trimmed and compared case-insensitively; `order` is the 1-based position in `next`. `buildSchedule` adds `gapMinutes * (i)` minutes to `firstStart` and takes `maps[i % maps.length]`.
- [ ] **Step 4: Run** `node --test test/tournamentRules.test.js`, then `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: tournament rules for stages, teams, schedule and champion`

### Task 2: Teams per stage and match in the data and the live match

**Files:**
- Modify: `backend/src/models/Tournament.js` (stage `teamIds: [requiredRef("Team")]`, default `[]`), `backend/src/models/Match.js` (`teamIds: [requiredRef("Team")]`, default `[]`)
- Modify: `backend/src/services/liveMatchService.js` (`startMatch`), `backend/src/services/tournamentService.js` (`getStandings`, `getTournament` stage info)
- Test: `backend/test/tournamentRules.test.js` (already covers the rules this task calls)

**Interfaces:**
- Consumes: `resolveMatchTeamIds`, `stageTeamIds`, `checkStartable` (Task 1).
- Produces: `startMatch` behavior used by the admin and the YouTube adapter (unchanged signature `startMatch(matchId, source)`).

- [ ] **Step 1: Change `startMatch`:** before switching the match to `live`, load match + tournament, resolve team ids with `resolveMatchTeamIds`, count starters per team (players with `teamId` in the list and `role ≠ Substitute`), and throw `conflict(checkStartable(...))` when it returns a message. Then do the existing atomic `upcoming → live` update and insert stats only for the resolved teams. After a successful start, `Tournament.updateOne({ _id, status: "upcoming" }, { status: "ongoing" })`.
- [ ] **Step 2: Change `getStandings`:** the table's team set is `stageTeamIds(stage, tournament)` plus every team with stats in the stage's finished matches (replaces `tournament.teamIds`).
- [ ] **Step 3: Run** `npm test`. Expected: all PASS (seed test still builds; stage/match `teamIds` default to `[]`).
- [ ] **Step 4: Commit** `feat: matches take their teams from the match, stage or tournament`

### Task 3: Tournament and schedule input parsers

**Files:**
- Create: `backend/src/utils/tournamentInput.js`
- Test: `backend/test/tournamentInput.test.js`

**Interfaces:**
- Produces:
  - `parseTournamentInput(body, { partial }) → { name?, startDate?, endDate?, prizePool?, pointsTable?, stages? }` — `name` required text ≤ 80; dates `YYYY-MM-DD` (reuse `parseOptionalDate` from `manageInput.js`, but required here); `endDate` before `startDate` → 400 "endDate cannot be before startDate" (only when both are sent); `prizePool` optional text ≤ 40; `pointsTable` array of 1–32 integers 0–100 ("pointsTable must be 1 to 32 whole numbers from 0 to 100"); `stages` array of 1–10 `{ _id?, name }` with `name` required text ≤ 40 and `_id` checked with `parseId` when present ("A tournament needs at least one stage" when empty).
  - `parseTeamLists(body) → { teamIds: id[], stages: [{ stageId, teamIds: id[] }] }` — every id through `parseId`; duplicates in one list → 400 "A team is listed twice".
  - `parseSchedule(body) → { stageId, count, firstNumber, firstStart: Date, gapMinutes, maps: string[] }` — `count` 1–30, `firstNumber` 1–999, `gapMinutes` 0–600, `firstStart` an ISO date-time string ("firstStart must be a date and time"), `maps` 1–10 non-empty texts ≤ 30.
  - `parseMatchEdit(body) → { number?, map?, startTime?, teamIds? }` (partial).

- [ ] **Step 1: Write failing tests** (`test/tournamentInput.test.js`), asserting `HttpError` status 400 and exact messages:
  - `parseTournamentInput({ name: "Campus Cup", startDate: "2026-12-21", endDate: "2026-12-20", pointsTable: [10], stages: [{ name: "Finals" }] }, { partial: false })` throws "endDate cannot be before startDate".
  - `pointsTable: [10, -1]` and `pointsTable: []` throw the pointsTable message; `stages: []` throws "A tournament needs at least one stage".
  - A valid body returns trimmed names and `Date` objects; `parseTournamentInput({ prizePool: "₹5L" }, { partial: true })` returns only `{ prizePool: "₹5L" }`.
  - `parseTeamLists({ teamIds: [A, A], stages: [] })` throws "A team is listed twice".
  - `parseSchedule({ stageId: S, count: 31, ... })` throws "count must be a whole number from 1 to 30"; `firstStart: "tomorrow"` throws "firstStart must be a date and time"; a valid body returns numbers and a `Date`.
- [ ] **Step 2: Run** `node --test test/tournamentInput.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the parsers, reusing `parseInteger`, `parseId`, `HttpError` from `utils/http.js` and the text helpers' style from `manageInput.js` (export the helpers you reuse from `manageInput.js` rather than copying them).
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: input checks for tournaments and match schedules`

### Task 4: Tournament admin API

**Files:**
- Create: `backend/src/services/manage/tournamentAdmin.js`
- Modify: `backend/src/routes/manage.js`
- Test: `backend/test/admin.test.js` (add one test)

**Interfaces:**
- Consumes: Task 1 rules, Task 3 parsers, `findGameByCode`, `getStandings`.
- Produces (routes, all under `/api/admin`):
  - `GET /tournaments/:id` → `{ tournament: { _id, name, status, startDate, endDate, prizePool, pointsTable, game: { code, name }, stages: [{ _id, name, order, teamIds }], teamIds, championTeamId }, teams: [{ _id, name, shortName, logo, starterCount }] (all teams of the game, sorted by name), matches: [{ _id, stageId, number, map, startTime, status, teamIds }], startedStageIds, playedTeamIdsByStage: { [stageId]: id[] }, pointsTableLocked, suggestedChampionId }`
  - `POST /tournaments` `{ game, name, startDate, endDate, prizePool?, pointsTable, stages: [{ name }] }` → 201 tournament (status `upcoming`, `teamIds: []`)
  - `PATCH /tournaments/:id` details, `pointsTable`, `stages` → tournament
  - `PUT /tournaments/:id/teams` `{ teamIds, stages: [{ stageId, teamIds }] }` → tournament
  - `POST /tournaments/:id/complete` `{ championTeamId }` → tournament
  - `DELETE /tournaments/:id` → `{ deleted: true }`
- Rules applied: 404 for a missing tournament; `pointsTableChange` with `started` = any live/finished match; `stageChanges` with stages that have any match; `PUT …/teams`: every id must be a team of the tournament's game (400 "That team is in another game"); every stage team must also be in `teamIds` (the service adds it if missing); `teamRemovalBlock` for the series (played = any `MatchTeamStat` of the tournament) and for each stage (played = stats of that stage's matches); unknown `stageId` → 400 "Unknown stage". Complete: a live match → 409 "A match is live. Finish it before completing the tournament."; champion must be in `teamIds` (400 "The champion must be one of the tournament's teams"); sets `status: "completed"`, `championTeamId`, and updates the team's achievements with `withChampionAchievement` in one transaction. Delete: any live/finished match → 409 "<name> has played matches, so it cannot be deleted"; otherwise in one transaction delete its upcoming matches, set `tournamentId: null` on its videos, delete it.

- [ ] **Step 1: Write the failing API test** in `test/admin.test.js`: without a token `POST /api/admin/tournaments` → 401; with a token, `{ game: "PUBG" }` → 400 "game must be one of: BGMI, FREE_FIRE"; `{ game: "BGMI", name: "X", startDate: "2026-12-21", endDate: "2026-12-20", pointsTable: [10], stages: [{ name: "F" }] }` → 400 "endDate cannot be before startDate"; `PUT /api/admin/tournaments/bad-id/teams` → 400 "id is not a valid id"; `POST /api/admin/tournaments/<valid id>/complete` with `{}` → 400 "championTeamId is not a valid id".
- [ ] **Step 2: Run** `node --test test/admin.test.js`. Expected: the new test FAILS (404 route).
- [ ] **Step 3: Implement** the service and routes. Parse everything before any database call (the test has no database).
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: admin API for tournaments, stages, teams and champion`

### Task 5: Match schedule admin API

**Files:**
- Create: `backend/src/services/manage/matchAdmin.js`
- Modify: `backend/src/routes/manage.js`
- Test: `backend/test/admin.test.js` (add one test)

**Interfaces:**
- Consumes: `buildSchedule`, `numberClashes`, `stageTeamIds` (Task 1), `parseSchedule`, `parseMatchEdit` (Task 3).
- Produces:
  - `POST /api/admin/tournaments/:id/matches` (body = `parseSchedule`) → 201 `{ matches: [...] }`. Unknown stage → 400 "Unknown stage"; tournament `completed` → 409 "This tournament is completed"; clashes → 409 "Match numbers 5, 6 already exist in Grand Finals"; all inserted with `insertMany` in one transaction, `status: "upcoming"`, `source: "admin"`.
  - `PATCH /api/admin/matches/:id/schedule` → match. Only `upcoming` (409 "Only an upcoming match can be edited"); new number clash → 409 "Match 7 already exists in Grand Finals"; `teamIds` must each be in `stageTeamIds(stage, tournament)` (400 "A team in this match is not in Grand Finals"); `teamIds: []` means "all the stage's teams".
  - `DELETE /api/admin/matches/:id` → `{ deleted: true }`; only `upcoming` (409 "Only an upcoming match can be deleted").

- [ ] **Step 1: Write the failing API test**: `POST /api/admin/tournaments/<valid id>/matches` with `{ stageId: <valid id>, count: 0, firstNumber: 1, firstStart: "2026-12-21T12:30:00.000Z", gapMinutes: 45, maps: ["Erangel"] }` → 400 "count must be a whole number from 1 to 30"; `PATCH /api/admin/matches/bad/schedule` → 400 "id is not a valid id"; without a token `DELETE /api/admin/matches/<valid id>` → 401.
- [ ] **Step 2: Run** `node --test test/admin.test.js`. Expected: new test FAILS.
- [ ] **Step 3: Implement** the service and routes. Keep the existing `PATCH /api/admin/matches/:id` (zone phase) untouched.
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: admin API to schedule, edit and delete upcoming matches`

### Task 6: Tournaments admin pages — list, new, details, stages and points

**Files:**
- Modify: `frontend/src/components/admin/AdminTabs.js` (tabs: Matches | Tournaments | Teams | Players)
- Create: `frontend/src/components/admin/manage/TournamentList.js`, `TournamentForm.js` (new), `TournamentEditor.js` (loads `GET /admin/tournaments/:id`, section switcher), `TournamentDetails.js` (details + points table + stages), `frontend/src/app/admin/tournaments/page.js`, `new/page.js`, `[id]/page.js`

**Interfaces:**
- Consumes: Task 4 routes; public `GET /api/tournaments?game=`; `AdminGameSwitch`, `FormField` helpers.
- Produces: `TournamentEditor` with sections `Details | Teams | Matches | Finish`, each a component receiving `{ data, reload }` where `data` is the `GET /admin/tournaments/:id` body and `reload()` refetches.

- [ ] **Step 1: Build** the list (game switch; rows: name, status badge, dates, team count, stage count, Edit; `+ New tournament`), the new form (name, start date, end date, prize pool, points table as one text input "10, 6, 5, 4, 3, 2, 1, 1" split on commas, stages as add/remove rows defaulting to `League Stage, Semi Finals, Grand Finals`), and the Details section (same fields; stages can be renamed, reordered with ↑/↓ buttons, added, removed; the points table input is read-only with the note "Locked because a match has started" when `pointsTableLocked`).
- [ ] **Step 2: Run** `cd frontend && npm run lint && npm run build`. Expected: both pass; `/admin/tournaments`, `/admin/tournaments/new`, `/admin/tournaments/[id]` listed.
- [ ] **Step 3: Commit** `feat: admin pages for tournaments`

### Task 7: Tournament page — Teams, Matches and Finish sections

**Files:**
- Create: `frontend/src/components/admin/manage/TournamentTeams.js`, `TournamentMatches.js`, `TournamentFinish.js`
- Modify: `frontend/src/components/admin/manage/TournamentEditor.js`

**Interfaces:**
- Consumes: Task 4 `PUT …/teams`, `POST …/complete`; Task 5 routes; `data` from Task 6.

- [ ] **Step 1: Build Teams:** a series checklist of all the game's teams (with a "0 starters" warning badge where `starterCount` is 0) and, per stage, a checklist limited to ticked series teams, a count in each heading ("Grand Finals (16)"), a "Copy from" select that copies another stage's list, "All series teams" meaning an empty list. Teams in `playedTeamIdsByStage` are ticked and disabled. One **Save teams** button sends `PUT …/teams`.
- [ ] **Step 2: Build Matches:** a bulk form (stage, how many, first number defaulting to the stage's highest number + 1, first start as `datetime-local` sent as `new Date(value).toISOString()`, gap minutes default 45, maps text "Erangel, Miramar, Sanhok" for BGMI and "Bermuda, Purgatory, Kalahari" for Free Fire) with a preview list of the rows it will create, then the stage-grouped match list (number, map, date/time, status). Upcoming rows have Edit (number, map, start time, team checklist from the stage's teams, "All stage teams" = empty) and Delete with `confirm()`.
- [ ] **Step 3: Build Finish:** champion select (pre-selected `suggestedChampionId`), **Complete tournament** with `confirm("Complete Campus Cup with Team Phoenix as champion?")`; when completed, shows the champion instead of the form.
- [ ] **Step 4: Run** lint and build. Expected: pass.
- [ ] **Step 5: Commit** `feat: tournament teams per stage, match schedule and finish pages`

### Task 8: Live match control fits 16 teams

**Files:**
- Modify: `frontend/src/components/admin/LiveControl.js`

- [ ] **Step 1:** When the match has more than 12 teams, use a denser grid (`xl:grid-cols-4` → `lg:grid-cols-4 2xl:grid-cols-6`, smaller paddings, player buttons in one row of 4 at `h-8`) so 16 cards fit in about 620 px of height at 1366 px wide. Keep 12-team layout as it is.
- [ ] **Step 2: Run** lint and build. Expected: pass.
- [ ] **Step 3: Commit** `feat: compact live control for matches with more than 12 teams`

### Task 9: Verify on Atlas, docs, ship

**Files:**
- Modify: `README.md` (Admin panel: Tournaments; admin API rows)

- [ ] **Step 1:** With the owner's yes, run a local API smoke script against Atlas: create a test tournament "zz Test Cup" (BGMI, 2 stages), set series 3 teams and stage lists, try removing nothing-played teams (ok), schedule 3 matches, try a clashing schedule (409), edit a match's teams, try starting with a team that has 0 starters only if one exists (skip otherwise), try editing the points table (allowed, not started), then delete the test tournament (its upcoming matches go with it) and check nothing named "zz Test Cup" remains. Do **not** start a match on Atlas.
- [ ] **Step 2: Update README** and run all checks: `cd backend && npm test`; `cd frontend && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 3: Commit** `docs: admin tournaments and matches`; merge and push only after the owner says yes.
