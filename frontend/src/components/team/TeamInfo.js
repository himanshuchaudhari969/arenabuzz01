import TeamFlag from "@/components/ui/TeamFlag";

// Details of the team. A line without a value is left out.
export default function TeamInfo({ team }) {
  const rows = [
    ["Name", team.name],
    ["Short name", team.shortName],
    ["Game", team.game.name],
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
    ["Global rank", team.ranks.global && `#${team.ranks.global}`],
    ["India rank", team.ranks.india && `#${team.ranks.india}`],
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
