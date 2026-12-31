import { isWebUrl } from "../models/fields.js";
import { MAX_STARTERS, findDuplicateIgn } from "../services/manage/rosterRules.js";
import { HttpError, parseId } from "./http.js";
import { PLAYER_ROLES } from "./playerRoles.js";

// Checks the admin's team and player forms before any database call.
// `partial: true` (edit forms) reads only the fields that were sent.

const badRequest = (message) => new HttpError(400, message);

const MAX_SQUAD = 5;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function requiredText(value, name, max = 60) {
  if (typeof value !== "string" || value.trim() === "" || value.trim().length > max) {
    throw badRequest(`${name} is required`);
  }
  return value.trim();
}

export function optionalText(value, name, max = 100) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" || value.trim().length > max) {
    throw badRequest(`${name} must be text of at most ${max} characters`);
  }
  return value.trim();
}

export function link(value, name) {
  const text = optionalText(value, name, 500);
  if (!isWebUrl(text)) throw badRequest(`${name} must start with http://, https:// or /`);
  return text;
}

export function parseOptionalDate(value, name) {
  if (value === undefined || value === null || value === "") return null;
  const date = typeof value === "string" && DATE.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime())) throw badRequest(`${name} must be a date like 2001-03-09`);
  return date;
}

function optionalYear(value, name) {
  if (value === undefined || value === null || value === "") return null;
  if (!Number.isInteger(value) || value < 1990 || value > 2100) {
    throw badRequest(`${name} must be a year like 2021`);
  }
  return value;
}

// Only the fields present in the body (partial) or all of them, through their parser.
export function pick(body, parsers, partial) {
  const input = body ?? {};
  const result = {};
  for (const [field, parse] of Object.entries(parsers)) {
    if (partial && input[field] === undefined) continue;
    result[field] = parse(input[field], field);
  }
  return result;
}

function pattern(regex, rule) {
  return (value, name) => {
    const text = optionalText(value, name);
    if (text !== "" && !regex.test(text)) throw badRequest(`${name} must be ${rule}`);
    return text;
  };
}

