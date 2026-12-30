"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import CareerEditor from "./CareerEditor";
import FormField, { FormError, dangerButton, inputClass, primaryButton, secondaryButton } from "./FormField";
import PlayerFields, { readPlayerFields } from "./PlayerFields";
import RankingQuestions from "./RankingQuestions";
import TypedStatsEditor from "./TypedStatsEditor";
import useGameTeams from "./useGameTeams";

// One player: profile, transfer / release, career stats, team history and Delete.
export default function PlayerEditor() {
  const { id } = useParams();
  const router = useRouter();
  const { token, request } = useAdminApi();
  const [player, setPlayer] = useState(null);
  const [version, setVersion] = useState(0); // bump to reload after a change
  const [moveTo, setMoveTo] = useState("");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const teams = useGameTeams(player?.game.code);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/players/${id}`).then(
      (loaded) => !cancelled && setPlayer(loaded),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, version, token, request]);

  // Runs one admin change, shows the backend's message if a rule blocks it.
  async function run(action, doneMessage) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(doneMessage);
      setVersion((v) => v + 1);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  function onSave(event) {
    event.preventDefault();
    const body = readPlayerFields(new FormData(event.currentTarget));
    run(() => request(`/admin/players/${id}`, { method: "PATCH", body }), "Saved.");
  }

  function onSaveCareer(career) {
    run(() => request(`/admin/players/${id}/career`, { method: "PUT", body: { career } }), "Team history saved.");
  }

  function onSaveTypedStats(body) {
    run(() => request(`/admin/players/${id}/typed-stats`, { method: "PUT", body }), "Career stats saved.");
  }

  function onTransfer() {
    const team = teams?.find((t) => t._id === moveTo);
    if (!team || !confirm(`Move ${player.ign} to ${team.name}?`)) return;
    run(async () => {
      await request(`/admin/players/${id}/transfer`, { method: "POST", body: { teamId: team._id } });
      setMoveTo("");
    }, `${player.ign} moved to ${team.name}.`);
  }

  function onRelease() {
    if (!confirm(`Release ${player.ign}? They become a free agent.`)) return;
    run(
      () => request(`/admin/players/${id}/transfer`, { method: "POST", body: { teamId: null } }),
      `${player.ign} is now a free agent.`,
    );
  }

  async function onDelete() {
    if (!confirm(`Delete ${player.ign}? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/players/${id}`, { method: "DELETE" });
      router.push("/admin/players");
    } catch (deleteError) {
      setError(deleteError.message);
      setBusy(false);
    }
  }

  if (!player) {
    return error ? (
      <p role="alert" className="px-4 py-10 text-center text-live">{error}</p>
    ) : (
      <p className="px-4 py-10 text-center text-muted">Loading…</p>
    );
  }

  const otherTeams = teams?.filter((t) => t._id !== player.team?._id) ?? [];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div>
        <Link href="/admin/players" className="text-sm font-semibold text-brand">← All players</Link>
        <h1 className="mt-1 text-2xl font-bold">
          {player.ign} <span className="text-base font-semibold text-muted">· {player.game.name}</span>
        </h1>
        <p className="text-sm text-muted">
          {player.team ? (
            <>
              Team: <Link href={`/admin/teams/${player.team._id}`} className="font-semibold text-brand">{player.team.name}</Link>
            </>
          ) : (
            "Free agent"
          )}
        </p>
      </div>

      <FormError message={error} />
      {notice && <p role="status" className="text-sm font-medium text-brand">{notice}</p>}

      <RankingQuestions key={player.ign} game={player.game.code} playerIds={[player._id]} />

      {/* key: a reload after a change refills the inputs with the saved values */}
      <form key={version} onSubmit={onSave} className="flex flex-col gap-5">
        <PlayerFields game={player.game?.code} player={player} />
        <div>
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>

      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="mb-3 font-bold">Transfer</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <FormField label="Move to team">
              <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} disabled={!teams} className={inputClass}>
                <option value="">Choose a team</option>
                {otherTeams.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.players.length} players)
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <button type="button" onClick={onTransfer} disabled={busy || !moveTo} className={primaryButton}>
            Transfer
          </button>
          {player.team && (
            <button type="button" onClick={onRelease} disabled={busy} className={secondaryButton}>
              Release
            </button>
          )}
        </div>
      </section>

      <TypedStatsEditor
        key={`stats-${JSON.stringify(player.typedStats)}`}
        saved={player.typedStats}
        busy={busy}
        onSave={onSaveTypedStats}
      />

      {/* key: starts again from the saved list only when that list has changed */}
      <CareerEditor
        key={JSON.stringify(player.careerHistory)}
        player={player}
        teams={teams}
        busy={busy}
        onSave={onSaveCareer}
      />

      <section className="rounded-card border border-live/40 bg-white p-5">
        <h2 className="font-bold">Delete player</h2>
        <p className="mb-3 text-sm text-muted">Only works for a player with no match history. Otherwise use Release.</p>
        <button type="button" onClick={onDelete} disabled={busy} className={dangerButton}>
          Delete player
        </button>
      </section>
    </div>
  );
}
