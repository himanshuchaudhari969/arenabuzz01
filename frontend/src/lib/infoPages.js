// Site pages reached from the header menu and the footer. Their content comes later.
export const INFO_PAGES = [
  { slug: "about", title: "About us" },
  { slug: "support", title: "Get support" },
  { slug: "advertise", title: "Advertise with us" },
];

export const infoPageBySlug = (slug) => INFO_PAGES.find((page) => page.slug === slug) ?? null;
