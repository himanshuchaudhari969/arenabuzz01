import RankingPage from "@/components/ranking/RankingPage";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "team rankings", "Overall ranking of Indian {game} esports teams.");
}

export default function IndiaRankingPage({ params }) {
  return <RankingPage params={params} list="india" />;
}
