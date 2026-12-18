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

// 1 → "1st", 2 → "2nd", 11 → "11th"
export function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
  return `${n}${suffix}`;
}
