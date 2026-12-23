import Link from "next/link";
import { notFound } from "next/navigation";
import PrivacyPolicy from "@/components/site/legal/PrivacyPolicy";
import TermsOfUse from "@/components/site/legal/TermsOfUse";
import { LEGAL_UPDATED } from "@/components/site/legal/LegalText";
import { SITE_PAGES, infoPageBySlug } from "@/lib/infoPages";

// Pages whose text is written. The others still show "Coming soon".
const CONTENT = { privacy: PrivacyPolicy, terms: TermsOfUse };

export function generateStaticParams() {
  return SITE_PAGES.map((page) => ({ page: page.slug }));
}

export async function generateMetadata({ params }) {
  const page = infoPageBySlug((await params).page);
  return page ? { title: page.title } : {};
}

// About us, Get support, Advertise with us, Privacy Policy, Terms of Use.
export default async function InfoPage({ params }) {
  const page = infoPageBySlug((await params).page);
  if (!page) notFound();
  const Content = CONTENT[page.slug];

  if (Content) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-[28px] font-extrabold">{page.title}</h1>
        <p className="mt-1 text-sm text-muted">Last updated: {LEGAL_UPDATED}</p>
        <article className="mt-5 rounded-card border border-line bg-white px-6 py-7">
          <Content />
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-[28px] font-extrabold">{page.title}</h1>
      <section className="mt-5 rounded-card border border-line bg-white px-6 py-8 text-center">
        <p className="text-lg font-bold">Coming soon</p>
        <p className="mt-1 text-muted">This page is being written. Please check back later.</p>
        <Link href="/bgmi" className="mt-4 inline-block text-sm font-semibold text-brand">
          ← Back to live scores
        </Link>
      </section>
    </div>
  );
}
