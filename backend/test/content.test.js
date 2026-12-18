import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { News, Video } from "../src/models/index.js";

// Links on news and video cards must be web addresses, never javascript: links.
const base = { gameId: new mongoose.Types.ObjectId(), title: "t", publishedAt: new Date(), source: "admin" };

test("news and video urls must be http(s) or a site path", () => {
  assert.equal(new News({ ...base, url: "https://example.com/story" }).validateSync(), undefined);
  assert.equal(new News({ ...base }).validateSync(), undefined);
  assert.equal(new News({ ...base, image: "/images/news.png" }).validateSync(), undefined);
  assert.ok(new News({ ...base, url: "//evil.example" }).validateSync()?.errors.url);
  assert.ok(new News({ ...base, url: "javascript:alert(1)" }).validateSync()?.errors.url);
  assert.ok(new News({ ...base, image: "data:text/html,x" }).validateSync()?.errors.image);
  assert.ok(new Video({ ...base, category: "highlights", url: "javascript:alert(1)" }).validateSync()?.errors.url);
  assert.ok(new Video({ ...base, category: "shorts" }).validateSync()?.errors.category);
});
