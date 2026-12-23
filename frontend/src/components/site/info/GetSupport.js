import { ContactList, PageSection } from "@/components/site/PageText";

// How to report a wrong score or ask for a player detail change.
export default function GetSupport() {
  return (
    <>
      <PageSection title="Found a mistake?">
        <p>Spotted a wrong score, a missing kill or an old player detail? Tell us and we&apos;ll fix it.</p>
      </PageSection>
      <PageSection title="Write to us">
        <ContactList />
        <p>
          Please include the game, tournament, match number and what is wrong. Players and teams can also ask us to
          update or remove their information.
        </p>
        <p>We usually reply within 2–3 days.</p>
      </PageSection>
    </>
  );
}
