import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { News, Player, Team, Video } from "../src/models/index.js";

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

test("a news story may belong to a tournament", () => {
  assert.equal(new News({ ...base, tournamentId: new mongoose.Types.ObjectId() }).validateSync(), undefined);
  assert.equal(new News({ ...base }).tournamentId, null);
  assert.ok(new News({ ...base, tournamentId: "x" }).validateSync()?.errors.tournamentId);
});

test("a player may have no team but must have a game", () => {
  const gameId = new mongoose.Types.ObjectId();
  assert.equal(new Player({ gameId, ign: "x", role: "IGL" }).validateSync(), undefined);
  assert.ok(new Player({ ign: "x", role: "IGL" }).validateSync()?.errors.gameId);
  assert.ok(new Player({ gameId, ign: "x", role: "IGL", photo: "javascript:alert(1)" }).validateSync()?.errors.photo);
  assert.ok(new Team({ gameId, name: "T", shortName: "TT", logo: "javascript:x" }).validateSync()?.errors.logo);
});
