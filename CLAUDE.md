# ArenaBuzz — project guide for Claude Code

ArenaBuzz is a Cricbuzz-style website for **BGMI** and **Free Fire** esports tournaments. It shows live match points, overall points tables, schedules, squads and player profiles. It is a student's resume project (IIT Roorkee), so the code should be clean, readable and well documented.

## How to work with the owner
- Reply in **Hinglish** (Hindi written in English letters), the way the owner writes.
- Keep replies **short and to the point**. No long paragraphs.
- The owner is building a full website for the first time. Explain each new step in 1–2 lines and give exact commands.
- Ask before deleting files, force-pushing, or adding paid services.

## Design prototype
Approved prototype (Claude design canvas): https://claude.ai/artifact/YW6JfXAjQoR26qbmTg8Puv
Match its layout and colors. Pages in the prototype:
Home, Live match, Match result (finished match), Overall points table, Schedule (Upcoming / Results), Tournaments, Squads, Team profile, Players, Player profile, News, Videos.

### Look
- Font: Inter. Brand green `#0A7A52`, dark green `#065C3D`, near-black `#18201C`, page background `#F2F4F3`, muted text `#5B6660`, live red `#D92D20`.
- White cards, 12px radius, 1px border `#E1E6E3`.

## Tech stack
- **Frontend:** Next.js (App Router) + Tailwind CSS → deploy on **Vercel**, live at https://arenabuzz.in
- **Backend:** Node.js + Express + Socket.io → deploy on **Render** (Vercel does not keep Socket.io connections open)
- **Database:** MongoDB Atlas (free tier) with Mongoose
- **Auth:** admin-only login (JWT) with optional two-step login (phone app code, `/admin/security`, `backend/src/services/twoStepService.js`). Viewers do not need accounts.

## Repo layout
```
arenabuzz/
  frontend/     Next.js app
  backend/      Express + Socket.io API
  CLAUDE.md
  README.md
```
Secrets go in `.env` files, never committed. Add `.env.example` files with placeholder values.

## Site structure

