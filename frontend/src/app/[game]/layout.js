import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import SlowNotice from "@/components/site/SlowNotice";
import { gameOrNotFound } from "@/lib/data";
import { GAMES } from "@/lib/games";

// Every viewer page lives under /bgmi or /free-fire.
export function generateStaticParams() {
  return GAMES.map((game) => ({ game: game.slug }));
}

export default async function GameLayout({ children, params }) {
  const game = gameOrNotFound((await params).game);

  return (
    <>
      <SiteHeader game={game} />
      <main className="flex-1">{children}</main>
      <SlowNotice />
      <SiteFooter />
    </>
  );
}
