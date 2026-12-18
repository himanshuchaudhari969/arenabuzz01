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
  if (value === undefined && !required) return null;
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
