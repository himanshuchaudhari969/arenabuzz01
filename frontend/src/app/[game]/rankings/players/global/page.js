import PlayerRankingPage from "@/components/ranking/PlayerRankingPage";
import { gameMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const metadata = await gameMetadata(params, "global player rankings", "World ranking of PUBG Mobile and {game} esports players.");
  // Nothing to find here yet, so Google does not list the page.
  return { ...metadata, robots: { index: false } };
}

export default function GlobalPlayerRankingPage({ params }) {
  return <PlayerRankingPage params={params} list="global" />;
}
