"use client";

import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { FormError, inputClass, primaryButton } from "./FormField";

// Teams section: the series list, and per stage either "all series teams" or a chosen list.
// A team that already played in a stage stays ticked there (and in the series).
export default function TournamentTeams({ data, reload }) {
  const { request } = useAdminApi();
  const { tournament, teams, playedTeamIdsByStage } = data;
  const [series, setSeries] = useState(() => tournament.teamIds.map(String));
  const [lists, setLists] = useState(() =>
    Object.fromEntries(tournament.stages.map((s) => [s._id, (s.teamIds ?? []).map(String)])),
  );
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const teamById = new Map(teams.map((t) => [t._id, t]));
  const playedAnywhere = new Set(Object.values(playedTeamIdsByStage).flat());
  const resolved = (stageId) => (lists[stageId].length > 0 ? lists[stageId] : series);

  function toggleSeries(teamId) {
    if (series.includes(teamId)) {
      setSeries(series.filter((id) => id !== teamId));
      setLists(Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.filter((id) => id !== teamId)])));
    } else {
      setSeries([...series, teamId]);
    }
  }

  function toggleStage(stageId, teamId) {
    const list = lists[stageId];
    setLists({ ...lists, [stageId]: list.includes(teamId) ? list.filter((id) => id !== teamId) : [...list, teamId] });
  }

  function setAll(stageId, all) {
    setLists({ ...lists, [stageId]: all ? [] : [...series] });
  }

  async function onSave() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await request(`/admin/tournaments/${tournament._id}/teams`, {
        method: "PUT",
        body: { teamIds: series, stages: tournament.stages.map((s) => ({ stageId: s._id, teamIds: lists[s._id] })) },
      });
      setSaved(true);
      reload();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="font-bold">Series teams ({series.length})</h2>
        <p className="mb-3 text-xs text-muted">Every team that plays any stage of {tournament.name}.</p>
        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <label key={team._id} className="flex min-h-9 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={series.includes(team._id)}
                disabled={playedAnywhere.has(team._id)}
                onChange={() => toggleSeries(team._id)}
                className="h-4 w-4"
              />
              <span className="font-semibold">{team.name}</span>
              {team.starterCount === 0 && (
                <span className="rounded bg-[#FDECEA] px-1.5 text-xs font-semibold text-live">0 starters</span>
              )}
            </label>
          ))}
        </div>
      </section>

      {tournament.stages.map((stage) => {
        const played = new Set(playedTeamIdsByStage[stage._id] ?? []);
        const all = lists[stage._id].length === 0;
        const others = tournament.stages.filter((s) => s._id !== stage._id);
        return (
          <section key={stage._id} className="rounded-card border border-line bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <h2 className="font-bold">
                {stage.name} ({resolved(stage._id).length})
              </h2>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={all} onChange={(e) => setAll(stage._id, e.target.checked)} className="h-4 w-4" />
                All series teams
              </label>
              {others.length > 0 && (
                <select
                  value=""
                  onChange={(e) => e.target.value && setLists({ ...lists, [stage._id]: [...resolved(e.target.value)] })}
                  aria-label={`Copy teams into ${stage.name}`}
                  className={`ml-auto max-w-56 ${inputClass}`}
                >
                  <option value="">Copy from…</option>
                  {others.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {!all && (
              <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {series.map((teamId) => (
                  <label key={teamId} className="flex min-h-9 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={lists[stage._id].includes(teamId)}
                      disabled={played.has(teamId)}
                      onChange={() => toggleStage(stage._id, teamId)}
                      className="h-4 w-4"
                    />
                    <span className="font-semibold">{teamById.get(teamId)?.name ?? "Unknown team"}</span>
                  </label>
                ))}
              </div>
            )}
          </section>
        );
      })}

      <FormError message={error} />
      {saved && <p role="status" className="text-sm font-medium text-brand">Teams saved.</p>}
      <div>
        <button type="button" onClick={onSave} disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save teams"}
        </button>
      </div>
    </div>
  );
}
