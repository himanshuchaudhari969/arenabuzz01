"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch from "./AdminGameSwitch";
import { inputClass, primaryButton } from "./FormField";

const LIST_SIZE = 100; // the most the API sends; search narrows it down

// Players of one game, with search and a "free agents only" filter.
export default function PlayerList() {
  const { token, request } = useAdminApi();
  const [game, setGame] = useState("BGMI");
  const [search, setSearch] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [loaded, setLoaded] = useState(null); // { key, players }
  const [error, setError] = useState(null);

  const query = search.trim();
  const key = `${game}|${query}`;

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    // Wait a moment after typing before asking the server.
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ game, limit: String(LIST_SIZE) });
      if (query) params.set("search", query);
      request(`/players?${params}`).then(
        ({ players }) => !cancelled && setLoaded({ key, players }),
        (loadError) => !cancelled && setError(loadError.message),
      );
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [game, query, key, token, request]);

  const players = loaded?.key === key ? loaded.players : null;
  const shown = players?.filter((p) => !freeOnly || !p.team);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Players</h1>
        <AdminGameSwitch value={game} onChange={setGame} />
        <Link href={`/admin/players/new?game=${game}`} className={`ml-auto flex items-center ${primaryButton}`}>
          + New player
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by IGN"
          aria-label="Search players"
          className={`max-w-sm ${inputClass}`}
        />
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="h-4 w-4" />
          Free agents only
        </label>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-live">{error}</p>}
      {!shown && !error && <p className="mt-6 text-muted">Loading…</p>}
      {shown && (
        <ul className="mt-4 overflow-hidden rounded-card border border-line bg-white">
          {shown.length === 0 && <li className="px-4 py-4 text-sm text-muted">No players found.</li>}
          {shown.map((p) => (
            <li key={p._id} className="flex items-center gap-3 border-t border-line-soft px-4 py-3 first:border-t-0">
              <span className="flex-1">
                <span className="block font-bold">{p.ign}</span>
                <span className="block text-xs text-muted">
                  {p.team ? p.team.name : "Free agent"} · {p.role}
                </span>
              </span>
              <Link href={`/admin/players/${p._id}`} className="text-sm font-semibold text-brand">
                Edit →
              </Link>
            </li>
          ))}
        </ul>
      )}
      {players?.length === LIST_SIZE && (
        <p className="mt-3 text-xs text-muted">Showing the first {LIST_SIZE}. Search to find others.</p>
      )}
    </div>
  );
}
