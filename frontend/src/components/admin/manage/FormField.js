// Shared pieces of the admin forms.

export const inputClass =
  "h-11 w-full rounded-lg border border-field-line bg-white px-3 text-sm outline-none focus:border-brand";
export const primaryButton =
  "h-11 rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60";
export const secondaryButton =
  "h-11 rounded-lg border border-line bg-white px-4 text-sm font-semibold hover:border-ink disabled:opacity-60";
export const dangerButton =
  "h-11 rounded-lg border border-live px-4 text-sm font-semibold text-live hover:bg-live hover:text-white disabled:opacity-60";

// A label above its input. `hint` is a short help line under it.
export default function FormField({ label, hint, children }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

// The backend's error message, read out by screen readers.
export function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm font-medium text-live">
      {message}
    </p>
  );
}

// "2026-12-19T00:00:00.000Z" → "2026-12-19" for <input type="date">.
export const dateInputValue = (value) => (value ? String(value).slice(0, 10) : "");
