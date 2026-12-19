# Manage Part 1 (Teams + Players) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the admin create, edit, transfer, release and (when there is no history) delete teams and players from the admin panel.

**Architecture:** Pure rule functions (`backend/src/services/manage/rosterRules.js`, unit-tested like `liveRules.js`) decide what is allowed; thin service files apply them to MongoDB; a `manage` router is mounted inside the admin router behind `requireAdmin`. The admin frontend gets section tabs and client-side form pages that call the new APIs through `useAdminApi`.

**Tech Stack:** Express 5, Mongoose 9 (transactions on Atlas), `node --test`; Next.js 16 App Router, React 19, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-19-manage-section-design.md` (Part 1 and the Players / Teams rules)

## Global Constraints

- All rules are enforced in the backend; the frontend only shows the backend's `{ error }` message.
- Errors: 400 bad input, 404 missing, 409 a rule blocks the change. Shape `{ "error": "message" }`.
- History is never deleted or rewritten: old `MatchPlayerStat.teamId` and closed career entries stay as they are.
- Max **4** players per team whose role is not `Substitute` (`MAX_STARTERS = 4`).
- IGN unique per game, compared trimmed and case-insensitive.
- Logo and photo are links: the existing `webUrl` field rule (http/https or `/path`).
- Player roles: `IGL`, `Assaulter`, `Support`, `Sniper`, `Substitute` (existing enum).
- Short name: 2–4 letters/digits, saved uppercase. Quick squad: at most 5 player rows.
- Replies to the owner in Hinglish; code, comments and docs in English. Commit after each task; push only with the owner's yes. Ask before running anything that writes to the live Atlas database.

## Review Focus

1. Transfer to the player's current team, or to a team of the other game → 409 / 400, nothing changes. (Task 2, Task 5)
2. IGN that differs only by case or spaces ("skyline " vs "Skyline"), also between two rows of one quick-squad form → rejected, nothing saved. (Task 2, Task 4)
3. Quick squad with 5 starters, or a later player edit that would make a 5th starter → whole save rejected with the team's name in the message. (Task 2, Task 4)
4. Any roster change for a player who is in a **live** match (transfer, release, role → Substitute, delete) → 409 "… is playing a live match …". (Task 5)
5. Optional fields left empty in a form (DOB, pro debut, photo, hometown) → saved as `null` / `""`, never "Invalid Date" or a 400. (Task 4 parsers test)

---

### Task 1: Player belongs to a game; free agents allowed; link fields

**Files:**
- Modify: `backend/src/models/Player.js`, `backend/src/models/Team.js`, `backend/src/seed/buildSeed.js`, `backend/package.json`
- Create: `backend/src/scripts/migratePlayerGame.js`, `backend/src/scripts/playerGameUpdates.js`
- Test: `backend/test/seed.test.js`, `backend/test/content.test.js` (rename not needed; add cases), `backend/test/migrate.test.js`

**Interfaces:**
- Produces: `Player.gameId` (required ref Game), `Player.teamId` (`optionalRef("Team")`, `null` = free agent), index `{ gameId: 1, ign: 1 }`; `Team.logo` and `Player.photo` use `webUrl`.
- Produces: `playerGameUpdates(players, teams) -> Array<{ playerId, gameId }>` (only players whose `gameId` is missing and whose team is known).
- Produces: npm script `"migrate:player-game": "node src/scripts/migratePlayerGame.js"`.

- [ ] **Step 1: Write failing tests**
  - `seed.test.js`: `"every player has the gameId of its team"` — for each player, `player.gameId === team.gameId` of `player.teamId`.
  - `content.test.js` (model validation file): `"a player may have no team but must have a game"` — `new Player({ gameId, ign: "x", role: "IGL" }).validateSync()` is `undefined`; without `gameId` → `errors.gameId`; `photo: "javascript:alert(1)"` → `errors.photo`; `new Team({ gameId, name: "T", shortName: "TT", logo: "javascript:x" })` → `errors.logo`.
  - `migrate.test.js`: `playerGameUpdates([{ _id: "p1", teamId: "t1" }, { _id: "p2", teamId: "t2", gameId: "g9" }, { _id: "p3", teamId: null }], [{ _id: "t1", gameId: "g1" }])` deep-equals `[{ playerId: "p1", gameId: "g1" }]` (compare with `String()`).
- [ ] **Step 2: Run** `cd backend && npm test` — the three new tests fail.
- [ ] **Step 3: Implement** the model fields, `gameId` in `buildSeed.js` `addTeams` player docs, `playerGameUpdates` in `playerGameUpdates.js` (pure, no imports from models), and `migratePlayerGame.js` that connects, reads players without `gameId` and all teams, applies updates with one `bulkWrite`, prints `Updated N players`, and is safe to run twice.
- [ ] **Step 4: Run** `npm test` — all pass.
- [ ] **Step 5: Commit** `feat: players belong to a game and can be free agents`

### Task 2: Roster rules (pure)

**Files:**
- Create: `backend/src/services/manage/rosterRules.js`
- Test: `backend/test/rosterRules.test.js`

**Interfaces:**
- Produces:
  - `MAX_STARTERS = 4`
  - `ignKey(ign: string) -> string` (trim, lower case)
  - `findDuplicateIgn(igns: string[]) -> string | null` (first IGN that repeats by `ignKey`)
  - `checkStarterLimit({ teamName, teamPlayers: [{ _id, role }], playerId: string | null, role }) -> string | null` — counts starters of the team excluding `playerId`, plus 1 if `role !== "Substitute"`.
  - `transferCareer(careerHistory, { toTeamId: string | null, role, now: Date }) -> careerHistory` — closes the entry with `to == null` (`to = now`), then appends `{ teamId: toTeamId, role, from: now, to: null }` when `toTeamId` is not null. Returns a new array.
  - `setOpenRole(careerHistory, role) -> careerHistory`
  - `playerDeleteBlock({ ign, statCount, killCount }) -> string | null`
  - `teamDeleteBlock({ name, playerCount, tournamentCount, statCount }) -> string | null`

- [ ] **Step 1: Write failing tests** with these exact results:
  - `ignKey("  SkyLine ") === "skyline"`; `findDuplicateIgn(["Ace", "Bolt", " ace"]) === " ace"`; `findDuplicateIgn(["Ace", "Bolt"]) === null`.
  - Team of 4 starters, new player role `Assaulter` → `"Team Phoenix already has 4 starters. Make someone a Substitute first."`; same with role `Substitute` → `null`; editing one of the 4 (its own `playerId`) keeping a starter role → `null`.
  - `transferCareer([{ teamId: "A", role: "IGL", from: d1, to: null }, { teamId: "B", role: "IGL", from: d0, to: d1 }], { toTeamId: "C", role: "IGL", now: d2 })` → first entry has `to: d2`, third entry `{ teamId: "C", role: "IGL", from: d2, to: null }`, second unchanged; with `toTeamId: null` → only the close happens; the input array is not mutated.
  - `setOpenRole` changes only the open entry's role.
  - `playerDeleteBlock({ ign: "Skyline", statCount: 3, killCount: 0 })` → `"Skyline has match history, so it cannot be deleted. Release the player instead."`; all zero → `null`.
  - `teamDeleteBlock({ name: "Team Phoenix", playerCount: 4, tournamentCount: 0, statCount: 0 })` → `"Team Phoenix still has players. Move or release them first."`; `tournamentCount: 1` → `"Team Phoenix is in a tournament, so it cannot be deleted."`; `statCount: 1` → `"Team Phoenix has match history, so it cannot be deleted."` (check players, then tournaments, then history).
- [ ] **Step 2: Run** `npm test` — fail (module missing).
- [ ] **Step 3: Implement** the functions in `rosterRules.js`.
- [ ] **Step 4: Run** `npm test` — pass.
- [ ] **Step 5: Commit** `feat: roster rules for teams and players`

### Task 3: Public reads handle free agents

**Files:**
- Modify: `backend/src/services/playerService.js`, `frontend/src/app/[game]/players/page.js`, `frontend/src/app/[game]/players/[id]/page.js`

**Interfaces:**
- Consumes: `Player.gameId`, nullable `Player.teamId` (Task 1).
- Produces: `GET /api/players?game=` lists players by `gameId` (free agents included, `team: null`); `GET /api/players/:id` returns `team: null` for a free agent and `game` from `player.gameId`.

- [ ] **Step 1: Change** `listPlayers` to filter `{ gameId }` when no `teamId` is given, and `getPlayer` to populate `gameId` directly and allow a missing team.
- [ ] **Step 2: Change the pages:** players search shows "Free agent" (muted text, no link) when `team` is null; player profile header and Biodata "Current team" show "Free agent" without a link.
- [ ] **Step 3: Ask the owner, then run the migration** on Atlas: `cd backend && npm run migrate:player-game` → `Updated 96 players`; run again → `Updated 0 players`. Safe for the deployed site: it only adds a field the old code ignores.
- [ ] **Step 3b: Verify** with a local backend: set one player's `teamId` to null in a scratch script, open `/bgmi/players?search=<ign>` and `/bgmi/players/<id>` → both render, no error in the log; restore the player.
- [ ] **Step 4: Run** `cd backend && npm test`, `cd frontend && npm run lint && npm run build` — pass.
- [ ] **Step 5: Commit** `feat: show free agents on public player pages`

### Task 4: Team admin API (with quick squad)

**Files:**
- Create: `backend/src/utils/manageInput.js`, `backend/src/services/manage/teamAdmin.js`, `backend/src/routes/manage.js`
- Modify: `backend/src/routes/admin.js` (mount after `router.use(requireAdmin(admin))`: `router.use(createManageRouter())`)
- Test: `backend/test/manageInput.test.js`, `backend/test/admin.test.js`

**Interfaces:**
- Consumes: `rosterRules` (Task 2).
- Produces (parsers, all throw `HttpError(400)`):
  - `parseTeamInput(body, { partial }) -> { name?, shortName?, logo?, country?, foundedYear?, achievements? }`
  - `parsePlayerInput(body, { partial }) -> { ign?, realName?, role?, photo?, dateOfBirth?, hometown?, device?, proDebut? }`
  - `parseSquad(rows) -> Array<{ ign, role }>` (0–5 rows)
  - `parseOptionalDate(value, name) -> Date | null` (`""`/null/undefined → null; accepts `YYYY-MM-DD`)
- Produces (service): `createTeam(gameCode, team, squad) -> team with players`, `updateTeam(teamId, changes) -> team`, `deleteTeam(teamId) -> { deleted: true }`.
- Produces (routes): `POST /api/admin/teams` body `{ game, ...team, players?: [{ ign, role }] }`, `PATCH /api/admin/teams/:id`, `DELETE /api/admin/teams/:id`.

- [ ] **Step 1: Write failing tests**
  - `manageInput.test.js`: `parseOptionalDate("", "dateOfBirth") === null`; `parseOptionalDate("2001-03-09", …)` is that date; `"9/3/2001"` → 400 `"dateOfBirth must be a date like 2001-03-09"`; `parseTeamInput({ name: "Team X", shortName: "tx" }, { partial: false }).shortName === "TX"`; `shortName: "TOOLONG"` → `"shortName must be 2 to 4 letters or digits"`; `parsePlayerInput({ ign: "A", role: "Captain" }, …)` → `"role must be one of: IGL, Assaulter, Support, Sniper, Substitute"`; `parsePlayerInput({ ign: "A", role: "IGL", photo: "", dateOfBirth: "" }, …)` gives `photo: ""`, `dateOfBirth: null`; `parseSquad` with 6 rows → `"A squad can have at most 5 players"`.
  - `admin.test.js`: without a token `POST /api/admin/teams` → 401; with a token, `{ game: "PUBG" }` → 400 game error; `{ game: "BGMI", name: "X", shortName: "XX", players: [{ ign: "Ace", role: "IGL" }, { ign: "ace ", role: "Support" }] }` → 400 `"IGN \"ace\" is used twice"` (parsers trim text fields); 5 starter rows → 400 `"A squad can have at most 4 starters; make the 5th a Substitute"`. (All answered before any database call.)
- [ ] **Step 2: Run** `npm test` — fail.
- [ ] **Step 3: Implement** parsers; routes that parse first; `createTeam` checks IGN clashes with existing players of the game (409 `"IGN Ace is already used by another BGMI player"`) and saves team + players in one `mongoose.connection.transaction`, each player with `gameId`, `teamId` and a career entry `{ teamId, role, from: now }`; `updateTeam` checks the name clash (409 `"A BGMI team named Team X already exists"`); `deleteTeam` uses `teamDeleteBlock` with counts from `Player`, `Tournament.teamIds`, `MatchTeamStat`.
- [ ] **Step 4: Run** `npm test` — pass.
- [ ] **Step 5: Commit** `feat: admin API for teams with quick squad`

### Task 5: Player admin API (create, edit, transfer, release, delete)

**Files:**
- Create: `backend/src/services/manage/playerAdmin.js`
- Modify: `backend/src/routes/manage.js`
- Test: `backend/test/admin.test.js`

**Interfaces:**
- Consumes: parsers (Task 4), `rosterRules` (Task 2).
- Produces (service): `createPlayer(gameCode, input, teamId | null)`, `updatePlayer(playerId, changes)`, `transferPlayer(playerId, teamId | null)`, `deletePlayer(playerId)`; all return the saved player (`deletePlayer` → `{ deleted: true }`).
- Produces (routes): `POST /api/admin/players` `{ game, teamId?, ...player }`, `PATCH /api/admin/players/:id`, `POST /api/admin/players/:id/transfer` `{ teamId: string | null }`, `DELETE /api/admin/players/:id`.

- [ ] **Step 1: Write failing tests** (`admin.test.js`, no database): `POST /api/admin/players/not-an-id/transfer` → 400 `"id is not a valid id"`; `{ teamId: 5 }` → 400 `"teamId is not a valid id"`; `POST /api/admin/players` with `{ game: "BGMI", ign: "", role: "IGL" }` → 400 `"ign is required"`.
- [ ] **Step 2: Run** `npm test` — fail.
- [ ] **Step 3: Implement**, with a shared `assertNotInLiveMatch(player)` that finds a `MatchPlayerStat` of this player whose match is `live` → 409 `"<IGN> is playing a live match. Try again after it finishes."`. Used by transfer, delete, and by update when `role` changes. Other checks: target team must exist and have the same `gameId` (400 `"That team is in another game"`); transferring to the current team → 409 `"<IGN> is already in <team>"`; starter limit via `checkStarterLimit` on the target team; IGN clash (409 as in Task 4); role change also runs `checkStarterLimit` and `setOpenRole`; transfer uses `transferCareer`; delete uses `playerDeleteBlock` with counts from `MatchPlayerStat` and `KillEvent` (killer or victim).
- [ ] **Step 4: Run** `npm test` — pass.
- [ ] **Step 5: Commit** `feat: admin API for players with transfer and release`

### Task 6: Admin tabs and Teams pages

**Files:**
- Create: `frontend/src/components/admin/AdminTabs.js`, `frontend/src/components/admin/manage/AdminGameSwitch.js`, `frontend/src/components/admin/manage/FormField.js`, `frontend/src/components/admin/manage/TeamList.js`, `frontend/src/components/admin/manage/TeamForm.js`, `frontend/src/app/admin/teams/page.js`, `frontend/src/app/admin/teams/new/page.js`, `frontend/src/app/admin/teams/[id]/page.js`
- Modify: `frontend/src/app/admin/layout.js` (render `AdminTabs` under `AdminBar`), `frontend/src/components/admin/MatchList.js` (use `AdminGameSwitch`)

**Interfaces:**
- Consumes: Task 4 routes; public `GET /api/teams?game=` and `GET /api/teams/:id`.
- Produces: `AdminGameSwitch({ value, onChange })` (BGMI / Free Fire buttons), `FormField({ label, error?, children })`, tabs `Matches /admin`, `Teams /admin/teams`, `Players /admin/players`; Tournaments and News & Videos tabs come in Parts 2 and 3.

- [ ] **Step 1: Build** the tabs (active by `usePathname`, inside `Suspense`), the team list (search box filters by name, each row: short-name box, name, player count, Edit link, `+ New team` button), the new-team form (name, short name, logo link, country, founded year, up to 5 squad rows with IGN + role select, defaults `IGL, Assaulter, Support, Sniper, Substitute`; empty rows are skipped), and the edit page (same fields without squad, achievements as add/remove rows `{ place, event, date }`, the team's players with links to their admin pages, Delete button with `confirm()`; on 409 shows the message).
- [ ] **Step 2: Verify** with the local backend and the owner's admin login: create "Test Squad" (TS) with 4 players → appears on `/bgmi/teams/<id>`; edit its name; try a duplicate IGN → the backend message shows under the form and the typed values stay; delete is blocked while it has players.
- [ ] **Step 3: Run** `cd frontend && npm run lint && npm run build` — pass.
- [ ] **Step 4: Commit** `feat: admin pages for teams`

### Task 7: Players pages

**Files:**
- Create: `frontend/src/components/admin/manage/PlayerList.js`, `frontend/src/components/admin/manage/PlayerForm.js`, `frontend/src/app/admin/players/page.js`, `frontend/src/app/admin/players/new/page.js`, `frontend/src/app/admin/players/[id]/page.js`

**Interfaces:**
- Consumes: Task 5 routes; public `GET /api/players?game=&search=`, `GET /api/players/:id`, `GET /api/teams?game=`.

- [ ] **Step 1: Build** the list (game switch, search, filter "Free agents only", rows: IGN, team or "Free agent", role, Edit), the new-player form (all bio fields, team select with "No team (free agent)"), and the player page: profile form, **Transfer** select + button (`confirm("Move Skyline to Team X?")`), **Release** button, **Delete** button, and the career list read from `careerHistory`.
- [ ] **Step 2: Verify** locally: create a free agent, transfer into "Test Squad" as Substitute, transfer to another team (starter limit message shows), release, check the public profile shows the career lines and "Free agent"; delete the test player and then the empty "Test Squad".
- [ ] **Step 3: Run** lint and build — pass.
- [ ] **Step 4: Commit** `feat: admin pages for players`

### Task 8: Live database migration, docs, ship

**Files:**
- Modify: `README.md` (Admin panel section: Teams and Players; `npm run migrate:player-game`)

- [ ] **Step 1: Re-run** `cd backend && npm run migrate:player-game` (with the owner's yes) to catch players added since Task 3. Expected: `Updated 0 players` unless new players were created by older code.
- [ ] **Step 2: Smoke-test** the public pages (`/bgmi`, `/bgmi/players`, a player profile, a team page, squads) and the admin pages locally against Atlas; no errors in either log.
- [ ] **Step 3: Update README** and run all checks: `cd backend && npm test`, `cd frontend && npm run lint && npm run build`.
- [ ] **Step 4: Commit** `docs: admin teams and players`; push only after the owner says yes (Render and Vercel redeploy from `main`). Render runs the new backend; the migration must already be done (Task 3), because the new `listPlayers` filters by `gameId`.
