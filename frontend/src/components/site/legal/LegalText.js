import { CONTACT_EMAIL } from "@/lib/infoPages";

// Building blocks for the Privacy Policy and Terms of Use pages.
export const LEGAL_UPDATED = "23 December 2026";

export function LegalSection({ title, children }) {
  return (
    <section className="mt-7 first:mt-0">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand hover:underline">
      {CONTACT_EMAIL}
    </a>
  );
}
