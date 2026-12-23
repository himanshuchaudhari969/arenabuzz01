import { CONTACT_EMAIL, contactLinks } from "@/lib/infoPages";

// Building blocks for the info and legal pages (About us, Privacy Policy, ...).
export const LEGAL_UPDATED = "23 December 2026";

export function PageSection({ title, children }) {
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

const CONTACT_NAMES = { email: "Email", instagram: "Instagram" };

// Email, and Instagram when a handle is set.
export function ContactList() {
  return (
    <ul className="space-y-1">
      {contactLinks().map((link) => (
        <li key={link.kind}>
          <span className="font-semibold text-ink">{CONTACT_NAMES[link.kind]}:</span>{" "}
          <a
            href={link.href}
            className="font-semibold text-brand hover:underline"
            {...(link.kind === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
