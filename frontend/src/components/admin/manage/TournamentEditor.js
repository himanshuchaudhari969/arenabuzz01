"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import TournamentDetails from "./TournamentDetails";
import TournamentFinish from "./TournamentFinish";
import TournamentMatches from "./TournamentMatches";
import TournamentTeams from "./TournamentTeams";
import { StatusBadge } from "./tournamentFields";

const SECTIONS = [
  { key: "details", label: "Details", Component: TournamentDetails },
  { key: "teams", label: "Teams", Component: TournamentTeams },
  { key: "matches", label: "Matches", Component: TournamentMatches },
  { key: "finish", label: "Finish", Component: TournamentFinish },
];

// One tournament, in sections. Every section gets the same data and reload().
export default function TournamentEditor() {
  const { id } = useParams();
  const { token, request } = useAdminApi();
  const [data, setData] = useState(null); // what the API sent, plus the version it was loaded for
  const [version, setVersion] = useState(0);
  const [section, setSection] = useState("details");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/tournaments/${id}`).then(
      (loaded) => !cancelled && setData({ ...loaded, version }),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, version, token, request]);

  if (!data) {
    return error ? (
      <p role="alert" className="px-4 py-10 text-center text-live">{error}</p>
    ) : (
      <p className="px-4 py-10 text-center text-muted">Loading…</p>
    );
  }

  const { tournament } = data;
  const { Component } = SECTIONS.find((s) => s.key === section);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6">
      <div>
        <Link href="/admin/tournaments" className="text-sm font-semibold text-brand">← All tournaments</Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold">
          {tournament.name}
          <span className="text-base font-semibold text-muted">· {tournament.game.name}</span>
          <StatusBadge status={tournament.status} />
        </h1>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tournament sections">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={section === s.key}
            onClick={() => setSection(s.key)}
            className={`h-10 rounded-lg border px-4 text-sm font-bold ${
              section === s.key ? "border-ink bg-ink text-white" : "border-line bg-white"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {/* key: a reload refills each form once the saved values have arrived, not before */}
      <Component key={`${section}-${data.version}`} data={data} reload={() => setVersion((v) => v + 1)} />
    </div>
  );
}
