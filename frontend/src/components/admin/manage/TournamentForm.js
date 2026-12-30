"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch from "./AdminGameSwitch";
import FormField, { FormError, inputClass, primaryButton, secondaryButton } from "./FormField";
import { DEFAULT_POINTS, DEFAULT_STAGES, GlobalRankingField, StageRows, parsePoints, stageRow, stagesForApi } from "./tournamentFields";

// New tournament (series): details, points table and stages. Teams and matches come next.
export default function TournamentForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { request } = useAdminApi();
  const [game, setGame] = useState(params.get("game") === "FREE_FIRE" ? "FREE_FIRE" : "BGMI");
  const [stages, setStages] = useState(() => DEFAULT_STAGES.map((name) => stageRow({ name })));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const tournament = await request("/admin/tournaments", {
        method: "POST",
        body: {
          game,
          name: form.get("name"),
          startDate: form.get("startDate"),
          endDate: form.get("endDate"),
          prizePool: form.get("prizePool"),
          globalRanking: form.get("globalRanking") === "on",
          pointsTable: parsePoints(form.get("pointsTable")),
          stages: stagesForApi(stages),
        },
      });
      router.push(`/admin/tournaments/${tournament._id}`);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">New tournament</h1>
        <AdminGameSwitch value={game} onChange={setGame} />
      </div>
      <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
        <FormField label="Name">
          <input name="name" required maxLength={80} className={inputClass} />
        </FormField>
        <FormField label="Prize pool" hint="Optional, e.g. ₹5,00,000">
          <input name="prizePool" maxLength={40} className={inputClass} />
        </FormField>
        <FormField label="Start date">
          <input name="startDate" type="date" required className={inputClass} />
        </FormField>
        <FormField label="End date">
          <input name="endDate" type="date" required className={inputClass} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Position points" hint="Points for 1st, 2nd, 3rd … place, separated by commas. Places not listed get 0.">
            <input key={game} name="pointsTable" defaultValue={DEFAULT_POINTS[game]} required className={inputClass} />
          </FormField>
        </div>
        {game === "BGMI" && <GlobalRankingField />}
      </section>
      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="font-bold">Stages</h2>
        <p className="mb-3 text-xs text-muted">In the order they are played. Each stage gets its own points table. Split a long stage
          into days (Day 1, Day 2…) inside it: the days add up in one table.</p>
        <StageRows rows={stages} onChange={setStages} />
      </section>
      <FormError message={error} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Create tournament"}
        </button>
        <button type="button" onClick={() => router.push("/admin/tournaments")} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
