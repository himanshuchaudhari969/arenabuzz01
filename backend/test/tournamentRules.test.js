import assert from "node:assert/strict";
import { test } from "node:test";
import {
  announcedTeamIds,
  buildSchedule,
  checkStartable,
  dayProblem,
  deleteProblem,
  numberClashes,
  pointsTableChange,
  resolveMatchTeamIds,
  stageChanges,
  stageTeamIds,
  teamRemovalBlock,
  withChampionAchievement,
  withoutChampionAchievement,
} from "../src/services/manage/tournamentRules.js";

test("match teams come from match, else stage, else tournament", () => {
  const tournament = { teamIds: ["a", "b", "c"] };
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: [] }, stage: { teamIds: [] }, tournament }), ["a", "b", "c"]);
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: [] }, stage: { teamIds: ["a", "b"] }, tournament }), ["a", "b"]);
  assert.deepEqual(resolveMatchTeamIds({ match: { teamIds: ["b"] }, stage: { teamIds: ["a", "b"] }, tournament }), ["b"]);
  assert.deepEqual(stageTeamIds({ teamIds: undefined }, tournament), ["a", "b", "c"]);
});

test("a match needs 2 teams and every team needs a starter", () => {
  assert.equal(checkStartable({ teams: [{ _id: "a", name: "Alpha", starterCount: 4 }] }), "A match needs at least 2 teams");
  assert.equal(
    checkStartable({
      teams: [
        { _id: "a", name: "Alpha", starterCount: 4 },
        { _id: "b", name: "Bravo", starterCount: 0 },
      ],
    }),
    "Bravo has no players who are not Substitutes. Add players or remove the team from this match.",
  );
  assert.equal(
    checkStartable({
      teams: [
        { _id: "a", name: "A", starterCount: 1 },
        { _id: "b", name: "B", starterCount: 4 },
      ],
    }),
    null,
  );
});

test("a team that played cannot be removed", () => {
  const teamNames = new Map([
    ["a", "Alpha"],
    ["b", "Bravo"],
  ]);
  assert.equal(
    teamRemovalBlock({ before: ["a", "b"], after: ["a"], playedIds: ["b"], teamNames, where: "Grand Finals" }),
    "Bravo has played in Grand Finals, so it cannot be removed",
  );
  assert.equal(teamRemovalBlock({ before: ["a", "b"], after: ["a"], playedIds: [], teamNames, where: "Grand Finals" }), null);
  assert.equal(teamRemovalBlock({ before: ["a"], after: ["a", "b"], playedIds: ["a"], teamNames, where: "x" }), null);
});

test("points table locks once a match has started", () => {
  assert.equal(
    pointsTableChange({ current: [10, 6], next: [15, 12], started: true }),
    "The points table is locked because a match has started",
  );
  assert.equal(pointsTableChange({ current: [10, 6], next: [10, 6], started: true }), null);
  assert.equal(pointsTableChange({ current: [10, 6], next: undefined, started: true }), null);
  assert.equal(pointsTableChange({ current: [10, 6], next: [15, 12], started: false }), null);
});

test("stages: renamed and reordered freely, a stage with matches cannot be removed", () => {
  const current = [
    { _id: "s1", name: "League" },
    { _id: "s2", name: "Finals" },
  ];
  assert.deepEqual(
    stageChanges({
      current,
      next: [{ _id: "s2", name: "Grand Finals" }, { _id: "s1", name: "League" }, { name: "Semis" }],
      stageIdsWithMatches: ["s1"],
    }),
    {
      stages: [
        { _id: "s2", name: "Grand Finals", order: 1 },
        { _id: "s1", name: "League", order: 2 },
        { name: "Semis", order: 3 },
      ],
    },
  );
  assert.deepEqual(stageChanges({ current, next: [{ _id: "s2", name: "Finals" }], stageIdsWithMatches: ["s1"] }), {
    error: "League has matches, so it cannot be deleted",
  });
  assert.deepEqual(stageChanges({ current, next: [{ _id: "s9", name: "X" }], stageIdsWithMatches: [] }), {
    error: "Unknown stage s9",
  });
  assert.deepEqual(stageChanges({ current, next: [{ name: "A" }, { name: "a " }], stageIdsWithMatches: [] }), {
    error: 'Stage name "a" is used twice',
  });
});

