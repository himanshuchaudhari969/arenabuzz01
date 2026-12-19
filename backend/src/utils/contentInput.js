import { VIDEO_CATEGORIES } from "../models/Video.js";
import { HttpError } from "./http.js";
import { link, optionalText, pick, requiredText } from "./manageInput.js";

// Checks the admin's news and video forms before any database call.
// `partial: true` (edit forms) reads only the fields that were sent.
// The tournament link is read by the route (parseId), not here.

const badRequest = (message) => new HttpError(400, message);
const MAX_DURATION = 24 * 60 * 60;

// A date and time ("2026-12-19T18:30:00.000Z"). On a new item an empty value means now;
// on an edit an empty value is refused, so a date is never wiped by accident.
function publishedAt(partial) {
  return (value, name) => {
    if (!partial && (value === undefined || value === null || value === "")) return new Date();
    const date = typeof value === "string" && value !== "" ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) throw badRequest(`${name} must be a date and time`);
    return date;
  };
}

function flag(value, name) {
  if (value === undefined || value === null) return false;
  if (typeof value !== "boolean") throw badRequest(`${name} must be true or false`);
  return value;
}

function duration(value, name) {
  if (value === undefined || value === null) return 0;
  if (!Number.isInteger(value) || value < 0 || value > MAX_DURATION) {
    throw badRequest(`${name} must be a whole number of seconds`);
  }
  return value;
}

export function parseNewsInput(body, { partial }) {
  return pick(
    body,
    {
      title: (v, f) => requiredText(v, f, 140),
      summary: (v, f) => optionalText(v, f, 500),
      tag: (v, f) => optionalText(v, f, 30),
      image: link,
      url: link,
      featured: flag,
      publishedAt: publishedAt(partial),
    },
    partial,
  );
}

export function parseVideoInput(body, { partial }) {
  return pick(
    body,
    {
      title: (v, f) => requiredText(v, f, 140),
      category: (v, f) => {
        if (!VIDEO_CATEGORIES.includes(v)) throw badRequest(`${f} must be one of: ${VIDEO_CATEGORIES.join(", ")}`);
        return v;
      },
      durationSeconds: duration,
      thumbnail: link,
      url: link,
      publishedAt: publishedAt(partial),
    },
    partial,
  );
}
