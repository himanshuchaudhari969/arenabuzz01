// Video length in the admin form: typed as "12:05" (minutes:seconds), saved as seconds.

// "12:05" → 725, "" → 0. null when the text is not minutes:seconds (e.g. "12:75", "abc").
export function parseDuration(text) {
  const value = text.trim();
  if (value === "") return 0;
  const match = /^(\d{1,4}):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

// 725 → "12:05", 0 → "".
export function formatDurationInput(seconds) {
  if (!seconds) return "";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