test("days: added, renamed and reordered inside a stage; a day with matches cannot be removed", () => {
  const current = [{ _id: "s1", name: "Finals", days: [{ _id: "d1", name: "Day 1" }, { _id: "d2", name: "Day 2" }] }];
  const change = (days, dayIdsWithMatches = []) =>
    stageChanges({ current, next: [{ _id: "s1", name: "Finals", days }], stageIdsWithMatches: ["s1"], dayIdsWithMatches });

  assert.deepEqual(change([{ _id: "d1", name: " Day One " }, { name: "Day 3" }], ["d1"]), {
    stages: [
      {
        _id: "s1",
        name: "Finals",
        order: 1,
        days: [
          { _id: "d1", name: "Day One", order: 1 },
          { name: "Day 3", order: 2 },
        ],
      },
    ],
  });
  assert.deepEqual(change([{ _id: "d1", name: "Day 1" }], ["d2"]), {
    error: "Finals Day 2 has matches, so it cannot be deleted",
  });
  assert.deepEqual(change([{ name: "Day 1" }, { name: "day 1" }]), { error: 'Day name "day 1" is used twice in Finals' });
  assert.deepEqual(change([{ _id: "d9", name: "Day 9" }]), { error: "Unknown day d9" });
});

test("a match in a stage with days needs one of those days", () => {
  const finals = { name: "Finals", days: [{ _id: "d1", name: "Day 1" }] };
  assert.equal(dayProblem(finals, "d1"), null);
  assert.equal(dayProblem(finals, null), "Choose a day of Finals");
  assert.equal(dayProblem(finals, "d9"), "That day is not in Finals");
  assert.equal(dayProblem({ name: "League" }, null), null);
  assert.equal(dayProblem({ name: "League" }, "d1"), "That day is not in League");
});

test("bulk schedule numbers, times and maps", () => {
  const firstStart = new Date("2026-12-21T12:30:00Z");
  const rows = buildSchedule({ count: 4, firstNumber: 7, firstStart, gapMinutes: 45, maps: ["Erangel", "Miramar", "Sanhok"] });
  assert.deepEqual(
    rows.map((r) => r.number),
    [7, 8, 9, 10],
  );
  assert.deepEqual(
    rows.map((r) => r.map),
    ["Erangel", "Miramar", "Sanhok", "Erangel"],
  );
  assert.equal(rows[3].startTime.toISOString(), "2026-12-21T14:45:00.000Z");
  assert.deepEqual(numberClashes([1, 2, 3, 4, 5, 6], [5, 6, 7]), [5, 6]);
});

test("champion achievement is added once", () => {
  const date = new Date("2026-12-25T00:00:00Z");
  const once = withChampionAchievement([], { event: "Campus Cup", date });
  assert.deepEqual(once, [{ place: "Champion", event: "Campus Cup", date }]);
  assert.equal(withChampionAchievement(once, { event: "Campus Cup", date }).length, 1);
});

test("a played tournament is deleted only when its name is typed", () => {
  const ask = (started, confirmName) => deleteProblem({ name: "Campus Cup", started, confirmName });
  assert.equal(ask(false), null);
  assert.equal(ask(true, " Campus Cup "), null);
  const refused = "Campus Cup has played matches. Type its name to delete it with all its results.";
  assert.equal(ask(true), refused);
  assert.equal(ask(true, "campus"), refused);
});

test("a deleted tournament's title leaves the champion, other achievements stay", () => {
  const list = [
    { place: "Champion", event: "Campus Cup" },
    { place: "2nd", event: "Campus Cup" },
    { place: "Champion", event: "Pro Series" },
  ];
  assert.deepEqual(withoutChampionAchievement(list, { event: "Campus Cup" }), list.slice(1));
  assert.deepEqual(withoutChampionAchievement(undefined, { event: "Campus Cup" }), []);
});

test("a stage without teams or matches shows no teams once another stage has its list", () => {
  const playIns = { teamIds: ["a", "b"] };
  const finals = { teamIds: [] };
  const tournament = { teamIds: ["a", "b", "c"], stages: [playIns, finals] };
  assert.deepEqual(announcedTeamIds(finals, tournament, { hasMatches: false }), []);
  assert.deepEqual(announcedTeamIds(finals, tournament, { hasMatches: true }), ["a", "b", "c"]);
  assert.deepEqual(announcedTeamIds(playIns, tournament, { hasMatches: false }), ["a", "b"]);
  // No stage has a list: they all have the tournament's teams, as before.
  const simple = { teamIds: ["a", "b"], stages: [finals] };
  assert.deepEqual(announcedTeamIds(finals, simple, { hasMatches: false }), ["a", "b"]);
});
