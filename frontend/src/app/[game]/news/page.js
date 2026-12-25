import Image from "next/image";
import { Suspense } from "react";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { formatDay, siteName } from "@/lib/format";
import { gameMetadata } from "@/lib/seo";

export function generateMetadata({ params }) {
  return gameMetadata(params, "esports news", "The latest {game} esports news: transfers, results and interviews.");
}

// News of one game: the featured story big at the top, then a card grid.
export default function NewsPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <h1 className="mb-4 text-[28px] font-extrabold">News</h1>
      <Suspense fallback={<NewsSkeleton />}>
        {params.then(({ game }) => (
          <News game={gameOrNotFound(game)} />
        ))}
      </Suspense>
    </div>
  );
}

async function News({ game }) {
  const { news } = await apiGet(`/news?game=${game.code}&limit=20`);
  if (news.length === 0) return <p className="text-muted">No {game.name} news yet.</p>;

  const [first, ...rest] = news;
  const top = first.featured ? first : null;
  const cards = top ? rest : news;

  return (
    <>
      {top && (
        <StoryLink story={top} className="mb-5 flex flex-wrap overflow-hidden">
          <Picture story={top} game={game} className="min-h-60 flex-[1_1_300px] text-3xl md:flex-[1_1_420px]" />
          <span className="block flex-[1_1_300px] p-6">
            <span className="block text-xs font-bold text-brand uppercase">
              {game.name} · {top.tag}
            </span>
            <span className="my-2 block text-2xl leading-tight font-bold">{top.title}</span>
            {top.summary && <span className="block text-[15px] leading-normal text-ink-soft">{top.summary}</span>}
            <Meta story={top} className="mt-3" />
          </span>
        </StoryLink>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {cards.map((story) => (
          <StoryLink key={story._id} story={story} className="block overflow-hidden">
            <Picture story={story} game={game} className="h-[150px] text-xl" />
            <span className="block px-4 py-3.5">
              <span className="block text-xs font-bold text-brand">{story.tag}</span>
              <span className="my-1 block text-base leading-snug font-bold">{story.title}</span>
              <Meta story={story} />
            </span>
          </StoryLink>
        ))}
      </div>
    </>
  );
}

// A story with a url opens it in a new tab. Without a url it is a plain card.
function StoryLink({ story, className, children }) {
  const box = `rounded-card border border-line bg-white text-ink ${className}`;
  if (!story.url) return <article className={box}>{children}</article>;
  return (
    <a href={story.url} target="_blank" rel="noopener noreferrer" className={`${box} hover:border-brand`}>
      {children}
    </a>
  );
}

// The day, and the site the full story is on.
function Meta({ story, className = "" }) {
  return (
    <span className={`block text-xs text-muted ${className}`}>
      {[formatDay(story.publishedAt), siteName(story.url)].filter(Boolean).join(" · ")}
    </span>
  );
}

// The story's photo. Without one: a plain dark card with the tournament's name (or the tag).
// Decorative: the title is next to it.
function Picture({ story, game, className }) {
  if (story.image) {
    return (
      <span className={`relative block bg-brand-soft ${className}`}>
        <Image src={story.image} alt="" fill unoptimized className="object-cover object-[50%_20%]" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex flex-col items-center justify-center gap-1.5 bg-brand-dark px-5 text-center ${className}`}
    >
      <span className="leading-tight font-extrabold text-gold">{story.tournament?.name || story.tag || game.name}</span>
      <span className="text-xs font-semibold text-night-mint-light">{game.name} esports</span>
    </span>
  );
}

function NewsSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <SkeletonBox className="mb-5 h-60" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {[0, 1, 2].map((i) => (
          <SkeletonBox key={i} className="h-56" />
        ))}
      </div>
    </div>
  );
}
