"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch from "./AdminGameSwitch";
import FormField, { FormError, inputClass, primaryButton, secondaryButton } from "./FormField";
import PlayerFields, { readPlayerFields } from "./PlayerFields";
import useGameTeams from "./useGameTeams";

// New player. ?game= and ?team= pre-fill the game and the team.
export default function PlayerForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { request } = useAdminApi();
  const [game, setGame] = useState(params.get("game") === "FREE_FIRE" ? "FREE_FIRE" : "BGMI");
  const [teamId, setTeamId] = useState(params.get("team") ?? "");
  const teams = useGameTeams(game);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function changeGame(code) {
    setGame(code);
    setTeamId(""); // a team belongs to one game
  }

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const player = await request("/admin/players", {
        method: "POST",
        body: { game, teamId: teamId || null, ...readPlayerFields(new FormData(event.currentTarget)) },
      });
      router.push(`/admin/players/${player._id}`);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">New player</h1>
        <AdminGameSwitch value={game} onChange={changeGame} />
      </div>
      <section className="rounded-card border border-line bg-white p-5">
        <FormField label="Team">
          <select value={teamId} onChange={(e) => setTeamId(e.target.value)} disabled={!teams} className={inputClass}>
            <option value="">No team (free agent)</option>
            {teams?.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.players.length} players)
              </option>
            ))}
          </select>
        </FormField>
      </section>
      <PlayerFields game={game} />
      <FormError message={error} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save player"}
        </button>
        <button type="button" onClick={() => router.push("/admin/players")} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
