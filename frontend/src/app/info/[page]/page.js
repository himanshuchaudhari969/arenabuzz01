import Link from "next/link";
import { notFound } from "next/navigation";
import { INFO_PAGES, infoPageBySlug } from "@/lib/infoPages";

export function generateStaticParams() {
  return INFO_PAGES.map((page) => ({ page: page.slug }));
}

export async function generateMetadata({ params }) {
  const page = infoPageBySlug((await params).page);
  return { title: page ? `${page.title} · ArenaBuzz` : "ArenaBuzz" };
}

// About us, Get support, Advertise with us. Their content is still to be written.
export default async function InfoPage({ params }) {
  const page = infoPageBySlug((await params).page);
  if (!page) notFound();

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
