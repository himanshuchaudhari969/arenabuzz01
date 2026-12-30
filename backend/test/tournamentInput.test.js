import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseMatchEdit,
  parseSchedule,
  parseTeamLists,
  parseTournamentInput,
} from "../src/utils/tournamentInput.js";

const A = "64b000000000000000000001";
const B = "64b000000000000000000002";
const S = "64b0000000000000000000aa";

const rejects = (fn, message) =>
  assert.throws(fn, (error) => error.status === 400 && error.message === message);

const valid = {
  name: "  Campus Cup ",
  startDate: "2026-12-21",
  endDate: "2026-12-25",
  prizePool: "₹5L",
  pointsTable: [10, 6, 5, 4, 3, 2, 1, 1],
  stages: [{ name: " League Stage " }, { _id: S, name: "Grand Finals" }],
};

test("tournament input: dates, points table and stages are checked", () => {
  rejects(() => parseTournamentInput({ ...valid, endDate: "2026-12-20" }, { partial: false }), "endDate cannot be before startDate");
  rejects(() => parseTournamentInput({ ...valid, pointsTable: [10, -1] }, { partial: false }), "pointsTable must be 1 to 32 whole numbers from 0 to 100");
  rejects(() => parseTournamentInput({ ...valid, pointsTable: [] }, { partial: false }), "pointsTable must be 1 to 32 whole numbers from 0 to 100");
  rejects(() => parseTournamentInput({ ...valid, stages: [] }, { partial: false }), "A tournament needs at least one stage");
  rejects(() => parseTournamentInput({ ...valid, name: " " }, { partial: false }), "name is required");
  rejects(() => parseTournamentInput({ ...valid, stages: [{ _id: "x", name: "F" }] }, { partial: false }), "stage id is not a valid id");
});

test("tournament input: a valid body is cleaned, partial keeps only sent fields", () => {
  const parsed = parseTournamentInput(valid, { partial: false });
  assert.equal(parsed.name, "Campus Cup");
  assert.equal(parsed.startDate.toISOString(), "2026-12-21T00:00:00.000Z");
  assert.deepEqual(parsed.stages, [{ name: "League Stage" }, { _id: S, name: "Grand Finals" }]);
  assert.deepEqual(parseTournamentInput({ prizePool: "₹5L" }, { partial: true }), { prizePool: "₹5L" });
});

test("team lists: ids checked, no team twice in one list", () => {
  rejects(() => parseTeamLists({ teamIds: [A, A], stages: [] }), "A team is listed twice");
  rejects(() => parseTeamLists({ teamIds: [A], stages: [{ stageId: S, teamIds: [B, B] }] }), "A team is listed twice");
  rejects(() => parseTeamLists({ teamIds: ["bad"], stages: [] }), "teamId is not a valid id");
  assert.deepEqual(parseTeamLists({ teamIds: [A, B], stages: [{ stageId: S, teamIds: [A] }] }), {
    teamIds: [A, B],
    stages: [{ stageId: S, teamIds: [A] }],
  });
});

test("schedule input: counts, start time and maps", () => {
  const body = { stageId: S, count: 6, firstNumber: 1, firstStart: "2026-12-21T12:30:00.000Z", gapMinutes: 45, maps: ["Erangel", " Miramar "] };
  rejects(() => parseSchedule({ ...body, count: 31 }), "count must be a whole number from 1 to 30");
  rejects(() => parseSchedule({ ...body, firstStart: "tomorrow" }), "firstStart must be a date and time");
  rejects(() => parseSchedule({ ...body, maps: [] }), "maps must be 1 to 10 map names");
  const parsed = parseSchedule(body);
  assert.equal(parsed.firstStart.toISOString(), "2026-12-21T12:30:00.000Z");
  assert.deepEqual(parsed.maps, ["Erangel", "Miramar"]);
  assert.equal(parsed.count, 6);
});

test("match edit input is partial", () => {
  assert.deepEqual(parseMatchEdit({ map: " Sanhok " }), { map: "Sanhok" });
  rejects(() => parseMatchEdit({ number: 0 }), "number must be a whole number from 1 to 999");
  assert.deepEqual(parseMatchEdit({ teamIds: [] }), { teamIds: [] });
});

test("stage days are optional and checked", () => {
  const withDays = (days) => parseTournamentInput({ stages: [{ name: "Finals", days }] }, { partial: true }).stages[0];
  assert.deepEqual(withDays([{ name: " Day 1 " }, { _id: S, name: "Day 2" }]).days, [{ name: "Day 1" }, { _id: S, name: "Day 2" }]);
  assert.deepEqual(withDays([]).days, []);
  assert.equal("days" in withDays(undefined), false);
  rejects(() => withDays([{ name: "" }]), "day name is required");
  rejects(() => withDays("Day 1"), "days must be a list of at most 14 days");
});

test("global ranking is off unless turned on", () => {
  const parse = (globalRanking) => parseTournamentInput({ globalRanking }, { partial: true });
  assert.equal(parseTournamentInput(valid, { partial: false }).globalRanking, false);
  assert.equal(parse(true).globalRanking, true);
  assert.deepEqual(parse(undefined), {});
  rejects(() => parse("on"), "globalRanking must be true or false");
});

test("the champion photo is an optional link", () => {
  const photo = (championPhoto) => parseTournamentInput({ championPhoto }, { partial: true }).championPhoto;
  assert.equal(photo(" /images/champions/pmgc-2026.webp "), "/images/champions/pmgc-2026.webp");
  assert.equal(photo(""), "");
  rejects(() => photo("pmgc.webp"), "championPhoto must start with http://, https:// or /");
});

test("the champion photo is wide unless it is marked as a poster", () => {
  const type = (championPhotoType) => parseTournamentInput({ championPhotoType }, { partial: true }).championPhotoType;
  assert.equal(type("poster"), "poster");
  assert.equal(type(undefined), undefined); // not sent: keeps what it has
  assert.equal(type(null), "wide");
  rejects(() => type("tall"), 'championPhotoType must be "wide" or "poster"');
});
