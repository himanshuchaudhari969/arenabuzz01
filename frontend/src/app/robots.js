import { SITE_URL } from "@/lib/seo";

// robots.txt: search engines may read every public page, but not the admin panel.
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/admin" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
