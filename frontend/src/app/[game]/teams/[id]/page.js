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
import { formatRank } from "@/lib/format";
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
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <TeamLogo team={team} size={112} className="bg-brand" onDark sizeClass="size-18! text-[22px]! sm:size-28! sm:text-[36px]!" />
            <div className="min-w-0">
              <h1 className="text-[22px] leading-tight font-extrabold break-words sm:text-[36px]">{team.name}</h1>
              {(team.country || team.archived) && (
                <p className="text-[13px] font-semibold text-night-muted sm:mt-1 sm:text-sm">
                  {team.country}
                  <TeamFlag team={team} inline />
                  {team.archived && " · Archived"}
                </p>
              )}
              <p className="text-[15px] font-bold sm:mt-1.5 sm:text-lg">
                Global Rank <span className="text-gold">{formatRank(team.ranks.global)}</span>
              </p>
            </div>
          </div>
          {team.stats && <TeamOverall game={game} stats={team.stats} tournamentCount={team.results.length} />}
        </div>
      </section>
      <ProfileTabs tabs={tabs} />
    </>
  );
}
