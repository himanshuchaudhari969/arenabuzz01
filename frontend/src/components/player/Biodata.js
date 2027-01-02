import { formatDate, formatYear } from "@/lib/format";
import { rankLabel, rankingLists } from "@/lib/rankings";

// Without a nationality, the country of the team decides, or for a free agent a place in the Indian list.
function isIndian({ nationality, team, ranks }) {
  if (nationality) return nationality === "Indian";
  return team ? team.country === "India" : ranks.india !== null;
}

// Personal details. A line without a value is left out, but a rank is always there: "–" when out of the ranking.
// The rank in the game's Indian list (e.g. "BGMI rank") is only for Indian players.
export default function Biodata({ player, game }) {
  const { name: listName } = rankingLists(game).find((list) => list.key === "india");
  const rows = [
    ["Real name", player.realName],
    ["Born", player.dateOfBirth && formatDate(player.dateOfBirth)],
    ["Nationality", player.nationality],
    ["Hometown", player.hometown],
    ["Role", player.role],
    ["Current team", player.team?.name ?? "No current team"],
    [`${listName} rank`, isIndian(player) && rankLabel(player.ranks.india)],
    ["Global rank", rankLabel(player.ranks.global)],
    ["Jersey", player.jersey && `#${player.jersey}`],
    ["Years active", player.proDebut && `${formatYear(player.proDebut)} – present`],
    ["Device", player.device],
    ["In-game ID", player.inGameId],
  ].filter(([, value]) => value);
  const socials = [
    ["Instagram", player.instagram],
    ["YouTube", player.youtube],
  ].filter(([, href]) => href);

  return (
    <>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="flex gap-4 border-t border-line-soft py-3 text-[15px] first:border-t-0">
            <dt className="w-28 shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {socials.length > 0 && (
        <div className="flex flex-wrap gap-2.5 border-t border-line-soft pt-3.5">
          {socials.map(([label, href]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 items-center rounded-lg border border-field-line px-4 text-sm font-semibold text-brand hover:border-brand"
            >
              {label}
            </a>
          ))}
        </div>
      )}
    </>
  );
}
