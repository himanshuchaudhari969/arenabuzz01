# Legal pages (Privacy Policy, Terms of Use) — short design

**Why:** the owner wants ArenaBuzz to be an official site. Sponsors, ad networks and visitors expect a privacy policy and terms.

**Goals**
- `/info/privacy` (Privacy Policy) and `/info/terms` (Terms of Use), linked from the footer and listed in the sitemap.
- Short, honest text that matches what the site really does: no viewer accounts, no cookies, no analytics; admin token in sessionStorage; hosting logs at Vercel and Render; data in MongoDB Atlas; videos open on YouTube.
- Operator name: "ArenaBuzz". Contact: himanshu1@me.iitr.ac.in (given by the owner for these pages). "Last updated" date. Indian law.

**Non-goals:** cookie banner (no cookies), legal review, the ☰ header menu (stays About / Support / Advertise / Admin login).

**Anti-goals:** copy-pasted boilerplate that claims data collection the site does not do.

**Approaches**
1. Content in JSX components, one per page, rendered by the existing `/info/[page]` route (picked: same layout and route, no new dependency).
2. Markdown files + a markdown library (new dependency for two pages).
3. Separate `/privacy` and `/terms` routes (duplicates the info layout).

**How:** `frontend/src/lib/infoPages.js` gains `LEGAL_PAGES`, `SITE_PAGES` (info + legal) and `CONTACT_EMAIL`; `infoPageBySlug` looks in both. The info route, sitemap and footer use `SITE_PAGES`; the menu keeps `INFO_PAGES`. Content lives in `frontend/src/components/site/legal/`. Pages without content still show "Coming soon".

**Note in the Privacy Policy:** if ads or analytics are added later, the policy will be updated first.