const jersey = pattern(/^#?\d{1,3}$/, "a number of at most 3 digits");
const inGameId = pattern(/^\d{5,15}$/, "5 to 15 digits");

// A profile on another site, so a path on our own site is not enough.
function socialLink(value, name) {
  const text = optionalText(value, name, 300);
  if (text !== "" && !/^https:\/\//i.test(text)) throw badRequest(`${name} must start with https://`);
  return text;
}

function parseAchievements(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 30) throw badRequest("achievements must be a list");
  return value.map((row) => ({
    place: requiredText(row?.place, "achievement place"),
    event: requiredText(row?.event, "achievement event", 100),
    date: requiredDate(row?.date, "achievement date"),
  }));
}

export function requiredDate(value, name) {
  const date = parseOptionalDate(value, name);
  if (!date) throw badRequest(`${name} is required`);
  return date;
}

export function parseTeamInput(body, { partial }) {
  return pick(
    body,
    {
      name: (v, f) => requiredText(v, f),
      shortName: (v, f) => {
        if (typeof v !== "string" || !/^[A-Za-z0-9]{2,4}$/.test(v.trim())) {
          throw badRequest(`${f} must be 2 to 4 letters or digits`);
        }
        return v.trim().toUpperCase();
      },
      logo: link,
      country: (v, f) => optionalText(v, f, 60) || "India",
      foundedYear: optionalYear,
      achievements: parseAchievements,
    },
    partial,
  );
}

export function parsePlayerInput(body, { partial }) {
  return pick(
    body,
    {
      ign: (v, f) => requiredText(v, f, 30),
      realName: optionalText,
      role: (v, f) => {
        if (!PLAYER_ROLES.includes(v)) throw badRequest(`${f} must be one of: ${PLAYER_ROLES.join(", ")}`);
        return v;
      },
      photo: link,
      dateOfBirth: parseOptionalDate,
      hometown: optionalText,
      device: optionalText,
      proDebut: parseOptionalDate,
      nationality: (v, f) => optionalText(v, f, 40),
      jersey: (v, f) => jersey(v, f).replace("#", ""),
      inGameId,
      instagram: socialLink,
      youtube: socialLink,
    },
    partial,
  );
}

const MAX_CAREER = 20;

// Team history from the admin panel: [{ teamId, from, to }], dates like 2026-05-01.
// to null = the current team; only there `from` may be null (joining date not known).
export function parseCareer(rows) {
  if (!Array.isArray(rows) || rows.length > MAX_CAREER) {
    throw badRequest(`career must be a list of at most ${MAX_CAREER} teams`);
  }
  return rows.map((row) => {
    const teamId = parseId(row?.teamId, "teamId");
    const from = parseOptionalDate(row.from, "joining date");
    const to = parseOptionalDate(row.to, "leaving date");
    if (to && !from) throw badRequest("An old team needs its joining date");
    if (to && to <= from) throw badRequest("The leaving date must be after the joining date");
    return { teamId, from, to };
  });
}

const MAX_TYPED_TOURNAMENTS = 50;
const MAX_COUNT = 100000;

function count(value, name, { min = 0, required = true } = {}) {
  if (!required && (value === undefined || value === null || value === "")) return null;
  if (!Number.isInteger(value) || value < min || value > MAX_COUNT) {
    throw badRequest(`${name} must be a whole number of at least ${min}`);
  }
  return value;
}

// Career numbers from the admin panel, for tournaments whose matches are not on the site:
// { tournaments: [{ name, matches, kills, knocks?, deaths, mvps? }], bestKills?, bestKnocks? }.
export function parseTypedStats(body) {
  const rows = body?.tournaments;
  if (!Array.isArray(rows) || rows.length > MAX_TYPED_TOURNAMENTS) {
    throw badRequest(`tournaments must be a list of at most ${MAX_TYPED_TOURNAMENTS} rows`);
  }
  const tournaments = rows.map((row) => {
    const parsed = {
      name: requiredText(row?.name, "Tournament name", 80),
      matches: count(row.matches, "Matches", { min: 1 }),
      kills: count(row.kills, "Finishes"),
      knocks: count(row.knocks, "Knocks", { required: false }),
      deaths: count(row.deaths, "Deaths"),
      mvps: count(row.mvps, "MVP", { required: false }) ?? 0,
    };
    if (parsed.mvps > parsed.matches) throw badRequest("MVP cannot be more than matches");
    return parsed;
  });
  const names = tournaments.map((row) => row.name.toLowerCase());
  if (new Set(names).size !== names.length) throw badRequest("A tournament is in the list twice");

  const bestKills = count(body.bestKills, "Career best finishes", { required: false });
  const bestKnocks = count(body.bestKnocks, "Career best knocks", { required: false });
  if (bestKills === null && bestKnocks !== null) throw badRequest("Career best needs its finishes");
  if (tournaments.length === 0 && bestKills !== null) throw badRequest("Career best needs a tournament");
  return { tournaments, bestKills, bestKnocks };
}

// Team numbers from the admin panel, for matches that are not on the site:
// { totals: { until, matches, points, finishes, wins, top5, avgPlacement, placedMatches? } | null,
//   played: [{ name, stages?, matches, points, finishes, knocks?, wins }] (only together with totals),
//   tournaments: [{ name, stage?, placement?, teamCount?, prizePool?, prizeWon? }] }.
export function parseTeamStats(body) {
  const totals = body?.totals ? parseTeamTotals(body.totals) : null;
  const played = parseTournamentRows(body?.played ?? [], "played", (row) => {
    const parsed = {
      name: requiredText(row?.name, "Tournament name", 80),
      stages: optionalText(row.stages, "Stages", 200),
      matches: count(row.matches, "Matches", { min: 1 }),
      points: count(row.points, "Points"),
      finishes: count(row.finishes, "Finishes"),
      knocks: count(row.knocks, "Knocks", { required: false }),
      wins: count(row.wins, "Wins"),
    };
    if (parsed.wins > parsed.matches) throw badRequest("Wins cannot be more than matches");
    return parsed;
  });
  // Without the day of the totals, matches on the site would be counted twice.
  if (played.length > 0 && !totals) throw badRequest("Fill in the overall stats too");
  const tournaments = parseTournamentRows(body?.tournaments, "tournaments", (row) => {
    const parsed = {
      name: requiredText(row?.name, "Tournament name", 80),
      stage: optionalText(row.stage, "Stage", 60),
      placement: count(row.placement, "Placement", { min: 1, required: false }),
      teamCount: count(row.teamCount, "Teams", { min: 1, required: false }),
      prizePool: optionalText(row.prizePool, "Prize pool", 40),
      prizeWon: optionalText(row.prizeWon, "Prize won", 40),
    };
    if (parsed.teamCount !== null && parsed.placement > parsed.teamCount) {
      throw badRequest("Placement cannot be more than the number of teams");
    }
    return parsed;
  });
  return { totals, played, tournaments };
}

function parseTournamentRows(rows, field, parseRow) {
  if (!Array.isArray(rows) || rows.length > MAX_TYPED_TOURNAMENTS) {
    throw badRequest(`${field} must be a list of at most ${MAX_TYPED_TOURNAMENTS} rows`);
  }
  const parsed = rows.map(parseRow);
  const names = parsed.map((row) => row.name.toLowerCase());
  if (new Set(names).size !== names.length) throw badRequest("A tournament is in the list twice");
  return parsed;
}

function parseTeamTotals(row) {
  const totals = {
    until: requiredDate(row.until, "The date of the totals"),
    matches: count(row.matches, "Matches", { min: 1 }),
    points: count(row.points, "Points"),
    finishes: count(row.finishes, "Finishes"),
    wins: count(row.wins, "Wins"),
    top5: count(row.top5, "Top 5"),
    avgPlacement: row.avgPlacement,
    placedMatches: count(row.placedMatches, "Matches of Top 5", { min: 1, required: false }),
  };
  if (typeof totals.avgPlacement !== "number" || !(totals.avgPlacement >= 1 && totals.avgPlacement <= 100)) {
    throw badRequest("Average placement must be a number from 1 to 100");
  }
  if (totals.wins > totals.top5) throw badRequest("Wins cannot be more than Top 5");
  if (totals.placedMatches !== null && totals.placedMatches < totals.matches) {
    throw badRequest("Matches of Top 5 cannot be less than matches");
  }
  if (totals.top5 > (totals.placedMatches ?? totals.matches)) throw badRequest("Top 5 cannot be more than matches");
  return totals;
}

// Players typed in the "new team" form: [{ ign, role }], up to 5, at most 4 starters.
export function parseSquad(rows) {
  if (rows === undefined || rows === null) return [];
  if (!Array.isArray(rows)) throw badRequest("players must be a list");
  if (rows.length > MAX_SQUAD) throw badRequest(`A squad can have at most ${MAX_SQUAD} players`);
  const squad = rows.map((row) => {
    const { ign, role } = parsePlayerInput({ ign: row?.ign, role: row?.role }, { partial: false });
    return { ign, role };
  });
  const duplicate = findDuplicateIgn(squad.map((p) => p.ign));
  if (duplicate) throw badRequest(`IGN "${duplicate}" is used twice`);
  if (squad.filter((p) => p.role !== "Substitute").length > MAX_STARTERS) {
    throw badRequest(`A squad can have at most ${MAX_STARTERS} starters; make the 5th a Substitute`);
  }
  return squad;
}
