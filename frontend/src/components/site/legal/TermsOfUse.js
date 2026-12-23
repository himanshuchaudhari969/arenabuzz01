import { ContactLink, LegalSection } from "./LegalText";

// The rules for using ArenaBuzz.
export default function TermsOfUse() {
  return (
    <>
      <LegalSection title="Using ArenaBuzz">
        <p>
          By using ArenaBuzz you agree to these terms. If you do not agree, please do not use the site. ArenaBuzz is free
          to use and needs no account.
        </p>
      </LegalSection>
      <LegalSection title="Scores and information">
        <p>
          We work hard to keep scores, points tables and player details correct, but live scores can be late or wrong.
          ArenaBuzz is not an official results service: the tournament organizer&apos;s results are final.
        </p>
        <p>The site is provided as it is, without any promise that it will always be available or free of errors.</p>
      </LegalSection>
      <LegalSection title="Trademarks">
        <p>
          BGMI is a trademark of Krafton and Free Fire is a trademark of Garena. Team names and logos belong to their
          owners. ArenaBuzz is an independent site and is not affiliated with, or endorsed by, them.
        </p>
      </LegalSection>
      <LegalSection title="Our content">
        <p>
          You may share links to ArenaBuzz pages. Please do not copy our points tables, stats or articles in bulk, or
          use them for a commercial service, without our written permission.
        </p>
      </LegalSection>
      <LegalSection title="Fair use of the site">
        <p>
          Do not try to break, overload or get into parts of the site that are not public, including the admin panel.
        </p>
      </LegalSection>
      <LegalSection title="Links to other sites">
        <p>
          Some pages link to other sites, such as YouTube. We are not responsible for their content or their policies.
        </p>
      </LegalSection>
      <LegalSection title="Corrections and takedowns">
        <p>
          Spotted a mistake, or want content about you or your team changed or removed? Write to <ContactLink /> and we
          will look into it.
        </p>
      </LegalSection>
      <LegalSection title="Changes and law">
        <p>
          We may update these terms; the date at the top of this page shows the latest version. These terms follow the
          laws of India.
        </p>
      </LegalSection>
    </>
  );
}
