# ArenaBuzz

Live scores, points tables and player stats for BGMI and Free Fire esports tournaments.

> Work in progress. The project setup is done; features are being added step by step.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | Next.js (App Router), Tailwind CSS |
| Backend | Node.js, Express |
| Planned | MongoDB Atlas with Mongoose, Socket.io live updates, JWT admin login |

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
npm run dev
```

**2. Frontend** (http://localhost:3000)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It should say "Backend connected".

## Checks

```bash
cd backend && npm test
cd frontend && npm run lint && npm run build
```
