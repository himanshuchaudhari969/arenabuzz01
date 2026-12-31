import { notFound } from "next/navigation";
import { Suspense } from "react";
import RecentMatches from "@/components/team/RecentMatches";
import TeamInfo from "@/components/team/TeamInfo";
import TeamOverall from "@/components/team/TeamOverall";
import TeamResults from "@/components/team/TeamResults";
import TeamRoster from "@/components/team/TeamRoster";
import TeamTitles from "@/components/team/TeamTitles";
import ProfileTabs from "@/components/ui/ProfileTabs";
import TeamFlag from "@/components/ui/TeamFlag";
import TeamLogo from "@/components/ui/TeamLogo";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/teams/${id}`, (team) => ({
    title: team.name,
    description: `${team.name}: ${team.game.name} esports roster, stats, tournament results and titles.`,
  }));
}

// Team profile (owner's sketch): logo, name, rank and overall numbers on top, then five buttons.
export default function TeamPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ game, id }) => (
        <TeamProfile game={gameOrNotFound(game)} id={id} />
      ))}
    </Suspense>
  );
}

async function TeamProfile({ game, id }) {
  const team = await getOrNotFound(`/teams/${id}`);
  if (team.game.code !== game.code) notFound();

  const tabs = [
    { key: "info", label: "Info", content: <TeamInfo team={team} /> },
    { key: "roster", label: "Current roster", content: <TeamRoster game={game} players={team.players} /> },
    { key: "results", label: "Tournament results", content: <TeamResults game={game} results={team.results} /> },
    { key: "titles", label: "Achievements", content: <TeamTitles titles={team.titles} /> },
    { key: "matches", label: "Recent matches", content: <RecentMatches game={game} matches={team.recentMatches} /> },
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <TeamLogo team={team} size={112} className="bg-brand" onDark />
            <div className="min-w-0">
              <h1 className="text-[26px] leading-tight font-extrabold break-words sm:text-[36px]">{team.name}</h1>
              <p className="mt-1 text-sm font-semibold text-night-muted">
                {game.name}
                {team.country && (
                  <>
                    {" · "}
                    {team.country}
                    <TeamFlag team={team} inline />
                  </>
                )}
                {team.archived && " · Archived"}
              </p>
              <TeamRank ranks={team.ranks} />
            </div>
          </div>
          {team.stats && <TeamOverall game={game} stats={team.stats} tournamentCount={team.results.length} />}
        </div>
      </section>
      <ProfileTabs tabs={tabs} />
    </>
  );
}

// The global rank; a team that is only in the Indian ranking shows that one.
function TeamRank({ ranks }) {
  const [label, rank] = ranks.global ? ["Global Rank", ranks.global] : ["India Rank", ranks.india];
  if (!rank) return null;
  return (
    <p className="mt-1.5 text-lg font-bold">
      {label} <span className="text-gold">#{rank}</span>
    </p>
  );
}
