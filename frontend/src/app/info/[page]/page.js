import { notFound } from "next/navigation";
import AboutUs from "@/components/site/info/AboutUs";
import AdvertiseWithUs from "@/components/site/info/AdvertiseWithUs";
import GetSupport from "@/components/site/info/GetSupport";
import PrivacyPolicy from "@/components/site/legal/PrivacyPolicy";
import TermsOfUse from "@/components/site/legal/TermsOfUse";
import { LEGAL_UPDATED } from "@/components/site/PageText";
import { SITE_PAGES, infoPageBySlug, isLegalPage } from "@/lib/infoPages";

// The text of each page, by slug.
const CONTENT = {
  about: AboutUs,
  support: GetSupport,
  advertise: AdvertiseWithUs,
  privacy: PrivacyPolicy,
  terms: TermsOfUse,
};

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

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-[28px] font-extrabold">{page.title}</h1>
      {isLegalPage(page.slug) && <p className="mt-1 text-sm text-muted">Last updated: {LEGAL_UPDATED}</p>}
      <article className="mt-5 rounded-card border border-line bg-white px-6 py-7">
        <Content />
      </article>
    </div>
  );
}
