// Structured data for Google: the site's name, so search results show "ArenaBuzz"
// (and not the host's name, such as "Vercel"). See developers.google.com/search/docs/appearance/site-names
export function websiteSchema(siteUrl) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ArenaBuzz",
    alternateName: ["Arena Buzz", "ArenaBuzz Esports"],
    url: `${siteUrl}/`,
  };
}
