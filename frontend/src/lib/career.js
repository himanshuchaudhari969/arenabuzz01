import { formatMonthYear } from "./format.js";

// A player's team history: [{ team, from, to }]. from null = the joining date is not known, to null = the current team.

const endOf = (entry) => (entry.to ? new Date(entry.to).getTime() : Infinity);

// Current team first, then the latest. The same team twice in a row becomes one entry.
export function teamHistory(career) {
  const joined = [];
  for (const entry of [...career].sort((a, b) => endOf(b) - endOf(a))) {
    const newer = joined.at(-1);
    if (newer?.team._id === entry.team._id) newer.from = entry.from;
    else joined.push({ ...entry });
  }
  return joined;
}

// "Jul 2025 – Present", "Mar 2023 – Jul 2025", "Until Dec 2026", or "" for a current team with no known joining date.
export function periodLabel({ from, to }) {
  if (!from) return to ? `Until ${formatMonthYear(to)}` : "";
  return `${formatMonthYear(from)} – ${to ? formatMonthYear(to) : "Present"}`;
}

const plural = (count, word) => (count > 0 ? `${count} ${word}${count === 1 ? "" : "s"}` : "");

// "1 year 5 months" (full months only).
export function durationLabel(from, to) {
  const start = new Date(from);
  const end = new Date(to);
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  return [plural(Math.floor(months / 12), "year"), plural(months % 12, "month")].filter(Boolean).join(" ") || "Less than a month";
}
