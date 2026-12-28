import { Inter } from "next/font/google";
import { SITE_URL } from "@/lib/seo";
import KeepConnection from "@/components/site/KeepConnection";
import SiteAnalytics from "@/components/site/SiteAnalytics";
import { websiteSchema } from "@/lib/siteSchema";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const DESCRIPTION = "Live scores, points tables and player stats for BGMI and Free Fire esports tournaments.";

// Defaults for every page. A page's own title becomes "<title> · ArenaBuzz".
export const metadata = {
  metadataBase: new URL(SITE_URL),
  // Tells Google each page's one real address ("./" = the page itself, without ?tab=...).
  alternates: { canonical: "./" },
  title: { default: "ArenaBuzz · BGMI and Free Fire live scores", template: "%s · ArenaBuzz" },
  description: DESCRIPTION,
  applicationName: "ArenaBuzz",
  openGraph: { type: "website", siteName: "ArenaBuzz", description: DESCRIPTION, images: ["/images/logo.png"] },
  twitter: { card: "summary" },
  // Proves to Google Search Console that this site is ours. Public by design.
  // First arenabuzz.in, then the old arenabuzz.vercel.app address.
  verification: {
    google: ["QRtG2LtQDcQx-LDFcyyQkWki6-Bd-PHGSTKHHP7FVhw", "qqm3mKgCpwjrwtOp81Dr4QqoUyk5iuwsNMcy9jQNZs4"],
  },
};

// The site name for Google, as JSON-LD. "<" is escaped so the JSON cannot close the script tag.
const SITE_SCHEMA = JSON.stringify(websiteSchema(SITE_URL)).replace(/</g, "\\u003c");

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_SCHEMA }} />
        {children}
        <KeepConnection />
        <SiteAnalytics />
      </body>
    </html>
  );
}
