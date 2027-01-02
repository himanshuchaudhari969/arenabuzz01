# ArenaBuzz

[![CI](https://github.com/himanshuchaudhari969/arenabuzz01/actions/workflows/ci.yml/badge.svg)](https://github.com/himanshuchaudhari969/arenabuzz01/actions/workflows/ci.yml)

Live scores, points tables and player stats for **BGMI** and **Free Fire** esports tournaments, in the style of Cricbuzz.

**Live site:** https://arenabuzz.in · **API:** https://arenabuzz01.onrender.com/api/health

> The API runs on Render's free plan and sleeps after 15 minutes without visitors. The first page can take up to a minute to load; after that it is fast. All teams and players are sample data.

![Home page with the match strip and overall standings](docs/screenshots/home.png)

## Features

- **Live match points:** the points of the match being played (this match only), sorted by total points with eliminated teams kept in the table. Four bars per team show who is alive (green = alive, grey = eliminated). Click a team to see its players.
- **Live updates without reloading:** when the admin records a kill, viewers see the new points, alive bars and kill feed within about 2 seconds (Socket.io).
- **Match result:** the winner with a gold medal, the match MVP and the final points table.
- **Overall points table:** all matches of a stage added together, with wins, finish points, position points and the total. Tabs for Grand Finals, Semi Finals and League Stage.
- **Schedule, tournaments, squads, team and player profiles, news and videos.**
- **Player search** by in-game name, real name or team. It ignores capitals, dots and accents, and forgives a small typo ("xyz" finds XZY). Matching teams are listed too.
- **Admin panel** that one person can run during a live match: click the killer, then the victim. Undo, keyboard shortcuts, one-click placement, and damage entry after the match.
- **Points are calculated only in the backend.** Each tournament has its own position-points table, because organizers and the two games use different ones.
- **Clear errors:** when the API is slow or down, the page says so, tries again by itself and has a "Try again" button.
- Works on phones. Wide tables scroll inside their box.

| Match result | Overall points table |
| --- | --- |
| ![Match result with winner and MVP](docs/screenshots/match-result.png) | ![Overall points table with stage tabs](docs/screenshots/overall-table.png) |

| Player profile | On a phone |
| --- | --- |
| ![Player profile with biodata and career](docs/screenshots/player-profile.png) | <img src="docs/screenshots/mobile-result.png" alt="Match result on a phone" width="260"> |

## Architecture

```mermaid
flowchart LR
  viewer["Viewer's browser"]
  admin["Admin's browser"]

  subgraph vercel["Vercel"]
    next["Next.js website<br/>(App Router, server components)"]
  end

  subgraph render["Render"]
    api["Express REST API<br/>/api/..."]
    service["Live match service<br/>(all points calculated here)"]
    bus(("Match events"))
    sockets["Socket.io server"]
  end

  db[("MongoDB Atlas")]
  future["Future data API adapter"]

  viewer -- "pages" --> next
  next -- "REST" --> api
  admin -- "kill, placement, undo (JWT)" --> api
  api --> service
  future -. "same service" .-> service
  service -- "KillEvent, stats" --> db
  api -- "read" --> db
  service --> bus --> sockets
  sockets -- "match:updated" --> viewer
```

- The frontend only talks to our own backend, never to a data source directly.
- **`KillEvent` is the source of truth.** After every kill, placement or undo, the match stats and points are rebuilt from the kill events. This makes Undo simple and keeps the numbers consistent.
- **Adapter pattern:** there is no affordable public API for BGMI or Free Fire live data, so v1 uses the admin panel. A future data API only needs one adapter file in `backend/src/adapters/` that calls the same live match service. It then gets points, stats and live updates with no frontend change.
- Every write is saved with `source: "admin"` or `"api"`.

### How a live update reaches viewers

1. A page sends `watch` with `{ matchId }` (match page) or `{ game: "BGMI" }` (home, schedule).
2. Every live write (kill, placement, undo, zone, start, finish, damage) goes through `backend/src/services/liveMatchService.js`, which announces the change on an internal event bus (`backend/src/realtime/matchEvents.js`).
3. The socket server sends `match:updated` to that match's room and that game's room.
4. The page loads fresh data from the API, so every point still comes from the backend. Quick clicks are batched into one reload every 2 seconds. If the socket is down, live pages reload every 20 seconds instead.

## Tech stack

| Part | Built with | Hosted on |
| --- | --- | --- |
| Frontend | Next.js (App Router), React, Tailwind CSS | Vercel |
| Backend | Node.js, Express, Socket.io | Render |
| Database | MongoDB, Mongoose | MongoDB Atlas (free tier) |
| Admin login | JWT, bcrypt, two-step login (TOTP), rate-limited login | |
| Tests | Node's built-in test runner (55 tests) | |

## Scoring rules

- **Finish points:** 1 per kill.
- **Position points (BGMI default):** 1st 10, 2nd 6, 3rd 5, 4th 4, 5th 3, 6th 2, 7th 1, 8th 1, 9th and lower 0. Free Fire's sample tournaments use 12, 9, 8, 7, 6, 5, 4, 3, 2, 1.
- Position points are given when a team is eliminated (its placement is known) or wins.
- **Match points table:** total, then finish points.
- **Overall table:** total, then wins, then position points.

## Folders

```
frontend/              Next.js website
  src/app/[game]/      pages for /bgmi and /free-fire
  src/app/admin/       admin panel
  src/components/      UI parts (match, standings, site header...)
backend/               Express API and Socket.io
  src/models/          Mongoose models (Match, KillEvent, MatchTeamStat...)
  src/services/        points, standings and live match logic
  src/realtime/        match events and the Socket.io server
  src/seed/            sample data
  test/                tests
docs/screenshots/      images in this README
```

## Run locally

You need Node.js 22.13 or newer (24 LTS recommended) and a free MongoDB Atlas database. Use two terminals, both starting in the project root.

**1. Backend** (http://localhost:5000)

```bash
cd backend
npm install
cp .env.example .env
```

Put your MongoDB Atlas connection string in `.env` as `MONGODB_URI`, then:

```bash
npm run seed    # add sample data (only works on an empty database)
npm run dev
```

- `npm run seed -- --reset` **deletes all data** and adds fresh sample data.
- `npm run seed:content` adds only the sample news and videos to an existing database (matches and teams are not touched).
- `npm run migrate:player-game` gives each older player the game of its team. Run it once on a database made before players had a game; running it again changes nothing.
- `npm run reset-two-step` turns two-step login off (lost phone).
- `npm run import:tournament -- data/ffws-global-finals-2026.json` adds a finished tournament (teams, squads, every match result, champion) from a data file through the admin API. The FFWS data comes from the Liquipedia Free Fire Wiki (CC BY-SA 3.0).
- `npm run migrate:kill-index` updates the kill and knock indexes for Knock and Recall (a recalled player can die twice in one match). Run it once on a database made before Knock and Recall; running it again changes nothing.
- If you see `querySrv ECONNREFUSED`, set `DNS_SERVERS` in `.env` (see `.env.example`).

**2. Frontend** (http://localhost:3000)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It opens the BGMI home page.

## Admin panel

Live data is entered by one admin at `/admin`.

1. Create the admin login once (in `backend/`): `npm run create-admin`. It asks for a username and password and saves them in `backend/.env` (the password only as a bcrypt hash). Restart the backend after it.
2. Log in at `/admin`. No page links to it, so type the address or keep a bookmark.
   - **Two-step login** (`/admin/security`): after the password, the login also asks for a 6-digit code from Google Authenticator (or a similar app). Turn it on with the QR code and save the 8 backup codes. Lost phone and no backup codes: run `npm run reset-two-step` in `backend/` with the live `MONGODB_URI`. It must also be reset after `JWT_SECRET` changes.
3. **Live control:** click the killer, then the victim. The killer gets +1 kill and the victim is eliminated.
   - `Z` = zone death, `U` or `Ctrl+Z` = undo the last action, `Esc` = cancel.
   - When a team is wiped, click **Mark 7th** (or whichever placement is shown).
   - When one team is left, click **Mark winner**, then **Finish match**.
4. **Damage entry:** after the match, type damage and knocks from the game's results screen.
5. **Teams** (`/admin/teams`): add a team with up to 5 players in one form, edit its details and achievements, or delete a team that has no players, tournaments or match history.
   - **Archive** a team that no longer plays: its players become free agents, and it leaves the team pickers (transfers, new players, tournament teams). Its page shows "Archived"; past matches and tables stay. A team in an upcoming or ongoing tournament cannot be archived. **Restore** brings it back.
6. **Players** (`/admin/players`): add a player to a team or as a free agent, edit the profile, **Transfer** to another team or **Release**. The player's career list updates by itself. A player with match history cannot be deleted; release them instead.
   - **Career stats**: numbers of tournaments whose matches are not on the site (matches, finishes, knocks, deaths, MVP, career best). They are added to the player's Overall strip and Career table.
   - A team can have at most 4 starters; the 5th player must be a Substitute.
   - An IGN can be used only once per game.
   - Roster changes are blocked while the player's match is live.
7. **Tournaments** (`/admin/tournaments`): create a series with its stages and position-points table, then use its sections:
   - **Details:** name, dates, prize pool, stages (rename, reorder, add), and the days inside a stage (Day 1, Day 2…). All days of a stage add up in one overall table. The points table locks once the first match starts.
   - **Teams:** the series' teams, and for each stage either all series teams or a chosen list (for example 24 in the League Stage, 16 in the Grand Finals). "Copy from" fills a stage from another stage. A team that played in a stage cannot be removed from it.
   - **Matches:** schedule many matches at once (stage, day, how many, first number, first start, gap, maps in turn). An upcoming match can be edited (number, map, time, which teams play) or deleted.
   - **Finish:** pick the champion and complete the series (the champion team gets a "Champion" achievement), or delete the series. A completed series can show a champion photo on its card (Details → Champion photo). A series that was played is deleted with all its results after you type its name; teams and players stay.
   - The series becomes "ongoing" by itself when its first match starts. A match will not start if one of its teams has no players who are not Substitutes.
8. **News & Videos** (`/admin/content`): add, edit or delete news stories and videos for each game. Images, thumbnails and story/video links are web links (`https://…` or `/images/…`). A story or video can belong to a tournament of the same game; that tournament's overall table page shows its 3 latest stories. A "Featured" story is shown big at the top of the News page. Video length is typed as `12:05`.

## Search engines (SEO)

- Every page has its own title and description, e.g. "ArenaBuzz Pro Series points table · ArenaBuzz".
- `/robots.txt` lets search engines read every public page. The admin pages carry a "noindex" tag, so they are not listed.
- `/sitemap.xml` lists the main pages of both games, every tournament and every team. It is built on each request, so new tournaments appear without a deploy.
- Every page names its own address on https://arenabuzz.in as the real one (canonical). To move to another domain, set `NEXT_PUBLIC_SITE_URL` on Vercel and `CLIENT_ORIGIN` on Render.

## Deployment

| Service | Settings |
| --- | --- |
| **MongoDB Atlas** | Network Access allows `0.0.0.0/0`, because Render's free plan has no fixed IP. The database user has a strong password. |
| **Render** (backend) | Web Service, root directory `backend`, build `npm ci`, start `npm start`, health check `/api/health`. Environment: `MONGODB_URI`, `CLIENT_ORIGIN` (the Vercel URL), `TRUST_PROXY=1`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`. |
| **Vercel** (frontend) | Root directory `frontend`, framework Next.js. Environment: `NEXT_PUBLIC_API_URL` (the Render URL). |

Secrets live only in `.env` files and in the hosts' settings. They are never committed; see the `.env.example` files.

### When the server gets stuck

Render's free server can get stuck on "502 Bad Gateway". The `Server watch` workflow checks `/api/health` about every 15 minutes, and after five failed checks in a row it deploys the backend again. It needs the repository secret `RENDER_DEPLOY_HOOK_URL` (Render → Settings → Deploy Hook). By hand: Render → Manual Deploy → Deploy latest commit.

### Database backup

Atlas's free plan keeps no backups, so take one yourself (for example before and after every match day). From `backend/`:

```bash
npm run backup                                              # saves every collection to backend/backups/<date_time>/
npm run restore -- backups/2026-12-23_15-30-05 --dry-run    # checks the backup and shows what a restore would do
npm run restore -- backups/2026-12-23_15-30-05 --replace    # puts it back; asks you to type the database name first
```

- `backup` only reads the database. Each collection becomes a `.jsonl` file (MongoDB Extended JSON, so ids and dates come back exactly), with a `manifest.json` of counts.
- `restore` refuses a damaged backup, and refuses a database that already has data unless you pass `--replace`.
- `backend/backups/` is never committed, because it holds real data and the repo is public. Copy backups somewhere safe too, such as Google Drive.

## API

All routes start with `/api`. `game` is `BGMI` or `FREE_FIRE`.

| Route | What it returns |
| --- | --- |
| `GET /games` | Both games |
| `GET /matches?game=&status=&tournamentId=&limit=` | Match cards: top 3 teams, winner, MVP, teams alive |
| `GET /matches/:id` | One match: points table with players, MVP, alive counts |
| `GET /matches/:id/kill-feed?limit=` | Kill feed, newest first, with team eliminations |
| `GET /tournaments?game=&status=` | Tournaments with stages and champion |
| `GET /tournaments/:id` | One tournament with its teams |
| `GET /tournaments/:id/standings?stageId=&dayId=` | Overall points table of a stage, or of one of its days (finished matches only) |
| `GET /tournaments/:id/top-fraggers?stageId=&limit=` | Most kills, with average damage and knocks |
| `GET /teams?game=` or `?tournamentId=` | Teams with their players |
| `GET /teams/:id` | Team profile: ranks, overall stats, roster, numbers and results per tournament, titles, recent matches |
| `GET /players?game=&search=` or `?teamId=` | Players; `search` matches names and teams, best match first |
| `GET /players/:id` | Player profile: biodata, career, tournament history |
| `GET /news?game=&limit=` (`&tournamentId=` for one tournament) | News, featured story first |
| `GET /videos?game=&category=&limit=` | Videos: `highlights`, `full-match` or `interview` |
| `POST /admin/login` | Admin token (all other `/admin` routes need it), or `{ needsCode: true }` when two-step login is on and `code` is missing |
| `GET /admin/two-step` · `POST /admin/two-step/setup` · `/confirm` · `/disable` | Two-step login: status, new secret, turn on (gives the backup codes), turn off |
| `POST /admin/matches/:id/start` · `/kills` · `/placements` · `/undo` · `/finish` | Live match control |
| `POST /admin/matches/:id/knocks` · `/revives` · `/recalls` | Knock (knocker → victim), revive, recall |
| `PATCH /admin/matches/:id` | Zone phase, or Recall on/off (`recallEnabled`; Free Fire: Revive, on by default and unlimited) |
| `PUT /admin/matches/:id/player-stats` | Damage and knocks after the match |
| `POST /admin/teams` · `PATCH` / `DELETE /admin/teams/:id` | Add (with a quick squad), edit, delete a team |
| `PUT /admin/teams/:id/stats` | Totals and numbers per tournament up to a day, and tournament results that are not on the site |
| `POST /admin/teams/:id/archive` · `/restore` | Archive (releases its players) or restore a team |
| `POST /admin/players` · `PATCH` / `DELETE /admin/players/:id` | Add, edit, delete a player |
| `PUT /admin/players/:id/typed-stats` | Career numbers of tournaments that are not on the site |
| `POST /admin/players/:id/transfer` | `{ teamId }` moves the player, `{ teamId: null }` releases them |
| `GET /admin/tournaments/:id` | Everything the tournament page needs (stages with team lists, matches, who played) |
| `POST /admin/tournaments` · `PATCH` / `DELETE /admin/tournaments/:id` | Create, edit (details, points table, stages), delete a series (`{ confirmName }` once a match has started) |
| `PUT /admin/tournaments/:id/teams` | Series teams and each stage's teams |
| `POST /admin/tournaments/:id/complete` | Complete with `{ championTeamId }` |
| `POST /admin/tournaments/:id/matches` | Schedule many matches at once |
| `PATCH /admin/matches/:id/schedule` · `DELETE /admin/matches/:id` | Edit or delete an upcoming match |
| `POST /admin/news` · `GET` / `PATCH` / `DELETE /admin/news/:id` | Add, read, edit, delete a news story (optional `tournamentId`) |
| `POST /admin/videos` · `GET` / `PATCH` / `DELETE /admin/videos/:id` | Add, read, edit, delete a video |

## Checks

GitHub Actions runs these on every push to `main` and on every pull request (`.github/workflows/ci.yml`).

```bash
cd backend && npm test
cd frontend && npm test && npm run lint && npm run build
```

The backend tests cover the scoring rules, table sorting, live match rules (kills, knocks, revives, recalls, placements, undo), roster rules (starters, IGNs, transfers), tournament rules (stage teams, points-table lock, schedules), the admin API, input validation, the seed data and the Socket.io rooms.

## Credits

The alive bars and the winner medal are original (CSS and SVG). BGMI and Free Fire are trademarks of Krafton and Garena; ArenaBuzz is not affiliated with them.
