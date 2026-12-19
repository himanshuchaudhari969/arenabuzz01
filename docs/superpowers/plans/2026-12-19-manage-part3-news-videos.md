# Manage Part 3 (News & Videos) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the admin add, edit and delete news stories and videos from the admin panel, link either to a tournament, and show a tournament's latest news on its overall table page.

**Architecture:** One input parser file (`backend/src/utils/contentInput.js`, unit-tested, no database) checks the forms. One thin service (`backend/src/services/manage/contentAdmin.js`) saves to MongoDB and checks that a linked tournament belongs to the same game. Routes are added to the existing `createManageRouter()` behind `requireAdmin`. The public `GET /api/news` gets an optional `tournamentId` filter. The admin frontend gets a "News & Videos" tab with one list page (News | Videos toggle) and a create/edit form per type.

**Tech Stack:** Express 5, Mongoose 9, `node --test`; Next.js 16 App Router, React 19, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-19-manage-section-design.md` (Goals; Rules → News and videos; Admin API rows for news/videos; Part 3 of "Build in three parts")

## Global Constraints

- All rules are enforced in the backend; the frontend only shows the backend's `{ error }` message and keeps what was typed.
- Errors: 400 bad input, 404 missing, 409 a rule blocks the change. Shape `{ "error": "message" }`.
- News gets an optional `tournamentId` (same game). Videos already have one. A tournament of another game → 409.
- Delete is allowed for news and videos (no history attached). Delete asks for confirmation in the UI.
- Links (`image`, `url`, `thumbnail`) use the existing `webUrl` rule: empty, `http(s)://…` or `/…`.
- Every write stores `source: "admin"`.
- Deleting a tournament also clears `tournamentId` on its news (as it already does for videos).
- Video categories stay `highlights | full-match | interview` (`VIDEO_CATEGORIES` in `backend/src/models/Video.js`).
- No image upload (links only). Public pages change only by the "Latest news" box.
- Pages work on a phone. Code, comments and docs in English; replies to the owner in Hinglish. Commit after each task; push only with the owner's yes.

## Review Focus

1. Linking a story or video to a **tournament of the other game** (or a deleted one) → 409 / 404, nothing saved. (Task 2 service; manual check in Task 3)
2. A **blank `publishedAt`** on create → defaults to now; on edit, a sent `publishedAt: ""` is a 400, not a silent wipe. (Task 1 parser tests)
3. **Video duration typed as `mm:ss`** in the form (e.g. `12:05`) → saved as 725 seconds; a bad value like `12:75` shows an error, not `NaN`. (Task 3 `parseDuration` helper; Task 1 rejects non-integer `durationSeconds`)
4. Clearing a link field on edit (empty string) → saved as empty, card shows no picture/link, not a broken image. (Task 1 parser test: `""` allowed)
5. Editing a story **without changing its tournament** must not drop the tournament; sending `tournamentId: null` unlinks it. (Task 1 `partial` test; Task 2)

---

### Task 1: News tournament link + content input parsers

**Files:**
- Modify: `backend/src/models/News.js` (add `tournamentId: optionalRef("Tournament")`)
- Modify: `backend/src/services/manage/tournamentAdmin.js` (`deleteTournament` also runs `News.updateMany({ tournamentId }, { tournamentId: null }, { session })`)
- Modify: `backend/src/seed/buildContent.js` (news gets `tournamentId: item.tournament ? tournamentId(item.tournament) : null`) and `backend/src/seed/data.js` (add `tournament: "<existing tournament name>"` to 2 news items per game)
- Create: `backend/src/utils/contentInput.js`
- Test: `backend/test/contentInput.test.js`

**Interfaces:**
- Produces:
  - `parseNewsInput(body, { partial }) → { title, summary, tag, image, url, featured, publishedAt }` (only sent fields when `partial`)
  - `parseVideoInput(body, { partial }) → { title, category, durationSeconds, thumbnail, url, publishedAt }`
  - Both reuse `pick`, `requiredText`, `optionalText` from `backend/src/utils/manageInput.js` (export `link` from there instead of copying it).
  - `tournamentId` is **not** parsed here; routes read it with `parseId(body.tournamentId, "tournamentId", { required: false })`, and only when `"tournamentId" in body`.

Field rules: `title` required, max 140. `summary` optional, max 500. `tag` optional, max 30. `featured` boolean (missing on create → `false`; non-boolean → 400). `publishedAt`: ISO date-time string; on create missing/empty → `new Date()`; on edit, sent but empty/invalid → 400 `"publishedAt must be a date and time"`. `category` must be in `VIDEO_CATEGORIES` (400 lists them). `durationSeconds` integer 0–86400 (missing on create → 0).

