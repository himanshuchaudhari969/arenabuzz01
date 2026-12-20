import Image from "next/image";
import { Suspense } from "react";
import PillTabs from "@/components/ui/PillTabs";
import { SkeletonBox } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { formatDay, formatDuration } from "@/lib/format";
import { gameMetadata } from "@/lib/seo";

// Same values as the backend's video categories.
const CATEGORIES = [
  { value: "highlights", label: "Highlights" },
  { value: "full-match", label: "Full matches" },
  { value: "interview", label: "Interviews" },
];

export function generateMetadata({ params }) {
  return gameMetadata(params, "videos", "{game} esports highlights, full matches and interviews.");
}

// Videos of one game, filtered by ?category=.
export default function VideosPage({ params, searchParams }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <h1 className="mb-4 text-[28px] font-extrabold">Videos</h1>
      <Suspense fallback={<SkeletonBox className="h-96" />}>
        {Promise.all([params, searchParams]).then(([{ game }, query]) => {
          const category = CATEGORIES.find((c) => c.value === query.category) ?? null;
          return <Videos game={gameOrNotFound(game)} category={category} />;
        })}
      </Suspense>
    </div>
  );
}

async function Videos({ game, category }) {
  const filter = category ? `&category=${category.value}` : "";
  const { videos } = await apiGet(`/videos?game=${game.code}${filter}&limit=30`);
  const base = `/${game.slug}/videos`;
  const tabs = [
    { label: "All", href: base, active: !category },
    ...CATEGORIES.map((c) => ({ label: c.label, href: `${base}?category=${c.value}`, active: c === category })),
  ];

  return (
    <>
      <PillTabs tabs={tabs} label="Video type" />
      {videos.length === 0 ? (
        <p className="text-muted">No videos here yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} game={game} />
          ))}
        </div>
      )}
    </>
  );
}

function VideoCard({ video, game }) {
  const meta = [game.name, video.tournament?.name, formatDay(video.publishedAt)].filter(Boolean).join(" · ");
  const body = (
    <>
      <span className="relative flex aspect-video items-center justify-center bg-night-card">
        {video.thumbnail && <Image src={video.thumbnail} alt="" fill unoptimized className="object-cover" />}
        <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" className="relative">
          <circle cx="24" cy="24" r="23" className="fill-white" fillOpacity="0.9" />
          <path d="M19 15l14 9-14 9z" className="fill-ink" />
        </svg>
        <span className="absolute right-2 bottom-2 rounded bg-black px-1.5 py-0.5 text-xs font-semibold text-white">
          {formatDuration(video.durationSeconds)}
        </span>
      </span>
      <span className="block px-4 py-3">
        <span className="block text-[15px] leading-snug font-bold">{video.title}</span>
        <span className="mt-1 block text-xs text-muted">{meta}</span>
      </span>
    </>
  );

  const box = "block overflow-hidden rounded-card border border-line bg-white text-ink";
  // A video with a url (e.g. YouTube) opens it in a new tab.
  if (!video.url) return <article className={box}>{body}</article>;
  return (
    <a href={video.url} target="_blank" rel="noopener noreferrer" className={`${box} hover:border-brand`}>
      {body}
    </a>
  );
}
