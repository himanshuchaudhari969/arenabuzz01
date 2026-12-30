"use client";

import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import FormField, { FormError, dateInputValue, inputClass, primaryButton } from "./FormField";
import { GlobalRankingField, StageRows, parsePoints, stageRow, stagesForApi } from "./tournamentFields";

// Details section: name, dates, prize pool, champion photo, points table (locked after a match starts), stages.
export default function TournamentDetails({ data, reload }) {
  const { request } = useAdminApi();
  const { tournament, pointsTableLocked } = data;
  const [stages, setStages] = useState(() => tournament.stages.map(stageRow));
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSave(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      name: form.get("name"),
      startDate: form.get("startDate"),
      endDate: form.get("endDate"),
      prizePool: form.get("prizePool"),
      championPhoto: form.get("championPhoto"),
      championPhotoType: form.get("championPhotoType"),
      globalRanking: form.get("globalRanking") === "on",
      stages: stagesForApi(stages),
    };
    if (!pointsTableLocked) body.pointsTable = parsePoints(form.get("pointsTable"));
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await request(`/admin/tournaments/${tournament._id}`, { method: "PATCH", body });
      setSaved(true);
      reload();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSave} className="flex flex-col gap-5">
      <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
        <FormField label="Name">
          <input name="name" required maxLength={80} defaultValue={tournament.name} className={inputClass} />
        </FormField>
        <FormField label="Prize pool">
          <input name="prizePool" maxLength={40} defaultValue={tournament.prizePool} className={inputClass} />
        </FormField>
        <FormField label="Start date">
          <input name="startDate" type="date" required defaultValue={dateInputValue(tournament.startDate)} className={inputClass} />
        </FormField>
        <FormField label="End date">
          <input name="endDate" type="date" required defaultValue={dateInputValue(tournament.endDate)} className={inputClass} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="Champion photo"
            hint="Optional. https://… or /images/…. A photo of the winning team, shown on the home page and the tournament's card once it is completed."
          >
            <input name="championPhoto" defaultValue={tournament.championPhoto ?? ""} className={inputClass} />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField label="Champion photo type">
            <select name="championPhotoType" defaultValue={tournament.championPhotoType ?? "wide"} className={inputClass}>
              <option value="wide">Wide photo (about 1200 × 525): melts into the card</option>
              <option value="poster">Poster: fills the card up to its corners</option>
            </select>
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField
            label="Position points"
            hint={
              pointsTableLocked
                ? "Locked because a match has started. Points already given used this table."
                : "Points for 1st, 2nd, 3rd … place, separated by commas."
            }
          >
            <input
              name="pointsTable"
              defaultValue={tournament.pointsTable.join(", ")}
              readOnly={pointsTableLocked}
              required
              className={`${inputClass} ${pointsTableLocked ? "bg-page text-muted" : ""}`}
            />
          </FormField>
        </div>
        {tournament.game.code === "BGMI" && <GlobalRankingField defaultChecked={tournament.globalRanking ?? false} />}
      </section>
      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="font-bold">Stages</h2>
        <p className="mb-3 text-xs text-muted">A stage played over many days? Add Day 1, Day 2… inside it: their points add up in one overall table. A stage or day
          that has matches cannot be removed.</p>
        <StageRows rows={stages} onChange={setStages} />
      </section>
      <FormError message={error} />
      {saved && <p role="status" className="text-sm font-medium text-brand">Saved.</p>}
      <div>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}
