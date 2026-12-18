# ArenaBuzz

Live scores, points tables and player stats for BGMI and Free Fire esports tournaments.

> Work in progress. The project setup is done; features are being added step by step.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | Next.js (App Router), Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Planned | Socket.io live updates, JWT admin login |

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

`npm run seed -- --reset` **deletes all data** and adds fresh sample data. If you see `querySrv ECONNREFUSED`, set `DNS_SERVERS` in `.env` (see `.env.example`).

**2. Frontend** (http://localhost:3000)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It should say "Backend connected".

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
| `GET /tournaments/:id/top-fraggers?stageId=&limit=` | Most kills |
| `GET /teams?game=` or `?tournamentId=` | Teams with their players |
| `GET /teams/:id` | Team profile with recent matches |
| `GET /players?game=&search=` or `?teamId=` | Players |
| `GET /players/:id` | Player profile: biodata, career, tournament history |

Sorting rules:
- **Match points:** total, then finish points. Eliminated teams stay in the table.
- **Overall table:** total, then wins, then finish points.

## Checks

```bash
cd backend && npm test
cd frontend && npm run lint && npm run build
```