- [ ] **Step 1: Write failing tests** in `backend/test/contentInput.test.js`:

```js
test("news: title required, links checked, defaults filled", () => {
  const news = parseNewsInput({ title: " Big win " }, { partial: false });
  assert.equal(news.title, "Big win");
  assert.equal(news.featured, false);
  assert.ok(news.publishedAt instanceof Date);
  assert.equal(parseNewsInput({ title: "t", image: "" }, { partial: false }).image, "");
  assert.throws(() => parseNewsInput({}, { partial: false }), /title is required/);
  assert.throws(() => parseNewsInput({ title: "t", url: "javascript:x" }, { partial: false }), /url must start/);
  assert.throws(() => parseNewsInput({ title: "t", featured: "yes" }, { partial: false }), /featured/);
});

test("news edit reads only sent fields and refuses an empty date", () => {
  assert.deepEqual(parseNewsInput({ tag: "Transfers" }, { partial: true }), { tag: "Transfers" });
  assert.throws(() => parseNewsInput({ publishedAt: "" }, { partial: true }), /publishedAt must be a date and time/);
});

test("video: category and duration checked", () => {
  const video = parseVideoInput({ title: "Day 1", category: "highlights", durationSeconds: 725 }, { partial: false });
  assert.equal(video.durationSeconds, 725);
  assert.throws(() => parseVideoInput({ title: "t", category: "shorts" }, { partial: false }), /category must be one of/);
  assert.throws(() => parseVideoInput({ title: "t", category: "interview", durationSeconds: 1.5 }, { partial: false }), /durationSeconds/);
});
```

Also add to `backend/test/content.test.js`: `new News({ ...base, tournamentId: "x" }).validateSync()?.errors.tournamentId` is truthy, and a valid ObjectId passes.

- [ ] **Step 2: Run** `cd backend && node --test test/contentInput.test.js test/content.test.js` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the model field, `contentInput.js`, the seed change and the `deleteTournament` change.
- [ ] **Step 4: Run** `cd backend && npm test` — Expected: all pass (including `seed.test.js`).
- [ ] **Step 5: Commit** `feat: news can belong to a tournament; input checks for news and videos`

### Task 2: Admin API for news and videos + public tournament filter

**Files:**
- Create: `backend/src/services/manage/contentAdmin.js`
- Modify: `backend/src/routes/manage.js`, `backend/src/routes/content.js`, `backend/src/services/contentService.js`
- Test: `backend/test/admin.test.js`

**Interfaces:**
- Consumes: Task 1 parsers.
- Produces (service, all return lean docs):
  - `getContent(kind, id)` where `kind` is `"news" | "videos"` → doc with `tournamentId` as an id (not populated); 404 `"News story not found"` / `"Video not found"`.
  - `createContent(kind, gameCode, input, tournamentId)` → created doc, `source: "admin"`.
  - `updateContent(kind, id, changes, tournamentId | undefined)` → updated doc (`runValidators: true`). `undefined` = leave tournament as is; `null` = unlink.
  - `deleteContent(kind, id)` → `{ deleted: true }`.
  - Shared check `assertTournamentOfGame(tournamentId, gameId)`: missing → 404 `"Tournament not found"`; other game → 409 `"That tournament belongs to another game"`.
- Routes (inside `createManageRouter`, so behind `requireAdmin`):
  - `GET /news/:id`, `POST /news` (`{ game, tournamentId?, ...fields }` → 201), `PATCH /news/:id`, `DELETE /news/:id`
  - same four for `/videos`
  - Admin list pages use the public `GET /api/news?game=&limit=50` and `GET /api/videos?game=&limit=50`; `listNews` must therefore also return `tournament: { _id, name } | null` (populate like `listVideos`).
- Public: `GET /api/news?game=BGMI&tournamentId=<id>&limit=3` → only that tournament's news (`parseId(..., { required: false })`; bad id → 400).

- [ ] **Step 1: Write failing tests** in `backend/test/admin.test.js` (no database; answered before any DB call), following the existing "team admin" test:
  - `POST /api/admin/news` without token → 401.
  - With token: `{ game: "BGMI" }` → 400 `/title is required/`; `{ game: "PUBG", title: "t" }` → 400; `{ game: "BGMI", title: "t", tournamentId: "bad" }` → 400 `/tournamentId/`.
  - `PATCH /api/admin/videos/not-an-id` → 400; `POST /api/admin/videos` `{ game: "BGMI", title: "t", category: "shorts" }` → 400 `/category/`.
  - `GET /api/news?game=BGMI&tournamentId=bad` → 400.
