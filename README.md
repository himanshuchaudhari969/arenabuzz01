# ArenaBuzz

Live scores, points tables and player stats for BGMI and Free Fire esports tournaments.

> Work in progress. The project setup is done; features are being added step by step.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | Next.js (App Router), Tailwind CSS |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB Atlas, Mongoose |
| Admin login | JWT, bcrypt |

## Folders

```
frontend/   Next.js website
backend/    Express API
```

## Run locally

You need Node.js 22.13 or newer (24 LTS recommended). Use two terminals, both starting in the project root.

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

`npm run seed -- --reset` **deletes all data** and adds fresh sample data. `npm run seed:content` adds only the sample news and videos to an existing database (matches and teams are not touched). If you see `querySrv ECONNREFUSED`, set `DNS_SERVERS` in `.env` (see `.env.example`).

**2. Frontend** (http://localhost:3000)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It should say "Backend connected".

## Admin panel

Live data is entered by one admin at http://localhost:3000/admin.

1. Create the admin login once (in `backend/`): `npm run create-admin`. It asks for a username and password and saves them in `backend/.env` (the password only as a hash). Restart the backend after it.
2. Log in at `/admin/login`.
3. **Live control:** click the killer, then the victim. The killer gets +1 kill and the victim is eliminated.
   - `Z` = zone death, `U` or `Ctrl+Z` = undo the last action, `Esc` = cancel.
   - When a team is wiped, click **Mark 7th** (or whichever placement is shown).
   - When one team is left, click **Mark winner**, then **Finish match**.
4. **Damage entry:** after the match, type damage and knocks from the game's results screen.

## API

All routes start with `/api`. `game` is `BGMI` or `FREE_FIRE`. All points are calculated by the backend.

| Route | What it returns |
| --- | --- |
| `GET /games` | Both games |
| `GET /matches?game=&status=&tournamentId=&limit=` | Match cards: top 3 teams, winner, MVP, teams alive |
| `GET /matches/:id` | One match: points table with players, MVP, alive counts |
| `GET /matches/:id/kill-feed?limit=` | Kill feed, newest first, with team eliminations |
| `GET /tournaments?game=&status=` | Tournaments with stages and champion |
| `GET /tournaments/:id` | One tournament with its teams |
| `GET /tournaments/:id/standings?stageId=` | Overall points table of a stage (finished matches only) |
| `GET /tournaments/:id/top-fraggers?stageId=&limit=` | Most kills, with average damage and knocks |
| `GET /teams?game=` or `?tournamentId=` | Teams with their players |
| `GET /teams/:id` | Team profile with recent matches |
| `GET /players?game=&search=` or `?teamId=` | Players |
| `GET /players/:id` | Player profile: biodata, career, tournament history |
| `GET /news?game=&limit=` | News, featured story first |
| `GET /videos?game=&category=&limit=` | Videos: `highlights`, `full-match` or `interview` |
| `POST /admin/login` | Admin token (all other `/admin` routes need it) |
| `POST /admin/matches/:id/start` · `/kills` · `/placements` · `/undo` · `/finish` | Live match control |
| `PATCH /admin/matches/:id` | Zone phase |
| `PUT /admin/matches/:id/player-stats` | Damage and knocks after the match |

Sorting rules:
- **Match points:** total, then finish points. Eliminated teams stay in the table.
- **Overall table:** total, then wins, then finish points.

## Live updates (Socket.io)

Socket.io runs on the same port as the API. Viewers only listen:

1. A page sends `watch` with `{ matchId }` (match page) or `{ game: "BGMI" }` (home, schedule).
2. Every live write (kill, placement, undo, zone, start, finish, damage) goes through `backend/src/services/liveMatchService.js`, which announces the change on an internal event bus (`backend/src/realtime/matchEvents.js`).
3. The socket server sends `match:updated` to that match's room and that game's room.
4. The page reloads its data from the API, so every point still comes from the backend. Quick clicks are batched into one reload every 2 seconds. If the socket is down, live pages reload every 20 seconds instead.

A future data API adapter writes through the same service, so it gets live updates without any frontend change.

## Checks

```bash
cd backend && npm test
cd frontend && npm run lint && npm run build
```
