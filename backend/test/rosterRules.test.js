import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkCareer,
  checkStarterLimit,
  hideUnknownJoinDates,
  findDuplicateIgn,
  ignKey,
  MAX_STARTERS,
  playerDeleteBlock,
  setOpenRole,
  teamArchiveBlock,
  teamDeleteBlock,
  transferCareer,
} from "../src/services/manage/rosterRules.js";

test("IGNs are compared trimmed and case-insensitive", () => {
  assert.equal(ignKey("  SkyLine "), "skyline");
  assert.equal(findDuplicateIgn(["Ace", "Bolt", " ace"]), " ace");
  assert.equal(findDuplicateIgn(["Ace", "Bolt"]), null);
});

const fourStarters = ["p1", "p2", "p3", "p4"].map((_id) => ({ _id, role: "Assaulter" }));

test("a team has at most 4 starters", () => {
  assert.equal(MAX_STARTERS, 4);
  const base = { teamName: "Team Phoenix", teamPlayers: fourStarters, playerId: null };
  assert.equal(
    checkStarterLimit({ ...base, role: "Assaulter" }),
    "Team Phoenix already has 4 starters. Make someone a Substitute first.",
  );
  assert.equal(checkStarterLimit({ ...base, role: "Substitute" }), null);
  assert.equal(checkStarterLimit({ ...base, playerId: "p2", role: "IGL" }), null);
});

const d0 = new Date("2022-01-01");
const d1 = new Date("2024-01-01");
const d2 = new Date("2026-12-19");
const career = [
  { teamId: "A", role: "IGL", from: d1, to: null },
  { teamId: "B", role: "IGL", from: d0, to: d1 },
];

test("transfer closes the open career entry and opens a new one", () => {
  const next = transferCareer(career, { toTeamId: "C", role: "IGL", now: d2 });
  assert.deepEqual(next[0], { teamId: "A", role: "IGL", from: d1, to: d2 });
  assert.deepEqual(next[1], career[1]);
  assert.deepEqual(next[2], { teamId: "C", role: "IGL", from: d2, to: null });
  assert.equal(career[0].to, null, "input is not changed");
});

test("release only closes the open career entry", () => {
  const next = transferCareer(career, { toTeamId: null, role: "IGL", now: d2 });
  assert.equal(next.length, 2);
  assert.deepEqual(next[0].to, d2);
});

test("setOpenRole changes only the open entry", () => {
  const next = setOpenRole(career, "Sniper");
  assert.equal(next[0].role, "Sniper");
  assert.equal(next[1].role, "IGL");
  assert.equal(career[0].role, "IGL");
});

test("players and teams with history cannot be deleted", () => {
  assert.equal(
    playerDeleteBlock({ ign: "Skyline", statCount: 3, killCount: 0 }),
    "Skyline has match history, so it cannot be deleted. Release the player instead.",
  );
  assert.equal(playerDeleteBlock({ ign: "Skyline", statCount: 0, killCount: 0 }), null);

  const team = { name: "Team Phoenix", playerCount: 0, tournamentCount: 0, statCount: 0 };
  assert.equal(teamDeleteBlock(team), null);
  assert.equal(
    teamDeleteBlock({ ...team, playerCount: 4, tournamentCount: 1 }),
    "Team Phoenix still has players. Move or release them first.",
  );
  assert.equal(
    teamDeleteBlock({ ...team, tournamentCount: 1, statCount: 1 }),
    "Team Phoenix is in a tournament, so it cannot be deleted.",
  );
  assert.equal(
    teamDeleteBlock({ ...team, statCount: 1 }),
    "Team Phoenix has match history, so it cannot be deleted.",
  );
});

test("a team in an unfinished tournament cannot be archived", () => {
  const team = { name: "Apex Kings", archived: false, openTournamentNames: [] };
  assert.equal(teamArchiveBlock(team), null);
  assert.equal(
    teamArchiveBlock({ ...team, openTournamentNames: ["Campus Cup", "Winter Cup"] }),
    "Apex Kings is in Campus Cup, Winter Cup, which are not finished. Remove it there first, or wait until they end.",
  );
  assert.equal(
    teamArchiveBlock({ ...team, openTournamentNames: ["Campus Cup"] }),
    "Apex Kings is in Campus Cup, which is not finished. Remove it there first, or wait until it ends.",
  );
  assert.equal(teamArchiveBlock({ ...team, archived: true }), "Apex Kings is already archived");
});

test("team history: the open team must be the player's current team", () => {
  const entry = (teamId, to = null) => ({ teamId, from: new Date("2025-01-01"), to });
  const left = new Date("2026-01-01");
  const now = new Date("2026-12-27");
  const check = (career, currentTeamId) => checkCareer({ career, currentTeamId, now });
  assert.equal(check([entry("a"), entry("b", left)], "a"), null);
  assert.equal(check([entry("b", left)], null), null);
  assert.equal(check([entry("b", left)], "a"), "The current team must stay in the list, without a leaving date");
  assert.equal(check([entry("a"), entry("b")], "a"), "Only the current team can be without a leaving date");
  assert.equal(check([entry("b")], null), "Only the current team can be without a leaving date");
  assert.equal(check([entry("a"), entry("b", new Date("2027-05-01"))], "a"), "Dates cannot be in the future");
});

test("team history: a joining date that is only the day the player was added is not shown", () => {
  const createdAt = new Date("2026-12-20T10:00:00.000Z");
  const added = { teamId: "a", from: new Date("2026-12-20T10:00:00.005Z"), to: null };
  const real = { teamId: "b", from: new Date("2024-03-01"), to: new Date("2025-03-01") };
  const [first, second] = hideUnknownJoinDates([added, real], createdAt);
  assert.equal(first.from, null);
  assert.equal(second.from, real.from);
});

test("team history: a first team given in the admin panel a day later has no known joining date either", () => {
  const createdAt = new Date("2026-12-19T13:24:00.000Z");
  const given = { teamId: "a", from: new Date("2026-12-20T10:28:07.120Z"), to: null };
  assert.equal(hideUnknownJoinDates([given], createdAt)[0].from, null);

  // A date typed by the admin (midnight UTC) is real, and so is the day of a later transfer.
  const typed = { ...given, from: new Date("2026-12-20T00:00:00.000Z") };
  assert.equal(hideUnknownJoinDates([typed], createdAt)[0].from, typed.from);
  const left = { ...given, to: new Date("2027-02-01T09:00:00.500Z") };
  const next = { teamId: "b", from: new Date("2027-02-01T09:00:00.500Z"), to: null };
  assert.deepEqual(hideUnknownJoinDates([left, next], createdAt).map((entry) => entry.from), [null, next.from]);
});
