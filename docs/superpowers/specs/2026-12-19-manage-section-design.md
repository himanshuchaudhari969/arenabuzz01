# Admin "Manage" section — design

Date: 2026-12-19 · Status: draft for the owner's approval

## Why

ArenaBuzz must stay up to date the way Cricbuzz does during IPL: when a new tournament or series is about to start, the owner creates it with its own stages, its own position-points table and its teams; players move between teams; matches get scheduled; news belongs to that series. Old tournaments, their tables and every player's history must stay exactly as they were.

Today all of this data comes only from the seed script. The admin panel can only run matches (start, kills, placements, undo, zone, finish, damage). The owner, who runs the site alone, must be able to do everything below from the admin panel, without code and without editing MongoDB by hand.

## Goals

- Create and edit **tournaments**: name, game, dates, prize pool, status, stages, position-points table, participating teams, champion.
- Create and edit **teams**: name, short name, logo link, country, founded year, achievements. Add a whole squad in one form.
- Create and edit **players**: IGN, real name, DOB, hometown, role, device, pro debut, photo link. **Transfer** a player to another team, or **release** them (free agent). Career history updates itself.
- **Schedule matches**: one match or many at once (count, first number, first start time, gap, map rotation). Edit or delete a match until it starts.
- Add, edit and delete **news** and **videos**. A news story or video can belong to a tournament; the tournament page shows its latest news.
- Every rule is enforced in the backend, so bad data is never saved, whatever the form does.

## Non-goals (v1)

- Uploading image files. Logos and photos are **links** (http/https or `/images/...`). Upload (for example Cloudinary) can come later.
- More than one admin, roles or permissions.
- An edit history or audit log.
- Editing results of finished matches (beyond the existing damage/knocks entry).
- Importing from CSV or spreadsheets.
- Changing the public pages' look, except the small additions listed under Part 3.

## Anti-goals (would be a failure even if it works)

