import { HttpError, parseId, parseInteger } from "./http.js";

const MAX_TEAMS = 300;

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
      score: parseScore(row.score),
    };
  });
  if (new Set(parsed.map((row) => row.teamId.toLowerCase())).size !== parsed.length) {
    throw new HttpError(400, "A team is listed twice");
  }
  return { rows: parsed, restart };
}

function parseScore(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 200) {
    throw new HttpError(400, "score must be a number from 0 to 200");
  }
  return value;
}
