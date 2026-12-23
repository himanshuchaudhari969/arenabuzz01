// Site pages reached from the header menu and the footer.
// Info pages are in the ☰ menu and the footer; legal pages only in the footer.
export const INFO_PAGES = [
  { slug: "about", title: "About us" },
  { slug: "support", title: "Get support" },
  { slug: "advertise", title: "Advertise with us" },
];

// `updated` is the "Last updated" date shown on the page: change it with the text.
export const LEGAL_PAGES = [
  { slug: "privacy", title: "Privacy Policy", updated: "24 December 2026" },
  { slug: "terms", title: "Terms of Use", updated: "23 December 2026" },
];

export const SITE_PAGES = [...INFO_PAGES, ...LEGAL_PAGES];

// Where visitors write about support, privacy, corrections, takedowns and ads.
export const CONTACT_EMAIL = "himanshu1@me.iitr.ac.in";
// ArenaBuzz's Instagram handle. While it is null, no Instagram link is shown.
export const INSTAGRAM_HANDLE = null;

// The ways to reach ArenaBuzz: email always, Instagram when a handle is set.
export function contactLinks(instagramHandle = INSTAGRAM_HANDLE) {
  const links = [{ kind: "email", label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }];
  if (instagramHandle) {
    const name = instagramHandle.replace(/^@/, "");
    links.push({ kind: "instagram", label: `@${name}`, href: `https://www.instagram.com/${name}/` });
  }
  return links;
}

export const infoPageBySlug = (slug) => SITE_PAGES.find((page) => page.slug === slug) ?? null;
