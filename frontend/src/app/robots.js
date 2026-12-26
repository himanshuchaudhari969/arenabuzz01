import { SITE_URL } from "@/lib/seo";

// robots.txt: search engines may read every public page. The admin panel is not named here, because anyone
// can read this file; its own pages tell search engines not to list them (app/admin/layout.js).
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
