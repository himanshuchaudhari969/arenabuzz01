import PlayerRankingPage from "@/components/ranking/PlayerRankingPage";
import { gameMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const metadata = await gameMetadata(params, "player rankings", "Ranking of {game} esports players.");
  // Nothing to find here yet, so Google does not list the page.
  return { ...metadata, robots: { index: false } };
}

export default function IndiaPlayerRankingPage({ params }) {
  return <PlayerRankingPage params={params} list="india" />;
}
