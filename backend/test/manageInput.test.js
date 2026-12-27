import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseCareer,
  parseOptionalDate,
  parsePlayerInput,
  parseSquad,
  parseTeamInput,
} from "../src/utils/manageInput.js";

const message = (fn) => {
  try {
    fn();
  } catch (error) {
    assert.equal(error.status, 400);
    return error.message;
  }
  assert.fail("expected a 400 error");
};

test("optional dates: empty means none, YYYY-MM-DD is read, other shapes fail", () => {
  assert.equal(parseOptionalDate("", "dateOfBirth"), null);
  assert.equal(parseOptionalDate(undefined, "dateOfBirth"), null);
  assert.equal(parseOptionalDate("2001-03-09", "dateOfBirth").toISOString(), "2001-03-09T00:00:00.000Z");
  assert.equal(
    message(() => parseOptionalDate("9/3/2001", "dateOfBirth")),
    "dateOfBirth must be a date like 2001-03-09",
  );
});

test("team input: short name is 2 to 4 letters or digits, saved in capitals", () => {
  assert.equal(parseTeamInput({ name: "Team X", shortName: "tx" }, { partial: false }).shortName, "TX");
  assert.equal(
    message(() => parseTeamInput({ name: "Team X", shortName: "TOOLONG" }, { partial: false })),
    "shortName must be 2 to 4 letters or digits",
  );
  assert.equal(message(() => parseTeamInput({ shortName: "TX" }, { partial: false })), "name is required");
  assert.deepEqual(parseTeamInput({ country: "Nepal" }, { partial: true }), { country: "Nepal" });
});

test("player input: role must be known, empty optional fields are saved as empty", () => {
  assert.equal(
    message(() => parsePlayerInput({ ign: "A", role: "Captain" }, { partial: false })),
    "role must be one of: IGL, Assaulter, Rusher, Bomber, Rifler, Support, Sniper, Player, Substitute",
  );
  const player = parsePlayerInput(
    { ign: "  Ace ", role: "IGL", photo: "", dateOfBirth: "", hometown: "" },
    { partial: false },
  );
  assert.equal(player.ign, "Ace");
  assert.equal(player.photo, "");
  assert.equal(player.dateOfBirth, null);
  assert.equal(player.hometown, "");
  assert.equal(
    message(() => parsePlayerInput({ ign: "A", role: "IGL", photo: "javascript:x" }, { partial: false })),
    "photo must start with http://, https:// or /",
  );
});

test("player input: nationality, jersey, in-game ID and social links", () => {
  const read = (body) => parsePlayerInput(body, { partial: true });
  assert.deepEqual(read({ nationality: " Indian ", jersey: "#16", inGameId: "5123456789" }), {
    nationality: "Indian",
    jersey: "16",
    inGameId: "5123456789",
  });
  assert.equal(message(() => read({ jersey: "ABC" })), "jersey must be a number of at most 3 digits");
  assert.equal(message(() => read({ inGameId: "12 34" })), "inGameId must be 5 to 15 digits");
  assert.equal(read({ jersey: "", inGameId: "" }).inGameId, "");
  assert.equal(read({ instagram: "https://instagram.com/nova" }).instagram, "https://instagram.com/nova");
  assert.equal(message(() => read({ youtube: "/nova" })), "youtube must start with https://");
});

test("team history input: dates are read, only the current team may miss its joining date", () => {
  const id = "6b268592064f03cca5b53070";
  const [now, old] = parseCareer([
    { teamId: id, from: null, to: null },
    { teamId: id, from: "2021-07-01", to: "2026-05-01" },
  ]);
  assert.equal(now.from, null);
  assert.equal(old.from.toISOString(), "2021-07-01T00:00:00.000Z");
  assert.equal(message(() => parseCareer([{ teamId: id, from: "", to: "2026-05-01" }])), "An old team needs its joining date");
  assert.equal(
    message(() => parseCareer([{ teamId: id, from: "2026-05-01", to: "2026-05-01" }])),
    "The leaving date must be after the joining date",
  );
  assert.equal(message(() => parseCareer("x")), "career must be a list of at most 20 teams");
});

test("a quick squad has at most 5 players", () => {
  const row = { ign: "A", role: "Substitute" };
  assert.equal(message(() => parseSquad([row, row, row, row, row, row])), "A squad can have at most 5 players");
  assert.deepEqual(parseSquad(undefined), []);
});
