import { Inter } from "next/font/google";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const DESCRIPTION = "Live scores, points tables and player stats for BGMI and Free Fire esports tournaments.";

// Defaults for every page. A page's own title becomes "<title> · ArenaBuzz".
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ArenaBuzz · BGMI and Free Fire live scores", template: "%s · ArenaBuzz" },
  description: DESCRIPTION,
  applicationName: "ArenaBuzz",
  openGraph: { type: "website", siteName: "ArenaBuzz", description: DESCRIPTION, images: ["/images/logo.png"] },
  twitter: { card: "summary" },
  // Proves to Google Search Console that this site is ours. Public by design.
  verification: { google: "qqm3mKgCpwjrwtOp81Dr4QqoUyk5iuwsNMcy9jQNZs4" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
