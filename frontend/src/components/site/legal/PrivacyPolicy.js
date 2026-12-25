import { ContactLink, PageSection } from "@/components/site/PageText";

// What ArenaBuzz does and does not collect. Keep it true to the site: update it before adding ads or analytics.
export default function PrivacyPolicy() {
  return (
    <>
      <PageSection title="In short">
        <p>
          ArenaBuzz shows esports scores, points tables, schedules and player profiles. You do not need an account to use
          it, and we do not ask for your name, email or phone number.
        </p>
      </PageSection>
      <PageSection title="What we collect">
        <p>We do not collect personal information from visitors.</p>
        <p>
          Like every website, our hosting providers keep short technical logs of requests (such as IP address, browser
          type and the page asked for) to run the site and keep it safe. We do not use these logs to identify you.
        </p>
      </PageSection>
      <PageSection title="Cookies and tracking">
        <p>ArenaBuzz does not use cookies or advertising trackers.</p>
        <p>
          We use Vercel Web Analytics to count visits and see which pages are read most. It does not use cookies and
          does not identify you. It sees the page you open, the site that sent you, your country, and your device and
          browser type.
        </p>
        <p>
          If we add ads or other analytics in the future, we will update this page before they go live and say what
          they collect.
        </p>
      </PageSection>
      <PageSection title="Admin login">
        <p>
          Only the ArenaBuzz team logs in, to update scores. The login is kept in the browser tab and is removed when the
          tab is closed.
        </p>
      </PageSection>
      <PageSection title="Services we use">
        <ul className="list-disc space-y-1 pl-5">
          <li>Vercel hosts the website and counts visits (Vercel Web Analytics).</li>
          <li>Render hosts our server.</li>
          <li>MongoDB Atlas stores match, team and player data.</li>
          <li>Videos open on YouTube, which has its own privacy policy.</li>
          <li>
            Some pictures, such as video previews and team logos, load from YouTube and other sites. Those sites can see
            your IP address when they send the picture.
          </li>
        </ul>
      </PageSection>
      <PageSection title="Player information">
        <p>
          Player profiles show public esports information, such as in-game name, real name, team and tournament history. If you are
          a player and want something corrected or removed, write to us.
        </p>
      </PageSection>
      <PageSection title="Changes to this policy">
        <p>When this policy changes, the date at the top of this page changes too.</p>
      </PageSection>
      <PageSection title="Contact">
        <p>
          Questions about privacy: <ContactLink />
        </p>
      </PageSection>
    </>
  );
}
