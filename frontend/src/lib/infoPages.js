// Site pages reached from the header menu and the footer.
// Info pages are in the ☰ menu and the footer; legal pages only in the footer.
export const INFO_PAGES = [
  { slug: "about", title: "About us" },
  { slug: "support", title: "Get support" },
  { slug: "advertise", title: "Advertise with us" },
];

export const LEGAL_PAGES = [
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "terms", title: "Terms of Use" },
];

export const SITE_PAGES = [...INFO_PAGES, ...LEGAL_PAGES];

// Where visitors write about privacy, corrections and takedowns.
export const CONTACT_EMAIL = "himanshu1@me.iitr.ac.in";

export const infoPageBySlug = (slug) => SITE_PAGES.find((page) => page.slug === slug) ?? null;
