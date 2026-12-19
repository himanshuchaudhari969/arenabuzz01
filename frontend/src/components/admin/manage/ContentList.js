"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { formatDateTime } from "@/lib/format";
import AdminGameSwitch from "./AdminGameSwitch";
import { primaryButton } from "./FormField";
import { CONTENT_KINDS, VIDEO_CATEGORIES } from "./contentKinds";

const categoryLabel = (value) => VIDEO_CATEGORIES.find((c) => c.value === value)?.label ?? value;

// News stories or videos of one game, newest first. The game and the News/Videos choice
// live in the URL (?game=&kind=), so "← back" from a form returns to the same list.
export default function ContentList() {
  const router = useRouter();
  const params = useSearchParams();
  const game = params.get("game") === "FREE_FIRE" ? "FREE_FIRE" : "BGMI";
  const kind = params.get("kind") === "videos" ? "videos" : "news";
  const { token, request } = useAdminApi();
  const [loaded, setLoaded] = useState(null); // { key, items }
  const [error, setError] = useState(null);
  const key = `${game}/${kind}`;
  const info = CONTENT_KINDS[kind];

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/${kind}?game=${game}&limit=50`).then(
      (body) => !cancelled && setLoaded({ key, items: body[kind] }),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [game, kind, key, token, request]);

  const show = (next) => router.replace(`/admin/content?game=${next.game ?? game}&kind=${next.kind ?? kind}`);
  const items = loaded?.key === key ? loaded.items : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">News &amp; Videos</h1>
        <AdminGameSwitch value={game} onChange={(code) => show({ game: code })} />
        <Link href={`/admin/content/${kind}/new?game=${game}`} className={`ml-auto flex items-center ${primaryButton}`}>
          + New {info.noun}
        </Link>
      </div>

      <div className="mt-4 flex gap-2" role="group" aria-label="Show">
        {Object.entries(CONTENT_KINDS).map(([value, k]) => (
          <button
            key={value}
            type="button"
            onClick={() => show({ kind: value })}
            aria-pressed={kind === value}
            className={`h-9 rounded-full border px-4 text-sm font-semibold ${
              kind === value ? "border-brand bg-brand text-white" : "border-line bg-white"
            }`}
          >
            {k.title}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-live">{error}</p>}
      {!items && !error && <p className="mt-6 text-muted">Loading…</p>}
      {items && (
        <ul className="mt-4 overflow-hidden rounded-card border border-line bg-white">
          {items.length === 0 && <li className="px-4 py-4 text-sm text-muted">No {info.title.toLowerCase()} yet.</li>}
          {items.map((item) => (
            <li key={item._id} className="flex items-center gap-3 border-t border-line-soft px-4 py-3 first:border-t-0">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">
                  {item.featured && <span className="mr-2 text-xs font-bold text-brand uppercase">Featured</span>}
                  {item.title}
                </span>
                <span className="block text-xs text-muted">
                  {[kind === "news" ? item.tag : categoryLabel(item.category), item.tournament?.name, formatDateTime(item.publishedAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <Link href={`/admin/content/${kind}/${item._id}`} className="text-sm font-semibold text-brand">
                Edit →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
