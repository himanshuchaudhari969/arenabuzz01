import assert from "node:assert/strict";
import { test } from "node:test";
import * as models from "../src/models/index.js";
import { buildSeed } from "../src/seed/buildSeed.js";

const docs = buildSeed(new Date("2026-12-18T10:00:00Z"));
const ofMatch = (rows, match) => rows.filter((row) => row.matchId === match._id);
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

test("every game has 12 teams of 4 and one live match", () => {
  for (const game of docs.games) {
    const teams = docs.teams.filter((team) => team.gameId === game._id);
    assert.equal(teams.length, 12);
    for (const team of teams) {
      assert.equal(docs.players.filter((p) => p.teamId === team._id).length, 4);
    }
    const tournamentIds = docs.tournaments
      .filter((t) => t.gameId === game._id)
      .map((t) => t._id);
    const matches = docs.matches.filter((m) => tournamentIds.includes(m.tournamentId));
    assert.equal(matches.filter((m) => m.status === "live").length, 1);
    assert.ok(matches.some((m) => m.status === "finished"));
    assert.ok(matches.some((m) => m.status === "upcoming"));
  }
});

test("finished matches have placements 1 to 12 and an MVP", () => {
  for (const match of docs.matches.filter((m) => m.status === "finished")) {
    const placements = ofMatch(docs.teamStats, match)
      .map((stat) => stat.placement)
      .sort((a, b) => a - b);
    assert.deepEqual(placements, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.ok(match.mvpPlayerId);
  }
});

test("in the live match 6 teams are alive and have no placement", () => {
  for (const match of docs.matches.filter((m) => m.status === "live")) {
    const alivePlayers = ofMatch(docs.playerStats, match).filter((p) => p.alive);
    const teamsAlive = new Set(alivePlayers.map((p) => p.teamId));
    assert.equal(teamsAlive.size, 6);
    for (const stat of ofMatch(docs.teamStats, match)) {
      assert.equal(stat.placement === null, teamsAlive.has(stat.teamId));
    }
  }
});

test("kill events, player kills and finish points agree", () => {
  for (const match of docs.matches.filter((m) => m.status !== "upcoming")) {
    const events = ofMatch(docs.killEvents, match);
    const players = ofMatch(docs.playerStats, match);
    const kills = events.filter((event) => event.killerId).length;
    assert.equal(sum(players, "kills"), kills);
    assert.equal(sum(ofMatch(docs.teamStats, match), "finishPts"), kills);
    assert.equal(events.length, players.filter((p) => !p.alive).length);
  }
});

test("action numbers give each match one clear order for Undo", () => {
  for (const match of docs.matches.filter((m) => m.status !== "upcoming")) {
    const seqs = [
      ...ofMatch(docs.killEvents, match).map((e) => e.seq),
      ...ofMatch(docs.teamStats, match)
        .filter((s) => s.placedSeq !== null)
        .map((s) => s.placedSeq),
    ].sort((a, b) => a - b);
    assert.deepEqual(seqs, seqs.map((_, i) => i + 1));
    assert.equal(match.actionSeq, seqs.length);
  }
});

test("all sample documents pass model validation", async () => {
  const pairs = [
    [models.Game, docs.games],
    [models.Team, docs.teams],
    [models.Player, docs.players],
    [models.Tournament, docs.tournaments],
    [models.Match, docs.matches],
    [models.MatchTeamStat, docs.teamStats],
    [models.MatchPlayerStat, docs.playerStats],
    [models.KillEvent, docs.killEvents],
  ];
  for (const [model, rows] of pairs) {
    await Promise.all(rows.map((row) => new model(row).validate()));
  }
});

test("sample news and videos belong to a game and never say WWCD", () => {
  const gameIds = docs.games.map((game) => game._id);
  for (const item of [...docs.news, ...docs.videos]) {
    assert.ok(gameIds.includes(item.gameId));
    assert.doesNotMatch(`${item.title} ${item.summary ?? ""}`, /wwcd/i);
  }
  for (const game of docs.games) {
    const featured = docs.news.filter((n) => n.gameId === game._id && n.featured);
    assert.equal(featured.length, 1);
  }
  const linked = docs.videos.filter((v) => v.tournamentId);
  assert.ok(linked.length > 0);
  for (const video of linked) {
    assert.ok(docs.tournaments.some((t) => t._id === video.tournamentId && t.gameId === video.gameId));
  }
});

test("every player has the gameId of its team", () => {
  for (const player of docs.players) {
    const team = docs.teams.find((t) => t._id === player.teamId);
    assert.ok(team, `team of ${player.ign}`);
    assert.equal(player.gameId, team.gameId);
  }
});
