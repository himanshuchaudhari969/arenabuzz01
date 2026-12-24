"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { formatDateTime, stageLabel } from "@/lib/format";
import AdminGameSwitch from "./manage/AdminGameSwitch";

const LIST_SIZE = 10;

const matchTitle = (m) => `${m.tournament.name} · ${stageLabel(m)} · Match ${m.number}`;

export default function MatchList() {
  const router = useRouter();
  const { token, request } = useAdminApi();
  const [game, setGame] = useState("BGMI");
  const [lists, setLists] = useState(null); // { game, live, upcoming, finished }
  const [error, setError] = useState(null);
  const [startingId, setStartingId] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const load = (status) =>
      request(`/matches?game=${game}&status=${status}&limit=${LIST_SIZE}`).then((d) => d.matches);
    Promise.all(["live", "upcoming", "finished"].map(load)).then(
      ([live, upcoming, finished]) => {
        if (!cancelled) setLists({ game, live, upcoming, finished });
      },
      (loadError) => {
        if (!cancelled) setError(loadError.message);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  async function startMatch(match) {
    if (!window.confirm(`Start ${matchTitle(match)} now? It will show as LIVE on the site.`)) return;
    setStartingId(match._id);
    try {
      await request(`/admin/matches/${match._id}/start`, { method: "POST" });
      router.push(`/admin/matches/${match._id}`);
    } catch (startError) {
      setError(startError.message);
      setStartingId(null);
    }
  }

  const current = lists?.game === game ? lists : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Matches</h1>
        <div className="ml-auto">
          <AdminGameSwitch value={game} onChange={setGame} />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-live">
          {error}
        </p>
      )}
      {!current && !error && <p className="mt-6 text-muted">Loading…</p>}

      {current && (
        <div className="mt-6 flex flex-col gap-6">
          <Section title="Live" empty="No live match.">
            {current.live.map((m) => (
              <Row key={m._id} title={matchTitle(m)} sub={`${m.map} · ${m.teamsAlive} teams alive`}>
                <Link
                  href={`/admin/matches/${m._id}/final`}
                  className="flex h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold"
                >
                  Final result
                </Link>
                <Link
                  href={`/admin/matches/${m._id}`}
                  className="flex h-11 items-center rounded-lg bg-live px-4 text-sm font-bold text-white"
                >
                  Control →
                </Link>
              </Row>
            ))}
          </Section>

          <Section title="Upcoming" empty="No upcoming matches.">
            {current.upcoming.map((m) => (
              <Row key={m._id} title={matchTitle(m)} sub={`${m.map} · ${formatDateTime(m.startTime)}`}>
                <Link
                  href={`/admin/matches/${m._id}/final`}
                  className="flex h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold"
                >
                  Final result
                </Link>
                <button
                  type="button"
                  onClick={() => startMatch(m)}
                  disabled={startingId !== null}
                  className="h-11 rounded-lg bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  {startingId === m._id ? "Starting…" : "Start match"}
                </button>
              </Row>
            ))}
          </Section>

          <Section title="Finished" empty="No finished matches.">
            {current.finished.map((m) => (
              <Row
                key={m._id}
                title={matchTitle(m)}
                sub={`${m.map} · Winner ${m.winner?.team.name ?? "—"} · MVP ${m.mvp?.ign ?? "—"}`}
              >
                <Link
                  href={`/admin/matches/${m._id}/results`}
                  className="flex h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold"
                >
                  Damage entry →
                </Link>
              </Row>
            ))}
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, empty, children }) {
  const hasRows = Array.isArray(children) && children.length > 0;
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <div className="divide-y divide-line rounded-card border border-line bg-white">
        {hasRows ? children : <p className="px-4 py-3 text-sm text-muted">{empty}</p>}
      </div>
    </section>
  );
}

function Row({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        <div className="text-sm text-muted">{sub}</div>
      </div>
      {children}
    </div>
  );
}
