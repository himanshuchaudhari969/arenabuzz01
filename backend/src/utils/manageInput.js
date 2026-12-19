import { isWebUrl } from "../models/fields.js";
import { MAX_STARTERS, findDuplicateIgn } from "../services/manage/rosterRules.js";
import { HttpError } from "./http.js";

// Checks the admin's team and player forms before any database call.
// `partial: true` (edit forms) reads only the fields that were sent.

const badRequest = (message) => new HttpError(400, message);

export const PLAYER_ROLES = ["IGL", "Assaulter", "Support", "Sniper", "Substitute"];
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
    },
    partial,
  );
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
