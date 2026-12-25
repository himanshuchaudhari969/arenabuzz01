import assert from "node:assert/strict";
import { test } from "node:test";
import {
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

test("a quick squad has at most 5 players", () => {
  const row = { ign: "A", role: "Substitute" };
  assert.equal(message(() => parseSquad([row, row, row, row, row, row])), "A squad can have at most 5 players");
  assert.deepEqual(parseSquad(undefined), []);
});
