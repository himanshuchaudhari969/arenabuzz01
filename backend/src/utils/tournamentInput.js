import { HttpError, parseId, parseInteger } from "./http.js";
import { link, optionalText, pick, requiredDate, requiredText } from "./manageInput.js";

// Checks the admin's tournament and match-schedule forms before any database call.

const badRequest = (message) => new HttpError(400, message);

function pointsTable(value) {
  const ok =
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 32 &&
    value.every((points) => Number.isInteger(points) && points >= 0 && points <= 100);
  if (!ok) throw badRequest("pointsTable must be 1 to 32 whole numbers from 0 to 100");
  return value;
}

function days(value) {
  if (!Array.isArray(value) || value.length > 14) throw badRequest("days must be a list of at most 14 days");
  return value.map((row) => ({
    ...(row?._id ? { _id: parseId(row._id, "day id") } : {}),
    name: requiredText(row?.name, "day name", 40),
  }));
}

function championPhotoType(value) {
  const type = value ?? "wide";
  if (!["wide", "poster"].includes(type)) throw badRequest('championPhotoType must be "wide" or "poster"');
  return type;
}

function globalRanking(value) {
  const on = value ?? false;
  if (typeof on !== "boolean") throw badRequest("globalRanking must be true or false");
  return on;
}

// Points a team needs before its next win ends the stage. null = no Champion Rush.
function championRush(value) {
  return value === null ? null : parseInteger(value, "championRush", { min: 1, max: 1000 });
}

function stages(value) {
  if (!Array.isArray(value) || value.length === 0) throw badRequest("A tournament needs at least one stage");
  if (value.length > 10) throw badRequest("A tournament can have at most 10 stages");
  return value.map((row) => ({
    ...(row?._id ? { _id: parseId(row._id, "stage id") } : {}),
    name: requiredText(row?.name, "stage name", 40),
    ...(row?.days === undefined ? {} : { days: days(row.days) }),
    ...(row?.championRush === undefined ? {} : { championRush: championRush(row.championRush) }),
  }));
}

// { name, startDate, endDate, prizePool?, championPhoto?, championPhotoType?, globalRanking?, pointsTable, stages: [{ _id?, name, days?: [{ _id?, name }], championRush? }] }
export function parseTournamentInput(body, { partial }) {
  const input = pick(
    body,
    {
      name: (v, f) => requiredText(v, f, 80),
      startDate: requiredDate,
      endDate: requiredDate,
      prizePool: (v, f) => optionalText(v, f, 40),
      championPhoto: link,
      championPhotoType,
      globalRanking,
      pointsTable,
      stages,
    },
    partial,
  );
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    throw badRequest("endDate cannot be before startDate");
  }
  return input;
}

function teamIdList(value) {
  if (!Array.isArray(value) || value.length > 64) throw badRequest("teamIds must be a list of at most 64 teams");
  const list = value.map((id) => parseId(id, "teamId"));
  if (new Set(list).size !== list.length) throw badRequest("A team is listed twice");
  return list;
}

// { teamIds: the series list, stages: [{ stageId, teamIds }] } (empty stage list = all series teams)
export function parseTeamLists(body) {
  const input = body ?? {};
  if (!Array.isArray(input.stages)) throw badRequest("stages must be a list");
  return {
    teamIds: teamIdList(input.teamIds),
    stages: input.stages.map((row) => ({
      stageId: parseId(row?.stageId, "stageId"),
      teamIds: teamIdList(row?.teamIds),
    })),
  };
}

function dateTime(value, name) {
  const date = typeof value === "string" ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) throw badRequest(`${name} must be a date and time`);
  return date;
}

function maps(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 10) {
    throw badRequest("maps must be 1 to 10 map names");
  }
  return value.map((map) => requiredText(map, "map", 30));
}

// "Schedule many matches": { stageId, dayId?, count, firstNumber, firstStart, gapMinutes, maps }
export function parseSchedule(body) {
  const input = body ?? {};
  return {
    stageId: parseId(input.stageId, "stageId"),
    dayId: parseId(input.dayId, "dayId", { required: false }),
    count: parseInteger(input.count, "count", { min: 1, max: 30 }),
    firstNumber: parseInteger(input.firstNumber, "firstNumber", { min: 1, max: 999 }),
    firstStart: dateTime(input.firstStart, "firstStart"),
    gapMinutes: parseInteger(input.gapMinutes, "gapMinutes", { min: 0, max: 600 }),
    maps: maps(input.maps),
  };
}

// Edit one upcoming match. teamIds: [] = all the stage's teams.
export function parseMatchEdit(body) {
  return pick(
    body,
    {
      number: (v, f) => parseInteger(v, f, { min: 1, max: 999 }),
      map: (v, f) => requiredText(v, f, 30),
      startTime: dateTime,
      teamIds: teamIdList,
    },
    true,
  );
}

// A finished match's table: { teams: [{ teamId, placement, finishPts, penaltyPts? }], startTime?, map? }
// placement null = no result (the team did not play).
export function parseFinalResult(body) {
  const input = body ?? {};
  if (!Array.isArray(input.teams) || input.teams.length < 2 || input.teams.length > 64) {
    throw badRequest("teams must be a list of 2 to 64 teams");
  }
  return {
    teams: input.teams.map((row) => ({
      teamId: parseId(row?.teamId, "teamId"),
      placement: row?.placement === null ? null : parseInteger(row?.placement, "placement", { min: 1, max: 64 }),
      finishPts: parseInteger(row?.finishPts, "finishPts", { min: 0, max: 200 }),
      penaltyPts: parseInteger(row?.penaltyPts ?? 0, "penaltyPts", { min: 0, max: 200 }),
    })),
    startTime: input.startTime === undefined ? null : dateTime(input.startTime, "startTime"),
    map: input.map === undefined ? null : requiredText(input.map, "map", 30),
  };
}
