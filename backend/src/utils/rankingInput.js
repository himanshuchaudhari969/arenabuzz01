import { HttpError, parseId, parseInteger, parseText } from "./http.js";

const MAX_TEAMS = 300;
const MAX_PLAYERS = 500;

// Checks { rows: [{ teamId, matches, wins, points, score }], restart? } from the admin's ranking form.
export function parseRankingBase(body) {
  const { rows, restart = false } = body ?? {};
  if (!Array.isArray(rows) || rows.length > MAX_TEAMS) {
    throw new HttpError(400, `rows must be a list of at most ${MAX_TEAMS} teams`);
  }
  if (typeof restart !== "boolean") throw new HttpError(400, "restart must be true or false");

  const parsed = rows.map((row) => {
    const matches = parseInteger(row?.matches, "matches", { min: 1, max: 5000 });
    return {
      teamId: parseId(row.teamId, "teamId"),
      matches,
      wins: parseInteger(row.wins, "wins", { min: 0, max: matches }),
      points: parseInteger(row.points, "points", { min: 0, max: 100000 }),
      score: parseDecimal(row.score, "score"),
    };
  });
  if (new Set(parsed.map((row) => row.teamId.toLowerCase())).size !== parsed.length) {
    throw new HttpError(400, "A team is listed twice");
  }
  return { rows: parsed, restart };
}

// Checks { rows: [{ name, matches, finishes, kd, mvps, score, ign? }], restart? }. ign links a row to a
// player on the site; the same name can be there twice (two players), the same ign cannot.
export function parsePlayerRankingBase(body) {
  const { rows, restart = false } = body ?? {};
  if (!Array.isArray(rows) || rows.length > MAX_PLAYERS) {
    throw new HttpError(400, `rows must be a list of at most ${MAX_PLAYERS} players`);
  }
  if (typeof restart !== "boolean") throw new HttpError(400, "restart must be true or false");

  const parsed = rows.map((row) => {
    const name = parseText(row?.name, "name").trim();
    const matches = parseInteger(row.matches, `${name}: matches`, { min: 1, max: 5000 });
    return {
      name,
      ign: row.ign ? parseText(row.ign, "ign").trim() : "",
      matches,
      finishes: parseInteger(row.finishes, `${name}: finishes`, { min: 0, max: 100000 }),
      kd: parseDecimal(row.kd, `${name}: K/D`),
      mvps: parseInteger(row.mvps, `${name}: MVP`, { min: 0, max: matches }),
      score: parseDecimal(row.score, `${name}: score`),
    };
  });
  refuseTwice(parsed.map((row) => row.ign).filter(Boolean));
  return { rows: parsed, restart };
}

// Checks { name: "BGIS 2026", rows: [{ name, kills, matches, ign? }] }: every player in one grand final.
export function parsePlayerFinal({ name, rows }) {
  if (!Array.isArray(rows) || rows.length > MAX_PLAYERS) {
    throw new HttpError(400, `rows must be a list of at most ${MAX_PLAYERS} players`);
  }
  const parsed = rows.map((row) => {
    const player = parseText(row?.name, "name").trim();
    return {
      name: player,
      ign: row.ign ? parseText(row.ign, "ign").trim() : "",
      kills: parseInteger(row.kills, `${player}: kills`, { min: 0, max: 1000 }),
      matches: parseInteger(row.matches, `${player}: matches`, { min: 1, max: 100 }),
    };
  });
  // Two players can have the same name when both have an IGN.
  refuseTwice(parsed.map((row) => row.ign || row.name.toLowerCase()));
  return { name: parseText(name, "Tournament name").trim(), rows: parsed };
}

function refuseTwice(names) {
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice) throw new HttpError(400, `${twice} is listed twice`);
}

// Checks { name, playerId, same }: is this player on the site the one in the ranking?
export function parseRankingAnswer({ name, playerId, same }) {
  if (typeof same !== "boolean") throw new HttpError(400, "same must be true or false");
  return { name: parseText(name, "name"), playerId: parseId(playerId, "playerId"), same };
}

function parseDecimal(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 200) {
    throw new HttpError(400, `${name} must be a number from 0 to 200`);
  }
  return value;
}
