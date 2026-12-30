"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch from "./AdminGameSwitch";
import FormField, { FormError, inputClass, primaryButton, secondaryButton } from "./FormField";
import PlayerFields, { readPlayerFields } from "./PlayerFields";
import SimilarPlayers, { findSimilar } from "./SimilarPlayers";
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
  const [similar, setSimilar] = useState(null); // { ign, players }: asked about before saving

  function changeGame(code) {
    setGame(code);
    setTeamId(""); // a team belongs to one game
  }

  async function onSubmit(event) {
    event.preventDefault();
    const fields = readPlayerFields(new FormData(event.currentTarget));
    const isAnswered = similar?.ign === fields.ign; // "Save player" again = a new player
    setBusy(true);
    setError(null);
    try {
      const players = isAnswered ? [] : await findSimilar(request, game, [fields.ign]);
      if (players.length > 0) {
        setSimilar({ ign: fields.ign, players });
        setBusy(false);
        return;
      }
      const player = await request("/admin/players", {
        method: "POST",
        body: { game, teamId: teamId || null, ...fields },
      });
      router.push(`/admin/players/${player._id}`);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  // The player is already on the site: move that profile, so all matches stay in one place.
  async function onMove(player) {
    setBusy(true);
    setError(null);
    try {
      if (teamId) await request(`/admin/players/${player._id}/transfer`, { method: "POST", body: { teamId } });
      router.push(`/admin/players/${player._id}`);
    } catch (moveError) {
      setError(moveError.message);
      setBusy(false);
    }
  }

  const teamName = teams?.find((t) => t._id === teamId)?.name;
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
      {similar && (
        <SimilarPlayers
          players={similar.players}
          busy={busy}
          actionLabel={teamName ? `Move to ${teamName}` : "Open profile"}
          onAction={onMove}
          note={`Is ${similar.ign} one of them? Then use that profile, so all matches stay in one place. If not, press the save button again.`}
        />
      )}
      <FormError message={error} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : similar ? "New player: save" : "Save player"}
        </button>
        <button type="button" onClick={() => router.push("/admin/players")} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
