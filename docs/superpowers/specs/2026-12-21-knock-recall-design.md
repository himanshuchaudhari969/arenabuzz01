# Knock and Recall: four player states in live matches

## Why
The owner is covering the 2026 PMGC Grand Finals. The official broadcast shows every
player in one of these states, and the owner wants ArenaBuzz live scores to show them too:
a player is knocked first and then eliminated, and on some maps a dead player can be
brought back once (Recall). Today ArenaBuzz knows only two states (alive, eliminated),
so the admin has to skip the knock and the site cannot show a recall.

## Goals
Four player states, shown on the live site and in the admin panel:

| State | Meaning | Bar colour |
|---|---|---|
| `alive` | Playing | green (brand) |
| `knocked` | Knocked, can still be revived or finished | red (live) |
| `down` | Eliminated, but a teammate can still recall them | dark grey (new token) |
| `out` | Gone for the rest of this match | light grey (field-line) |

Rules (from the owner):
- **Knock:** two clicks, like a kill: knocker, then victim. The knocker must be `alive` and on another team; the victim must be `alive`. The knock shows in the kill feed (owner's choice: two clicks are fine).
- **Revive:** a `knocked` player goes back to `alive`.
- **Kill:** killer → victim, as now. The victim may be `alive` or `knocked`. The killer must be `alive` (a knocked player cannot shoot). The kill stays with the killer forever, even if the victim is recalled later.
- **Recall:** only on a match where Recall is **On**. Only a `down` player. Only if at least one teammate is `alive` (green). Each player can be recalled **once per match**. A recalled player is `alive` again and keeps their kills.
- A killed player becomes `down` if Recall is On, they have not used their recall, and their team still has a player `alive` or `knocked`. Otherwise `out`.
- When a team has no `alive` or `knocked` player left, all its `down` players become `out`. The team is wiped, and placement works as today.
- Turning Recall Off on a live match makes every `down` player `out`.
- **Undo** removes the latest action, whatever it was: a kill, knock, revive, recall or placement.

## Non-goals
- No points change. Knocks never give points.
- The after-match knocks count (results entry) stays manual.
- Revives and recalls do not show in the kill feed (only kills and knocks do).
- The YouTube adapter is not changed here (next piece of work).
- The deaths shown on player profiles stay as they are: a player who was recalled and then survived counts as 0 deaths in that match.

## Anti-goals
- A wrong colour on the live site. A viewer must never see dark grey for a player who cannot come back.
- Breaking finished matches, or the points tables, that already exist.

## Approaches
1. **New status-event record (chosen):** a `StatusEvent` collection (knock, revive, recall) next to `KillEvent`. Every state is worked out again from both, in action order (`seq`), like kills are today. Undo picks the highest `seq` across kills, status events and placements.
2. One `MatchEvent` collection with a type field: would need a migration of every existing kill. More risk, same result.
3. A status field written directly on the player stat, with no events: Undo cannot go back correctly. Rejected.

## Design
**Backend**
- `Match.recallEnabled: Boolean`, default `false`. Changed from the live control screen (`PATCH /api/admin/matches/:id` with `{ recallEnabled }`), only while the match is live. It counts as a live change and is announced to viewers, but it is not an undo-able action.
- `StatusEvent { matchId, playerId, byPlayerId, type: "knock" | "revive" | "recall", time, seq, source }`. `byPlayerId` is the knocker, set only for a knock.
- `KillEvent`: the unique index on `(matchId, victimId)` goes, because a recalled player can die twice. The rule in `checkKill` (victim must be `alive` or `knocked`) takes its place. Two quick kills of the same victim (admin and adapter at the same moment) must still not both save: the builder picks how. Dropping the index on the live Atlas database is a one-off script, run only after the owner says yes.
- `MatchPlayerStat.status` (one of the four), saved by the rebuild, like `kills` is today. `alive` stays and means "still in the game" (`alive` or `knocked`), so teams alive, placements, the adapter and the deaths count keep working.
- Pure rules in `liveRules.js`: a replay of kills and status events in `seq` order gives each player's status and recall used. The checks for knock, revive and recall return an error message or `null`, like today.
- Routes: `POST /api/admin/matches/:id/knocks` with `{ knockerId, victimId }`; `/revives` and `/recalls` with `{ playerId }`.
- Kill feed (`buildKillFeed`): knocks are mixed in with kills, by time. Each line gets `type: "kill" | "knock"`. Undoing a knock removes its line.
- Match JSON: each player line gets `status`, and each match gets `recallEnabled`. A finished match shows `out` for dead players and `alive` for survivors.
- Existing matches have no `status` saved. They read it from `alive` (true → `alive`, false → `out`).

**Admin panel (live control)**
- **Knock (K)** mode: press K or click the button, then click the knocker, then the victim → knocked. In K mode, a click on a `knocked` player as the first click → revive.
- The admin kill feed shows knock lines too.
- **Recall (R)** mode: shown only when Recall is On. Click a `down` player → alive.
- A **Recall On/Off** switch in the top bar.
- Player buttons show the four states (red outline for knocked, dark/light grey for down/out). A knocked player can be clicked as a victim, but not as a killer.

**Website**
- `AliveBars` gets the players' statuses and draws one bar per player in the four colours. It is used on the home featured match and in the Match points table.
- Player badge in the Match points table: Alive / Knocked / Eliminated (a `down` player shows "Eliminated · can be recalled").
- A short legend under the live table: Alive · Knocked · Can recall · Eliminated.
- The public kill feed (live match page) shows knock lines, styled apart from kills: "A knocked B" in red.
- Updates reach viewers through Socket.io, as now.

## Left to the builder
- How to stop a double kill without the unique index.
- How to name the new token for dark grey (added to `globals.css`, no hex in components).
- The exact admin button styles, inside the existing look.
