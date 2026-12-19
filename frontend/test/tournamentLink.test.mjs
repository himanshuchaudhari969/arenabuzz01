import assert from "node:assert/strict";
import { test } from "node:test";
import { needsSavedOption, tournamentLinkToSend } from "../src/components/admin/manage/tournamentLink.js";

// The admin's news/video form must never unlink a tournament by accident.

test("an edit sends the tournament only when the admin changed it", () => {
  assert.equal(tournamentLinkToSend("t1", "t1", true), undefined);
  assert.equal(tournamentLinkToSend("t2", "t1", true), "t2");
  assert.equal(tournamentLinkToSend("", "t1", true), null);
  assert.equal(tournamentLinkToSend("", null, true), undefined);
});

test("a new item sends the choice, or null for None", () => {
  assert.equal(tournamentLinkToSend("t1", null, false), "t1");
  assert.equal(tournamentLinkToSend("", null, false), null);
});

test("the saved tournament keeps an option while the list is loading or failed", () => {
  assert.equal(needsSavedOption(null, "t1"), true);
  assert.equal(needsSavedOption([], "t1"), true);
  assert.equal(needsSavedOption([{ _id: "t1" }], "t1"), false);
  assert.equal(needsSavedOption([], ""), false);
});
