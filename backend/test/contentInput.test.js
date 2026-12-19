import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNewsInput, parseVideoInput } from "../src/utils/contentInput.js";

// The admin's news and video forms are checked before any database call.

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

test("news: a sent date is read, a bad one is refused", () => {
  const news = parseNewsInput({ title: "t", publishedAt: "2026-12-19T18:30:00.000Z" }, { partial: false });
  assert.equal(news.publishedAt.toISOString(), "2026-12-19T18:30:00.000Z");
  assert.ok(parseNewsInput({ title: "t", publishedAt: "" }, { partial: false }).publishedAt instanceof Date);
  assert.throws(() => parseNewsInput({ title: "t", publishedAt: "soon" }, { partial: false }), /publishedAt/);
});

test("news edit reads only sent fields and refuses an empty date", () => {
  assert.deepEqual(parseNewsInput({ tag: "Transfers" }, { partial: true }), { tag: "Transfers" });
  assert.deepEqual(parseNewsInput({ image: "" }, { partial: true }), { image: "" });
  assert.throws(() => parseNewsInput({ publishedAt: "" }, { partial: true }), /publishedAt must be a date and time/);
});

test("video: category and duration checked", () => {
  const video = parseVideoInput({ title: "Day 1", category: "highlights", durationSeconds: 725 }, { partial: false });
  assert.equal(video.durationSeconds, 725);
  assert.equal(parseVideoInput({ title: "t", category: "interview" }, { partial: false }).durationSeconds, 0);
  assert.throws(() => parseVideoInput({ title: "t", category: "shorts" }, { partial: false }), /category must be one of/);
  assert.throws(
    () => parseVideoInput({ title: "t", category: "interview", durationSeconds: 1.5 }, { partial: false }),
    /durationSeconds/,
  );
  assert.throws(() => parseVideoInput({ title: "t", category: "interview", thumbnail: "data:x" }, { partial: false }), /thumbnail/);
});
