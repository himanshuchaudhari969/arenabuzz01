"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import FormField, { FormError, dangerButton, inputClass, primaryButton } from "./FormField";

// Finish section: complete the series with a champion, or delete the series.
// Deleting a series that was played needs its name typed first, because its results go too.
export default function TournamentFinish({ data, reload }) {
  const router = useRouter();
  const { request } = useAdminApi();
  const { tournament, teams, matches, suggestedChampionId } = data;
  const seriesTeams = teams.filter((t) => tournament.teamIds.map(String).includes(t._id));
  const [championId, setChampionId] = useState(suggestedChampionId ?? "");
  const [typedName, setTypedName] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const champion = teams.find((t) => t._id === String(tournament.championTeamId));

  const playedCount = matches.filter((m) => m.status !== "upcoming").length;
  const canDelete = playedCount === 0 || typedName.trim() === tournament.name;

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(actionError.message);
      setBusy(false);
    }
  }

  function onComplete() {
    const team = seriesTeams.find((t) => t._id === championId);
    if (!team || !confirm(`Complete ${tournament.name} with ${team.name} as champion?`)) return;
    run(async () => {
      await request(`/admin/tournaments/${tournament._id}/complete`, { method: "POST", body: { championTeamId: championId } });
      reload();
    });
  }

  function onDelete() {
    const what = playedCount > 0 ? "all its matches and results" : "its upcoming matches";
    if (!confirm(`Delete ${tournament.name} and ${what}? This cannot be undone.`)) return;
    run(async () => {
      await request(`/admin/tournaments/${tournament._id}`, {
        method: "DELETE",
        body: playedCount > 0 ? { confirmName: typedName } : undefined,
      });
      router.push("/admin/tournaments");
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="mb-3 font-bold">Complete tournament</h2>
        {tournament.status === "completed" ? (
          <p className="text-sm">
            Completed. Champion: <span className="font-bold">{champion?.name ?? "—"}</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <FormField label="Champion" hint={suggestedChampionId ? "Suggested: #1 of the latest stage's table." : undefined}>
                <select value={championId} onChange={(e) => setChampionId(e.target.value)} className={inputClass}>
                  <option value="">Choose the champion</option>
                  {seriesTeams.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <button type="button" onClick={onComplete} disabled={busy || !championId} className={primaryButton}>
              Complete tournament
            </button>
          </div>
        )}
      </section>
      <section className="rounded-card border border-live/40 bg-white p-5">
        <h2 className="font-bold">Delete tournament</h2>
        <p className="mb-3 text-sm text-muted">
          {playedCount > 0
            ? `Deletes all ${matches.length} matches with their points tables, player kills and kill feeds. Teams and players stay. This cannot be undone.`
            : "Its upcoming matches are deleted too. Teams and players stay."}
        </p>
        {playedCount > 0 && (
          <div className="mb-3 max-w-sm">
            <FormField label={`Type "${tournament.name}" to delete it`}>
              <input value={typedName} onChange={(e) => setTypedName(e.target.value)} autoComplete="off" className={inputClass} />
            </FormField>
          </div>
        )}
        <button type="button" onClick={onDelete} disabled={busy || !canDelete} className={dangerButton}>
          Delete tournament
        </button>
      </section>
      <FormError message={error} />
    </div>
  );
}
