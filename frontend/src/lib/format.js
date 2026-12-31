// Seconds since the match started → "mm:ss".
export function formatMatchTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

// Times are shown in India time, also when the server runs in another time zone.
const TIME_ZONE = "Asia/Kolkata";

// "Fri 18 Dec, 2:30 pm"
export function formatDateTime(value) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

// "2:30 pm"
export function formatTime(value) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  });
}

// "Fri 18 Dec"
export function formatDay(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// "Skyline" → "SK"
export function initials(name) {
  return name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
}

// 16 → "16 teams", 0 → "Teams coming soon" (a tournament announced before its teams)
export function teamCountLabel(count) {
  return count > 0 ? `${count} teams` : "Teams coming soon";
}

// 1 → "1st", 2 → "2nd", 11 → "11th"
export function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
  return `${n}${suffix}`;
}

// "10–19 Dec" or "28 Nov – 3 Dec"
export function formatDateRange(start, end) {
  const part = (value, options) =>
    new Date(value).toLocaleDateString("en-IN", { timeZone: TIME_ZONE, ...options });
  const sameMonth = part(start, { month: "short" }) === part(end, { month: "short" });
  if (sameMonth) return `${part(start, { day: "numeric" })}–${part(end, { day: "numeric", month: "short" })}`;
  return `${part(start, { day: "numeric", month: "short" })} – ${part(end, { day: "numeric", month: "short" })}`;
}

// "Aug 2026"
export function formatMonthYear(value) {
  return new Date(value).toLocaleDateString("en-IN", { timeZone: TIME_ZONE, month: "short", year: "numeric" });
}

// Groups matches by their day in India time, keeping their order: [{ day, items }]
export function groupByDay(matches) {
  const groups = [];
  for (const match of matches) {
    const day = formatDay(match.startTime);
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(match);
    else groups.push({ day, items: [match] });
  }
  return groups;
}

// "2026"
export function formatYear(value) {
  return new Date(value).toLocaleDateString("en-IN", { timeZone: TIME_ZONE, year: "numeric" });
}

// "1 Mar 2002"
export function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// 252 → "4:12", 25398 → "7:03:18"
export function formatDuration(seconds) {
  const pad = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(seconds % 60)}`;
}

// "2026-12-21T12:30:00.000Z" → "2026-12-21T18:00" in the browser's time, for <input type="datetime-local">.
export function localDateTimeInput(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Where a match belongs: "Grand Finals · Day 1", or only the stage when it has no days.
export function stageLabel(match) {
  return [match.stage?.name, match.day?.name].filter(Boolean).join(" · ");
}

// The site a link leads to, e.g. "sportskeeda.com". "" for our own pages (/…).
export function siteName(url) {
  return url?.startsWith("http") ? new URL(url).hostname.replace(/^www\./, "") : "";
}

// An average with a fixed number of decimals, halves rounded up: (0.9548, 1) → "1.0", (0.475, 2) → "0.48"
export function formatAverage(value, decimals) {
  const factor = 10 ** decimals;
  return (Math.round(value * factor) / factor).toFixed(decimals);
}

// A place in a ranking: 15 → "#15", null → "#__" (not ranked; owner's choice)
export const formatRank = (rank) => `#${rank ?? "__"}`;