- [ ] **Step 2: Run** `cd backend && node --test test/admin.test.js` — Expected: new tests FAIL (404 route not found).
- [ ] **Step 3: Implement** service, routes, `listNews({ gameId, tournamentId, limit })`, and the router filter.
- [ ] **Step 4: Run** `cd backend && npm test` — Expected: all pass. Then with the local dev DB running (`npm run dev`), log in and `curl` one create → edit → delete of a news story; confirm a Free Fire tournament id on a BGMI story gives 409.
- [ ] **Step 5: Commit** `feat: admin API for news and videos`

### Task 3: Admin pages for news and videos

**Files:**
- Modify: `frontend/src/components/admin/AdminTabs.js` (add `{ label: "News & Videos", href: "/admin/content", match: (p) => p.startsWith("/admin/content") }`)
- Create: `frontend/src/app/admin/content/page.js`, `frontend/src/app/admin/content/news/new/page.js`, `.../news/[id]/page.js`, `.../videos/new/page.js`, `.../videos/[id]/page.js` (thin pages; wrap in `Suspense` like `admin/teams/[id]/page.js`)
- Create: `frontend/src/components/admin/manage/ContentList.js`, `NewsForm.js`, `VideoForm.js`, `useGameTournaments.js`, `duration.js`

**Interfaces:**
- Consumes: Task 2 routes; `useAdminApi`, `AdminGameSwitch`, `FormField`/`FormError`/button classes, `dateInputValue` patterns.
- `ContentList`: game switch + News | Videos toggle (kept in `?game=&kind=` so the back button returns to the same list), "+ New story" / "+ New video", rows show title, tag or category, tournament name, date, `Edit →`.
- `NewsForm({ id })` / `VideoForm({ id })`: one component per type for both new (`id` undefined, game from `?game=`) and edit (loads `GET /admin/news/:id`). Fields: title, summary (textarea), tag, image link, story link, featured checkbox, published (`<input type="datetime-local">`, empty on new = now), tournament select ("None" + that game's tournaments from `useGameTournaments(game)` → `GET /tournaments?game=`). Video: category select, duration `mm:ss`, thumbnail link, video link. Edit view has Delete (`confirm()` first) → back to the list. After save: back to the list.
- `duration.js`: `parseDuration("12:05") → 725`, `parseDuration("") → 0`, returns `null` for bad text (`"12:75"`, `"abc"`); `formatDurationInput(725) → "12:05"`. The form shows "Duration must look like 12:05" and does not send when `null`.

- [ ] **Step 1: Build** the pages and components.
- [ ] **Step 2: Run** `cd frontend && npm run lint && npm run build` — Expected: no errors.
- [ ] **Step 3: Check in the browser** (`npm run dev` in both apps): create a BGMI story linked to a tournament → it appears on `/bgmi/news`; edit it, untick featured, clear the image; create a video with `12:05` → shows 12:05 on `/bgmi/videos`; delete both. Check the list and forms at 375px width.
- [ ] **Step 4: Commit** `feat: admin pages for news and videos`

### Task 4: "Latest news" on the tournament page + docs

**Files:**
- Modify: `frontend/src/app/[game]/tournaments/[id]/page.js`
- Modify: `README.md` (admin step 8 "News & Videos"; API table rows for `/admin/news`, `/admin/videos`, and `tournamentId` on `GET /news`)

**Interfaces:**
- Consumes: `GET /api/news?game=&tournamentId=&limit=3` (fetched in the existing `Promise.all`).
- Box below "How points work": heading "Latest news", up to 3 stories (tag, title, date; link opens `url` in a new tab like the News page's `StoryLink`, plain text when no url), then "All {game.name} news →" to `/${game.slug}/news`. Hidden when the tournament has no news.

- [ ] **Step 1: Build** the box and update the README.
- [ ] **Step 2: Run** `cd frontend && npm run lint && npm run build` and `cd backend && npm test` — Expected: no errors, all pass.
- [ ] **Step 3: Check in the browser:** a tournament with linked news shows the box; one without shows none; phone width looks right.
- [ ] **Step 4: Commit** `feat: latest news on the tournament page` and `docs: admin news and videos`
