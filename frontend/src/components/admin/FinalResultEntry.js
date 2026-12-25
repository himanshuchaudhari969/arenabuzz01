"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { localDateTimeInput, stageLabel } from "@/lib/format";
import FormField, { FormError, inputClass, primaryButton } from "./manage/FormField";

// For a match that was not run live: type every team's placement and kills, and it is finished.

const numberClass = "h-10 w-20 rounded-lg border border-line px-2";
const byName = (a, b) => a.name.localeCompare(b.name);
const hasItems = (list) => Array.isArray(list) && list.length > 0;

// A started match has its own team rows. An upcoming one uses the match, stage or series list.
async function loadTeams(match, request) {
  if (match.table.length > 0) return match.table.map((row) => row.team).sort(byName);
  const { tournament, teams, matches } = await request(`/admin/tournaments/${match.tournament._id}`);
  const own = matches.find((m) => m._id === match._id)?.teamIds;
  const stage = tournament.stages.find((s) => s._id === match.stage?._id)?.teamIds;
  const ids = hasItems(own) ? own : hasItems(stage) ? stage : tournament.teamIds;
  return teams.filter((team) => ids.includes(team._id)).sort(byName);
}

export default function FinalResultEntry() {
  const { id } = useParams();
  const { token, request } = useAdminApi();
  const [data, setData] = useState(null); // { match, teams }
  const [noResult, setNoResult] = useState(new Set()); // ids of teams that did not play this match
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/matches/${id}`)
      .then(async ({ match }) => ({ match, teams: await loadTeams(match, request) }))
      .then(
        (loaded) => {
          if (cancelled) return;
          setData(loaded);
          if (loaded.match.status !== "finished") return;
          setNoResult(new Set(loaded.match.table.filter((row) => row.placement === null).map((row) => row.team._id)));
        },
        (loadError) => !cancelled && setError(loadError.message),
      );
    return () => {
      cancelled = true;
    };
  }, [id, token, request]);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const { match } = await request(`/admin/matches/${id}/final-result`, {
        method: "PUT",
        body: {
          startTime: new Date(form.get("startTime")).toISOString(),
          map: form.get("map"),
          teams: data.teams.map((team) => ({
            teamId: team._id,
            placement: noResult.has(team._id) ? null : Number(form.get(`placement-${team._id}`)),
            finishPts: noResult.has(team._id) ? 0 : Number(form.get(`kills-${team._id}`)),
            penaltyPts: Number(form.get(`penalty-${team._id}`)),
          })),
        },
      });
      setData((current) => ({ ...current, match }));
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <p className="px-4 py-10 text-center text-muted">{error ?? "Loading…"}</p>;

  function toggleNoResult(teamId) {
    setNoResult((current) => {
      const next = new Set(current);
      if (!next.delete(teamId)) next.add(teamId);
      return next;
    });
  }

  const { match, teams } = data;
  const isFinished = match.status === "finished";
  const rowOf = (team) => (isFinished ? match.table.find((row) => row.team._id === team._id) : null);

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl px-4 py-6">
      <Link href="/admin" className="text-sm font-semibold text-brand">
        ← Matches
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Final result</h1>
      <p className="text-muted">
        {match.game.name} · {match.tournament.name} · {stageLabel(match)} · Match {match.number} · {match.map}. Type each
        team&apos;s placement and kills. Points are worked out for you. The match has no kill feed or MVP.
        Penalty = points the organizer took away. No result = the team did not play this match.
      </p>

      <div className="mt-4 grid max-w-xl gap-4 sm:grid-cols-2">
        <FormField label="Match started">
          <input
            name="startTime"
            type="datetime-local"
            defaultValue={localDateTimeInput(match.startTime)}
            required
            className={inputClass}
          />
        </FormField>
        <FormField label="Map">
          <input name="map" defaultValue={match.map} required maxLength={30} className={inputClass} />
        </FormField>
      </div>

      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="px-4 py-2 font-medium">Team</th>
              <th className="px-2 py-2 font-medium">Placement</th>
              <th className="px-2 py-2 font-medium">Kills</th>
              <th className="px-2 py-2 font-medium">Penalty</th>
              <th className="px-2 py-2 font-medium">No result</th>
              <th className="px-4 py-2 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => {
              const row = rowOf(team);
              return (
                <tr key={team._id} className="border-t border-line">
                  <td className="px-4 py-1.5 font-semibold">{team.name}</td>
                  <td className="px-2 py-1.5">
                    <input
                      name={`placement-${team._id}`}
                      type="number"
                      min="1"
                      max={teams.length}
                      required
                      disabled={noResult.has(team._id)}
                      aria-label={`${team.name} placement`}
                      defaultValue={row?.placement ?? ""}
                      className={numberClass}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      name={`kills-${team._id}`}
                      type="number"
                      min="0"
                      max="200"
                      required
                      disabled={noResult.has(team._id)}
                      aria-label={`${team.name} kills`}
                      defaultValue={row?.finishPts ?? ""}
                      className={numberClass}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      name={`penalty-${team._id}`}
                      type="number"
                      min="0"
                      max="200"
                      required
                      aria-label={`${team.name} penalty points`}
                      defaultValue={row?.penaltyPts ?? 0}
                      className={numberClass}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="checkbox"
                      checked={noResult.has(team._id)}
                      onChange={() => toggleNoResult(team._id)}
                      aria-label={`${team.name} has no result`}
                      className="h-5 w-5"
                    />
                  </td>
                  <td className="px-4 py-1.5 text-right font-bold">{row?.totalPts ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-4 border-t border-line bg-page py-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : isFinished ? "Save result" : "Save and finish match"}
        </button>
        <FormError message={error} />
        {saved && (
          <p role="status" className="text-sm font-medium">
            Saved. The match is finished.
          </p>
        )}
      </div>
    </form>
  );
}
