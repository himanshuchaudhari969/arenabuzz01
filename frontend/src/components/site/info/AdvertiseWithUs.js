import { ContactList, PageSection } from "@/components/site/PageText";

// For brands, teams and organizers who want to work with ArenaBuzz.
export default function AdvertiseWithUs() {
  return (
    <>
      <PageSection title="Reach esports fans">
        <p>ArenaBuzz reaches BGMI and Free Fire fans during live tournaments.</p>
        <p>
          We are open to sponsorships, banner placements and tournament partnerships with brands, teams and organizers.
        </p>
      </PageSection>
      <PageSection title="Get in touch">
        <ContactList />
        <p>Tell us your brand name, what you&apos;d like to promote and your budget or idea.</p>
      </PageSection>
    </>
  );
}
