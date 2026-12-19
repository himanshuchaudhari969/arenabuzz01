"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { formatDateRange } from "@/lib/format";
import AdminGameSwitch from "./AdminGameSwitch";
import { primaryButton } from "./FormField";
import { StatusBadge } from "./tournamentFields";

// All tournaments (series) of one game, newest first.
export default function TournamentList() {
  const { token, request } = useAdminApi();
  const [game, setGame] = useState("BGMI");
  const [loaded, setLoaded] = useState(null); // { game, tournaments }
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/tournaments?game=${game}`).then(
      ({ tournaments }) => !cancelled && setLoaded({ game, tournaments }),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  const tournaments = loaded?.game === game ? loaded.tournaments : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Tournaments</h1>
        <AdminGameSwitch value={game} onChange={setGame} />
        <Link href={`/admin/tournaments/new?game=${game}`} className={`ml-auto flex items-center ${primaryButton}`}>
          + New tournament
        </Link>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-live">{error}</p>}
      {!tournaments && !error && <p className="mt-6 text-muted">Loading…</p>}
      {tournaments && (
        <ul className="mt-4 overflow-hidden rounded-card border border-line bg-white">
          {tournaments.length === 0 && <li className="px-4 py-4 text-sm text-muted">No tournaments yet.</li>}
          {tournaments.map((t) => (
            <li key={t._id} className="flex flex-wrap items-center gap-3 border-t border-[#EEF1EF] px-4 py-3 first:border-t-0">
              <span className="flex-1">
                <span className="flex items-center gap-2 font-bold">
                  {t.name} <StatusBadge status={t.status} />
                </span>
                <span className="block text-xs text-muted">
                  {formatDateRange(t.startDate, t.endDate)} · {t.teamCount} teams · {t.stages.length}{" "}
                  {t.stages.length === 1 ? "stage" : "stages"}
                </span>
              </span>
              <Link href={`/admin/tournaments/${t._id}`} className="text-sm font-semibold text-brand">
                Edit →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