- Anything that silently changes **past** points, tables, MVPs or a player's past teams.
- Any edit that can break a **live** match (its squads, its stage, its tournament's points table).
- Deleting something that has match history. History is never deleted; it is released, retired or archived.
- A form that saves half of a change (for example a squad where 2 of 4 players were saved).

## Constraints from the existing code

- Matches, stats, kill events and MVPs point to players, teams, tournaments and stages **by id**. Deleting any of them that has history breaks old pages.
- `MatchTeamStat.positionPts` is stored when a team is placed, using the tournament's `pointsTable` at that time.
- `startMatch` (backend/src/services/liveMatchService.js) copies the tournament's `teamIds` and, per team, the first 4 players whose role is not `Substitute`, sorted by `createdAt`. Squads are locked from then on.
- `Player.teamId` is required, and a player's game is only known through the team. `listPlayers` finds a game's players through its teams.
- The YouTube adapter (backend/src/adapters/youtube) matches players by IGN from the live match roster, so IGN edits before a match are fine.
- Public pages fetch fresh data on every request, so an edit shows up on the site at once.
- Admin routes live in backend/src/routes/admin.js behind `requireAdmin` (JWT). `PATCH /api/admin/matches/:id` already means "set zone phase".
- Field helpers exist in backend/src/models/fields.js: `webUrl` (http/https or a site path), `requiredRef`, `optionalRef`, `count`.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **A. Own admin pages (Next.js) + admin REST APIs and a service layer (Express)** — **chosen** | Most work, but it matches the site, reuses the JWT login, and keeps every rule (career history, delete guards, points-table lock) in one backend service that tests cover. |
| B. Generated admin (AdminJS on Express) | Fast to get forms, but it edits raw model fields, bypasses the service rules, adds its own login, and looks like a different product. |
| C. Headless CMS (Strapi, Sanity) | Powerful editor, but data would live in two systems, needs another server, and breaks "the frontend only talks to our backend". |

The owner left the how to Claude ("soch samajh ke banao"); A was chosen because the rules are the hard part and only A keeps them in our backend.

## Rules (the backend enforces all of these)

**Players**
- A player belongs to one game (new required `gameId`) and to zero or one team (`teamId` becomes optional; `null` = free agent).
- **Transfer** to team T (same game only): the open career entry gets `to = now`; a new entry `{ teamId: T, role, from: now }` is added; `teamId = T`. **Release**: the open entry is closed and `teamId = null`. Old match stats keep their old `teamId`, so past tables never change.
- Changing a player's role also updates the role of their open career entry.
- A team has **at most 4 players whose role is not Substitute**. Saving a 5th non-substitute fails with a clear message ("Team Phoenix already has 4 starters; make someone a Substitute first"). This makes the squad a match takes predictable.
- IGN must be unique among the players of one game (case-insensitive), because the adapter and search find players by IGN.
- A player with **any match history** (MatchPlayerStat or KillEvent) cannot be deleted; release them instead. A player with none can be deleted.
- A player in a **live** match cannot be transferred, released or made a Substitute until that match finishes.

**Teams**
- Name unique per game (already a database index); short name 2–4 letters, saved uppercase.
- A team can be deleted only if it has no players, is in no tournament and has no match history. Otherwise it stays.
- **Quick squad:** creating a team may include up to 5 player rows (IGN + role). Team and players are saved together or not at all (a MongoDB transaction).

**Tournaments**
- Game is chosen at creation and never changes.
- Stages: add, rename and reorder any time. A stage that has matches cannot be deleted.
- **Position-points table** is editable until the tournament's first match starts; after that it is locked (the form shows it read-only and says why).
- Participating teams: add any team of the same game any time before a match is live. A team that has match history in this tournament cannot be removed.
- Status: `upcoming → ongoing` happens **automatically** when the first match of the tournament starts. The admin sets `completed` and picks the champion; the form suggests the #1 team of the last stage's overall table. On completion the champion team gets an achievement `{ place: "Champion", event: <tournament name>, date: endDate }`, added once.
- A tournament can be deleted only if none of its matches has started; its upcoming matches are deleted with it.

**Matches**
- Scheduled into a tournament and one of its stages, with number, map and start time. Number is unique per stage (existing index).
- **Bulk schedule:** stage, how many, first number, first start time, gap in minutes, maps in order (they repeat). All are saved or none.
- Only **upcoming** matches can be edited or deleted.

**News and videos**
- News gets an optional `tournamentId` (same game). Videos already have one.
- Delete is allowed (they have no history attached).
- Links use the existing `webUrl` rule. Team `logo` and player `photo` also switch to `webUrl`.

## Admin API (all behind `requireAdmin`)

| Route | Does |
| --- | --- |
| `POST /api/admin/teams` | Create a team, optionally with `players: [{ ign, role }]` |
| `PATCH /api/admin/teams/:id` · `DELETE` | Edit · delete (rules above) |
| `POST /api/admin/players` · `PATCH /:id` · `DELETE /:id` | Create · edit bio, role, photo · delete |
| `POST /api/admin/players/:id/transfer` `{ teamId \| null }` | Transfer or release |
| `POST /api/admin/tournaments` · `PATCH /:id` · `DELETE /:id` | Create · edit details, stages, points table, teams, status, champion · delete |
| `POST /api/admin/tournaments/:id/matches` | Schedule one or many matches |
| `PATCH /api/admin/matches/:id/schedule` · `DELETE /api/admin/matches/:id` | Edit or delete an upcoming match |
| `POST /api/admin/news` · `PATCH /:id` · `DELETE /:id` | News |
| `POST /api/admin/videos` · `PATCH /:id` · `DELETE /:id` | Videos |

Reads use the public GET routes where they already give what the forms need. `GET /api/players?game=` must include free agents. A `GET /api/admin/tournaments/:id/overview` (or similar) may be added if a form needs data no public route returns.

Errors keep the existing shape `{ error: "message" }` with 400 for bad input, 404 for missing, 409 for a rule that blocks the change (for example "This player has match history; release them instead").

## Admin pages

The admin bar gets tabs: **Matches | Tournaments | Teams | Players | News & Videos**. Each list has the BGMI / Free Fire switch, like the match list today.

```
Teams (BGMI)                                   [+ New team]
Search: [________]
TP  Team Phoenix      4 players · 2 tournaments      Edit
VE  Velocity Esports  5 players · 2 tournaments      Edit
```

```
New team
Name [__________]  Short name [___]  Logo link [__________]
Squad (optional)
  IGN [_______]  Role [Assaulter ▾]
  IGN [_______]  Role [IGL       ▾]
  ... up to 5 rows
                                         [Cancel] [Save team]
```

```
Player: Skyline (BGMI) · Team Phoenix
[Edit profile]  [Transfer ▾ choose team]  [Release]  [Delete — disabled: has match history]
Career: 2024 – now Team Phoenix (Assaulter) · 2022 – 2024 Velocity Esports
```

```
Tournament: ArenaBuzz Pro Series (BGMI) · Ongoing
Details | Stages & points | Teams | Matches | Finish tournament
Matches: [+ Schedule matches]  stage [Grand Finals ▾] how many [6] first no. [1]
         first start [20 Dec 18:00] gap [45] min  maps [Erangel, Miramar, Sanhok]
```

Every form shows the backend's error message next to the button and keeps what was typed. Delete and transfer ask for confirmation. Pages work on a phone.

## Build in three parts (each is tested, shipped and pushed on its own)

1. **Teams + Players:** `Player.gameId` and optional `teamId`, a one-time migration script that fills `gameId` from each player's team (run on the live Atlas database once; also used by the seed), team and player APIs and pages, quick squad, transfer/release, delete guards, starter limit, IGN uniqueness, `webUrl` on logo/photo. Public pages handle free agents ("Free agent" instead of a team link).
2. **Tournaments + Matches:** tournament create/edit (stages, points table with lock, teams, status, champion and achievement), auto `ongoing` on first match start, bulk schedule, edit/delete upcoming matches.
3. **News & Videos:** forms, `News.tournamentId`, and a "Latest news" box on the tournament's overall table page.

## Part 2 update: teams per stage (2026-12-19)

The owner wants tables that work like real BGMI and Free Fire events: for example 24 teams in the League Stage, 16 in the Semi Finals, the top 16 in a Grand Finals played over 3 days. Each stage has its own overall table, as it does today. The owner picked **a team list per stage** over one list for the whole series.

**Data**
- Each stage gets `teamIds` (optional). Empty means "all the tournament's teams", so the existing data keeps working with no migration.
- The tournament's `teamIds` stays as the series' full team list (Squads tab, team pages). A team added to a stage is also added to the series list if it is not on it yet.
- Each match gets optional `teamIds`. Empty means "all the stage's teams". This covers a League Stage where 24 teams play in groups and each match has only some of them (for example groups A+B). Choosing the teams of a match is done by hand; automatic group rotation is out of scope.

**Rules**
- `startMatch` takes the match's teams, else the stage's teams, else the tournament's teams. It refuses to start with fewer than 2 teams, or with a team that has no players who are not Substitutes. (Today it would start a team with no players.)
- A stage's teams and a match's teams can be changed until that match or stage has a live or finished match. After that, teams can still be **added** to the stage. A team that has played in the stage cannot be removed from it.
- A stage's overall table lists the stage's teams (else the tournament's teams), plus any team that has match stats in that stage. Today it lists all of the tournament's teams.
- Only teams of the tournament's game can be added. A team can be in only one list once (no duplicates).

**Admin pages**
- The tournament page's **Teams** tab shows the series list and, per stage, a checklist of teams: "League Stage (24) · Semi Finals (16) · Grand Finals (16)". A "Copy from stage" button fills a stage from another stage's list, so the top 16 can be picked from the League list.
- The match edit form (upcoming matches only) shows the teams that will play. They are ticked by default from the stage, and any can be unticked.
- A Grand Finals over 3 days is scheduled with bulk schedule once per day (for example 6 matches from 18:00 on each day, first numbers 1, 7, 13).

**Live match control with 16 teams**
- All 16 teams must fit on one screen with no scrolling on a 1366×768 laptop or larger. The team cards get a more compact layout when a match has more than 12 teams.

## Testing

- Pure rule functions (like `liveRules.js`) with unit tests: transfer/career, starter limit, delete guards, points-table lock, bulk schedule numbering and times.
- API tests for validation errors (no database needed), like `test/api.test.js`.
- Each part: run against a local backend on the real Atlas data, then lint, build and smoke-test the admin and public pages, as in earlier steps.

## Left to the builder

- Exact file split under `backend/src/services/` (for example `manage/teams.js`), component names and page routes under `/admin`.
- Whether bulk schedule shows a preview list before saving.
- Small copy and layout details, following the existing admin pages and the design tokens.
