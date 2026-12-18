import { GAME_CODES } from "../models/Game.js";

// An error with an HTTP status. The error handler sends it to the client.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (thing) => new HttpError(404, `${thing} not found`);

const badRequest = (message) => new HttpError(400, message);

// The parse helpers check request input before any database call.

const OBJECT_ID = /^[0-9a-f]{24}$/i;

export function parseId(value, name = "id", { required = true } = {}) {
  if ((value === undefined || value === null) && !required) return null;
  if (typeof value !== "string" || !OBJECT_ID.test(value)) {
    throw badRequest(`${name} is not a valid id`);
  }
  return value;
}

export function parseEnum(value, allowed, name, { required = false } = {}) {
  if (value === undefined && !required) return null;
  if (!allowed.includes(value)) {
    throw badRequest(`${name} must be one of: ${allowed.join(", ")}`);
  }
  return value;
}

export const parseGameCode = (value) => parseEnum(value, GAME_CODES, "game", { required: true });

export function parseLimit(value, { fallback, max }) {
  if (value === undefined) return fallback;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw badRequest(`limit must be a whole number from 1 to ${max}`);
  }
  return limit;
}

export function parseSearch(value) {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string" || value.length > 50) {
    throw badRequest("search must be text of at most 50 characters");
  }
  return value.trim();
}

export function parseInteger(value, name, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw badRequest(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

// Like parseInteger, but null or a missing value means "not entered".
export function parseOptionalInteger(value, name, range) {
  if (value === undefined || value === null) return null;
  return parseInteger(value, name, range);
}

export function parseText(value, name) {
  if (typeof value !== "string" || value.length === 0 || value.length > 200) {
    throw badRequest(`${name} is required`);
  }
  return value;
}
