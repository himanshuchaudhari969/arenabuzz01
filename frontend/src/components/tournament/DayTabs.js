import PillTabs from "@/components/ui/PillTabs";

// Under the stage: the whole stage added together, then one table per day.
// Hidden for a stage without days. hrefFor(dayId) gives a tab's link; null = the whole stage.
export default function DayTabs({ standings, hrefFor }) {
  const { stage, day } = standings;
  const days = stage.days ?? [];
  if (days.length === 0) return null;
  const tabs = [
    { label: "All days", href: hrefFor(null), active: !day },
    ...days.map((d) => ({ label: d.name, href: hrefFor(d._id), active: d._id === day?._id })),
  ];
  return <PillTabs sub tabs={tabs} label={`Days of ${stage.name}`} />;
}
