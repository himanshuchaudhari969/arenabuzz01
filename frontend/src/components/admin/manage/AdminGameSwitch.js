"use client";

export const ADMIN_GAMES = [
  { code: "BGMI", label: "BGMI" },
  { code: "FREE_FIRE", label: "Free Fire" },
];

// BGMI / Free Fire buttons at the top of admin lists.
export default function AdminGameSwitch({ value, onChange }) {
  return (
    <div className="flex gap-2" role="group" aria-label="Game">
      {ADMIN_GAMES.map((g) => (
        <button
          key={g.code}
          type="button"
          onClick={() => onChange(g.code)}
          aria-pressed={value === g.code}
          className={`h-11 rounded-lg border px-4 text-sm font-bold ${
            value === g.code ? "border-ink bg-ink text-white" : "border-line bg-white"
          }`}
        >
          {g.label}
        </button>
      ))}
    </div>
  );
}
