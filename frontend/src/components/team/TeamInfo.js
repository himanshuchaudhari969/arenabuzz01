import TeamFlag from "@/components/ui/TeamFlag";

const rankLabel = (rank) => (rank ? `#${rank}` : "–");

// Details of the team. A line without a value is left out, but a rank is always there: "–" when out of the ranking.
// The India rank is only for Indian teams.
export default function TeamInfo({ team }) {
  const rows = [
    ["Name", team.name],
    ["Short name", team.shortName],
    [
      "Country",
      team.country && (
        <>
          {team.country}
          <TeamFlag team={team} inline />
        </>
      ),
    ],
    ["Founded", team.foundedYear],
    ["India rank", team.country === "India" && rankLabel(team.ranks.india)],
    ["Global rank", rankLabel(team.ranks.global)],
    ["Titles", team.titles.length || null],
    ["Status", team.archived ? "No longer plays" : null],
  ].filter(([, value]) => value);
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-4 border-t border-line-soft py-3 text-[15px] first:border-t-0">
          <dt className="w-28 shrink-0 text-muted">{label}</dt>
          <dd className="min-w-0 font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