### Header (every page)
1. Top bar: ☰ menu (info pages), logo, search box. No link to the admin login anywhere on the site (owner's choice); it is at `/admin`.
2. **Game switch: BGMI | FF MAX** (owner's choice). Only the header says "FF MAX"; pages and URLs keep Free Fire, and Google titles of the menu pages say "Free Fire MAX". It sits above the menu. Each game has its own data.
3. Menu (per game): Live Scores, Schedule, Tournaments, News, Videos.
   - Players are **not** in the menu (owner's choice): the search box in the top bar ("Search BGMI players/teams") finds them by name or team, and forgives small typos. Matching teams are listed above the players.
   - Points Table and Teams are **not** in the menu. The overall table opens from a match's "Overall table" tab. Teams open from the "Squads" tab.

### Home (Live Scores)
- Match strip cards for the selected game: LIVE / upcoming / result. LIVE and upcoming cards are white, result cards are grey (`bg-match-card`, owner's choice).
  - LIVE card → Live match page. Result card → Match result page. Upcoming card → Schedule.
- "Next tournament" banner at the top (until that tournament has matches). With a picture in `frontend/src/lib/spotlight.js` it is big: details left, star players of different teams right, on phones too, on golden light rays. No player names on it (owner's choice). The owner has permission for these photos.
- Featured live match: top 5 teams of **this match only**.
- No live match and no ongoing tournament → the latest champion (trophy, team, photo) in its place.
- Sidebar: overall standings (top 8) and top fraggers.

### Live match page
- Header stats: zone phase, teams alive, players alive, match time.
- Tabs: Match points | Overall table | Squads | Schedule.
- **Match points table = this match only.** Never add earlier matches here.
  - Columns: `#`, Team, Alive, **Finish**, **Position**, **Total**.
  - Sort by Total (tie → more Finish points), **including eliminated teams**.
  - Alive column: one upright bar per player (4 per team). Green = alive, red = knocked, dark grey = eliminated but can be recalled, light grey = out for this match.
  - Click a team → its 4 players show: name, kills, damage, Alive/Eliminated badge.
  - Click a player → Player profile.
- Sidebar: kill feed, match MVP so far.

### Match result page (finished match)
- Header (`ResultHeader.js`, owner's choice): golden rays on black. In the middle the winning **team's logo** (not the medal), "WWCD by" (BGMI) or "Booyah by" (Free Fire), the team name, round photos of its players, and total / finishes / position points in three boxes. Apart from that, "WWCD" is only a column on a team's Tournaments button.
  - On phones it is compact (about 250px), so the tabs and the first table rows are in view without scrolling (owner's choice). Keep it that way.
  - The photos are the players of that match; a match without player data shows the team's current squad.
- Under it, when set: **Match MVP with photo**, kills, damage, knocks.
- That match's final points table: `#`, Team, Placement, Finish, Position, Total. Winner row gets our own gold **medal with "1"** (both games); its label is "Chicken dinner" (BGMI) or "Booyah!" (Free Fire).
- Tabs: Match points | Overall table | Squads.

### Overall points table
All matches of a tournament stage added together: Matches, Wins (medal icon), Finish pts, Position pts, Total. No "Last 5" column (owner's choice). Sort by Total (tie → more wins, then more position points). Stage tabs: Grand Finals / Semi Finals / League Stage. A stage can have days (Day 1, Day 2…): "All days" is the real overall table, and each day has its own tab. Days only group matches; match numbers run on through the stage.

### Other pages
- **Schedule:** Upcoming / Results toggle. Results list finished matches with winner and MVP, linking to Match result.
- **Tournaments:** Ongoing / Upcoming / Completed cards. Both games have an "Annual calendar" button at the top right (owner's choice): a small list of yearly PDFs, newest first, with only the year, an eye icon and a download icon. The PDFs are built by `tools/calendars.py`; the years are listed in `frontend/src/lib/calendars.js`.
- **Squads:** one row per team. Players are hidden until the team's "Players" button is clicked (owner's choice).
- **Squads → Team profile** (owner's sketch): logo, name, country and Global Rank on top ("#__" when the team is not in that ranking, but "–" under Info; no game name, because teams play PUBG Mobile too); the **Overall** strip under it (matches, points, finishes, chicken dinners/Booyahs, top 5, average placement); then five buttons that open on the same page: **Info** (India rank and Global rank for Indian teams, only Global rank for others), **Current roster**, **Tournaments** with two buttons inside, **Matches** (numbers per tournament: matches, points, finishes, knocks, WWCD/Booyah) and **Results** (placement and prize), **Achievements** (only finals the team has won), **Recent matches**. On phones the buttons stand well apart in a row that scrolls sideways.
  - On team and player profiles the Overall strip is light grey, and on phones the header is small, so the buttons and the first data under them are in view without scrolling (owner's choice). Keep it that way.
  - Everything updates from the matches on the site. Older numbers are typed in the admin panel (team page): totals and numbers per tournament up to a day, to which later matches are added, and tournament results. A tournament whose match data looks wrong is left out of Matches and its numbers are taken off the totals, but its placement stays under Results (owner's choice). The rules are in `backend/src/services/teamStats.js`.
- **Players → Player profile** (owner's sketch): photo, name, role, team and Global Rank on top ("#__" when not in that ranking; the real rank past the top 100 too; Biodata has the Global rank and, for Indian players, the BGMI rank; no game name here or in Biodata, owner's choice: many play PUBG Mobile, not BGMI); the **Overall** strip under it (matches, finishes, knocks, deaths, MVP, career best) is text, not a button; then three buttons that open on the same page: **Biodata**, **Career** (numbers per tournament), **Team history**.
  - No player data yet → the Overall strip is hidden and Career says "Player data coming soon". Never show zeros for missing data.
  - The date of a player's first team is only the day it was set on the site, so it counts as unknown (only "Current" is shown) until the real date is typed in the admin panel (Team history on the player's page).
- **Rankings → BGMI teams** (owner's rule): points for the final place in the Grand Finals of BGIS, BMPS and BMSD, not BMIC, where foreign teams play too (1st 35 … 16th 1, `backend/src/services/majorRanking.js`), added up per calendar year as the **Rank Score**; it is a button that opens the places. No matches, WWCD or points columns. Indian teams only. The year changes with its first finished major, never on 1 January, and older years stay in the year filter at the right end of the search box (owner's choice). The list shows the name a team had in that year ("Name then" of its typed result), and the link opens the team page with the latest name (owner's choice). **PUBG Global** teams have the same rule and points with PMGO (both seasons), PMWC and PMGC, for teams of every country. The Free Fire team ranking still goes by matches (`ranking.js`).
- **Rankings → BGMI players** (owner's rule): all kills of a player in the Grand Finals of BGIS, BMPS and BMSD of one year, added up (`backend/src/services/killRanking.js`), with the same year filter; the total is a button that opens the kills per final. K/D is kills per match, as in the official PUBG Mobile esports statistics; "K/D" in the table header is a button that puts the best K/D first (green when on, real ranks stay, owner's choice). Same kills: fewer matches is higher. No teams or MVP. Finals run live on the site count by themselves; the others are typed in the admin panel (Rankings → Players). **PUBG Global** players have the same rule with PMGO (both seasons), PMWC and PMGC, and each player's own flag. The Free Fire player ranking still goes by matches (`playerRanking.js`).
- **News, Videos:** card grids.

## Scoring rules
- **Finish points:** 1 per kill.
- **Knocked player's kill:** finished by the knocker's own team, or bled out / team wiped → the kill goes to the knocker (even if the knocker is knocked or dead by then). Finished by a third team → the finisher gets it.
- **Position points (BGMI default):** 1st 10, 2nd 6, 3rd 5, 4th 4, 5th 3, 6th 2, 7th 1, 8th 1, 9th+ 0.
- Keep the position-points table in **config per tournament**, because organizers (and Free Fire) use different tables.
- Position points are given when a team is eliminated (its placement is then known) or wins.
- **Champion Rush** (Free Fire, set per stage: `stage.championRush`, e.g. 110): once a team has that many points, its next match win makes it champion, even with fewer points than others. It is ranked #1 in the stage table.
- **Penalty / no result:** the "Final result" form can take points off a team (`penaltyPts`) or mark that it did not play (`placement: null`).
- **All points are calculated in the backend**, never in the frontend.

## Data model (MongoDB)
Use IDs everywhere, not names.
- `Game` (BGMI, FREE_FIRE)
- `Tournament` (gameId, name, stages (each with optional days), pointsTable, status)
- `Team` (gameId, name, shortName, logo, achievements[], typedStats: totals and numbers per tournament up to a day, and results of tournaments that are not on the site)
- `Player` (teamId, ign, realName, role, bio fields, careerHistory[], typedStats: career numbers of tournaments that are not on the site)
- `Match` (tournamentId, stageId, dayId, number, map, status: upcoming | live | finished, startTime, zonePhase, mvpPlayerId)
- `MatchTeamStat` (matchId, teamId, placement, finishPts, positionPts, totalPts)
- `MatchPlayerStat` (matchId, playerId, teamId, kills, damage, knocks, alive, status: alive | knocked | down | out, recalls, recalled)
- `KillEvent` (matchId, killerId, victimId, life, time, seq, source) — with `StatusEvent`, the source of truth for live updates; also powers the kill feed and Undo.
- `StatusEvent` (matchId, playerId, byPlayerId, type: knock | revive | recall, time, seq, source). Recall is on or off per match (`Match.recallEnabled`); BGMI: off at the start, once per player. Free Fire (where it is called **Revive**): on at the start, no limit while a teammate is alive; a knocked player can also get up alone (self-revive injection), even as the last one of the team. Per-game rules live in `backend/src/services/gameRules.js`.
- Every write stores `source: "admin" | "api"`.

## Live data: admin panel first, API later (adapter pattern)
There is no affordable public API for BGMI or Free Fire live data, so v1 uses an **admin panel**. One person must be able to run a live match alone:
- All teams on one screen, no scrolling.
- **Kill input like a kill feed:** click killer, then victim → killer +1 kill, victim eliminated. One action.
- Mark team placement in 1 click when a team is wiped.
- **Undo** last action. Keyboard shortcuts.
- **Damage is not entered live.** It is entered after the match from the final results screen.
- **Match not run live:** the "Final result" form takes every team's placement and kills and finishes the match on its own date. No player stats, MVP or kill feed. Live control stays as it is.
- Updates reach viewers through Socket.io. A delay of 10–20 seconds is fine.

**Rule:** the frontend only talks to our backend (`/api/...` + Socket.io), never to a data source directly. Admin panel and any future external API both write the same `KillEvent` / stat format through a service layer. A future API = one new adapter file in `backend/src/adapters/`. No frontend changes.

## Assets
The owner will put these in `frontend/public/images/`:
- `logo.png` — ArenaBuzz logo

The alive bars and the winner medal are our own (CSS and SVG in `frontend/src/components/match/`), so no game assets are used for them. The ArenaBuzz logo has no game characters: keep it that way. `header-logo.png` is the same logo without its empty margins; give it a new name when it changes, because resized images stay cached under the old one.

## Build order
1. Repo setup: `frontend/` (Next.js + Tailwind) and `backend/` (Express), README, `.env.example`.
2. Database models + seed script with sample data (12 teams × 4 players, a tournament with finished, live and upcoming matches).
3. Backend REST APIs + points calculation service + tests for scoring.
4. Admin panel (login, live match control, undo, post-match damage entry).
5. Frontend pages, matching the prototype.
6. Socket.io live updates (match points, alive bars, kill feed).
7. Deploy: frontend on Vercel, backend on Render, database on Atlas.
8. README with screenshots, live link and architecture diagram (for the resume).

## Conventions
- Commit small and often, with clear messages (`feat: live match points table`).
- Responsive: every page must work on a phone. Wide tables scroll inside their box.
- Accessible: real buttons and links, alt text on images, good contrast.
- Colors: never write `#hex` in a component. Use a token class (`bg-brand-soft`, `text-ink-soft`); add a new shade to `frontend/src/app/globals.css` first.
