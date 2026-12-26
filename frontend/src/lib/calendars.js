// Yearly tournament calendars (PDF) behind the "Annual calendar" button, by game slug, newest year first.
// The files are in public/files/ and are built by tools/calendars.py.
const YEARS = { bgmi: [2027, 2026], "free-fire": [2027] };

export const calendarsOf = (slug) =>
  (YEARS[slug] ?? []).map((year) => ({ year, file: `/files/${slug}-calendar-${year}.pdf` }));
