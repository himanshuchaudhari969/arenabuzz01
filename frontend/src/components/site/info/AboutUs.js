import { ContactList, PageSection } from "@/components/site/PageText";

// Who makes ArenaBuzz and why.
export default function AboutUs() {
  return (
    <>
      <PageSection title="Who we are">
        <p>
          ArenaBuzz is an independent esports site for BGMI and Free Fire fans, built by a student at IIT Roorkee.
        </p>
        <p>
          We bring live match points, overall points tables, schedules, squads and player profiles to one place, so
          fans can follow every tournament match by match, the way cricket fans follow a scorecard.
        </p>
      </PageSection>
      <PageSection title="What you'll find">
        <ul className="list-disc space-y-1 pl-5">
          <li>Live points that update during the match, kill by kill</li>
          <li>Overall standings for every stage</li>
          <li>Team squads and player profiles with career history</li>
          <li>Results with the match MVP</li>
        </ul>
      </PageSection>
      <PageSection title="Contact">
        <ContactList />
      </PageSection>
      <p className="mt-7 text-sm text-muted">
        ArenaBuzz is not affiliated with Krafton, Garena or any tournament organizer.
      </p>
    </>
  );
}
