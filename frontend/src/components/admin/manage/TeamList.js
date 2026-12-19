"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch from "./AdminGameSwitch";
import { inputClass, primaryButton } from "./FormField";

// All teams of one game, with a search box. Archived teams are listed last, in their own box.
export default function TeamList() {
  const { token, request } = useAdminApi();
  const [game, setGame] = useState("BGMI");
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(null); // { game, teams }
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/teams?game=${game}`).then(
      ({ teams }) => !cancelled && setLoaded({ game, teams }),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  const teams = loaded?.game === game ? loaded.teams : null;
  const shown = teams?.filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()));
  const active = shown?.filter((t) => !t.archived);
  const archived = shown?.filter((t) => t.archived);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Teams</h1>
        <AdminGameSwitch value={game} onChange={setGame} />
        <Link href={`/admin/teams/new?game=${game}`} className={`ml-auto flex items-center ${primaryButton}`}>
          + New team
        </Link>
      </div>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search teams"
        aria-label="Search teams"
        className={`mt-4 max-w-sm ${inputClass}`}
      />
      {error && <p role="alert" className="mt-4 text-sm font-medium text-live">{error}</p>}
      {!shown && !error && <p className="mt-6 text-muted">Loading…</p>}
      {shown && <TeamRows teams={active} empty="No teams found." />}
      {archived?.length > 0 && (
        <>
          <h2 className="mt-6 text-sm font-bold text-muted uppercase">Archived ({archived.length})</h2>
          <TeamRows teams={archived} />
        </>
      )}
    </div>
  );
}

function TeamRows({ teams, empty }) {
  return (
    <ul className="mt-4 overflow-hidden rounded-card border border-line bg-white">
      {teams.length === 0 && <li className="px-4 py-4 text-sm text-muted">{empty}</li>}
      {teams.map((team) => (
        <li key={team._id} className="flex items-center gap-3 border-t border-line-soft px-4 py-3 first:border-t-0">
          <span className="flex h-9 w-12 items-center justify-center rounded-lg bg-ink text-xs font-extrabold text-white">
            {team.shortName}
          </span>
          <span className="flex-1">
            <span className="block font-bold">{team.name}</span>
            <span className="block text-xs text-muted">{team.players.length} players</span>
          </span>
          <Link href={`/admin/teams/${team._id}`} className="text-sm font-semibold text-brand">
            Edit →
          </Link>
        </li>
      ))}
    </ul>
  );
}
