import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Biodata from "@/components/player/Biodata";
import CareerTable from "@/components/player/CareerTable";
import OverallStats from "@/components/player/OverallStats";
import TeamHistory from "@/components/player/TeamHistory";
import Avatar from "@/components/ui/Avatar";
import ProfileTabs from "@/components/ui/ProfileTabs";
import TeamFlag from "@/components/ui/TeamFlag";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { gameOrNotFound, getOrNotFound } from "@/lib/data";
import { itemMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return itemMetadata(`/players/${id}`, (p) => ({
    title: p.ign,
    description: `${p.ign}${p.team ? ` (${p.team.name})` : ""}: ${p.game.name} player profile with career, stats and tournament history.`,
  }));
}

// Player profile: name and overall numbers on top, then buttons for Biodata, Career and Team history.
export default function PlayerPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ game, id }) => (
        <PlayerProfile game={gameOrNotFound(game)} id={id} />
      ))}
    </Suspense>
  );
}

async function PlayerProfile({ game, id }) {
  const player = await getOrNotFound(`/players/${id}`);
  if (player.game.code !== game.code) notFound();

  const { stats, team, tournamentHistory } = player;
  const tabs = [
    { key: "biodata", label: "Biodata", content: <Biodata player={player} game={game} /> },
    { key: "career", label: "Career", content: <CareerTable game={game} history={tournamentHistory} /> },
    {
      key: "teams",
      label: "Team history",
      content: <TeamHistory game={game} career={player.careerHistory} now={new Date().toISOString()} />,
    },
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <Avatar name={player.ign} photo={player.photo} size={112} dark sizeClass="size-18! text-[22px]! sm:size-28! sm:text-[36px]!" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-night-muted sm:text-sm">
                {player.role} ·{" "}
                {team ? (
                  <span className="inline-block">
                    <Link href={`/${game.slug}/teams/${team._id}`} className="text-night-link hover:underline">
                      {team.name}
                    </Link>
                    <TeamFlag team={team} inline />
                  </span>
                ) : (
                  "No current team"
                )}
              </p>
              <h1 className="text-[22px] leading-tight sm:mt-1 font-extrabold break-words sm:text-[36px]">{player.ign}</h1>
              <p className="text-[15px] leading-tight font-bold sm:mt-1 sm:text-lg">
                Global Rank <span className="text-gold">#{player.ranks.global ?? "__"}</span>
              </p>
            </div>
          </div>
          {stats.matches > 0 && <OverallStats stats={stats} tournamentCount={tournamentHistory.length} />}
        </div>
      </section>
      <ProfileTabs tabs={tabs} />
      {player.realName && (
        <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-muted sm:px-6">
          Biodata and team history:{" "}
          <a
            href={`https://liquipedia.net/${game.code === "FREE_FIRE" ? "freefire" : "pubgmobile"}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Liquipedia
          </a>{" "}
          (CC BY-SA) and public reports. See a mistake? <Link href="/info/support" className="underline">Tell us</Link>.
        </p>
      )}
    </>
  );
}
