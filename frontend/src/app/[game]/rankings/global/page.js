import RankingPage from "@/components/ranking/RankingPage";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "global team rankings", "World ranking of PUBG Mobile and {game} esports teams.");
}

export default function GlobalRankingPage({ params }) {
  return <RankingPage params={params} list="global" />;
}
