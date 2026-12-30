"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { DEFAULT_ROLES, PLAYER_ROLES } from "./roles";
import AdminGameSwitch from "./AdminGameSwitch";
import SimilarPlayers, { findSimilar } from "./SimilarPlayers";
import FormField, { FormError, inputClass, primaryButton, secondaryButton } from "./FormField";

const SQUAD_ROWS = 5;

// New team, with up to 5 players typed in the same form. Empty player rows are skipped.
export default function TeamForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { request } = useAdminApi();
  const [game, setGame] = useState(params.get("game") === "FREE_FIRE" ? "FREE_FIRE" : "BGMI");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [similar, setSimilar] = useState(null); // { igns, players }: asked about before saving

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const players = DEFAULT_ROLES[game].map((_, i) => ({ ign: form.get(`ign${i}`).trim(), role: form.get(`role${i}`) })).filter(
      (p) => p.ign,
    );
    const year = form.get("foundedYear");
    setBusy(true);
    setError(null);
    try {
      const igns = players.map((p) => p.ign).join(",");
      const known = igns && similar?.igns !== igns ? await findSimilar(request, game, [igns]) : [];
      if (known.length > 0) {
        setSimilar({ igns, players: known });
        setBusy(false);
        return;
      }
      const team = await request("/admin/teams", {
        method: "POST",
        body: {
          game,
          name: form.get("name"),
          shortName: form.get("shortName"),
          logo: form.get("logo"),
          country: form.get("country"),
          foundedYear: year ? Number(year) : null,
          players,
        },
      });
      router.push(`/admin/teams/${team._id}`);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">New team</h1>
        <AdminGameSwitch value={game} onChange={setGame} />
      </div>
      <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
        <FormField label="Team name">
          <input name="name" required maxLength={60} className={inputClass} />
        </FormField>
        <FormField label="Short name" hint="2 to 4 letters, e.g. TP">
          <input name="shortName" required minLength={2} maxLength={4} className={`${inputClass} uppercase`} />
        </FormField>
        <FormField label="Logo link" hint="Optional. https://… or /images/…">
          <input name="logo" className={inputClass} />
        </FormField>
        <FormField label="Country">
          <input name="country" defaultValue="India" className={inputClass} />
        </FormField>
        <FormField label="Founded year">
          <input name="foundedYear" type="number" min={1990} max={2100} className={inputClass} />
        </FormField>
      </section>

      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="font-bold">Squad (optional)</h2>
        <p className="mb-3 text-xs text-muted">At most 4 starters. Leave a row empty to skip it.</p>
        <div className="flex flex-col gap-2">
          {Array.from({ length: SQUAD_ROWS }, (_, i) => (
            <div key={i} className="grid grid-cols-[1fr_10rem] gap-2">
              <input name={`ign${i}`} placeholder={`Player ${i + 1} IGN`} aria-label={`Player ${i + 1} IGN`} maxLength={30} className={inputClass} />
              <select name={`role${i}`} key={game} defaultValue={DEFAULT_ROLES[game][i]} aria-label={`Player ${i + 1} role`} className={inputClass}>
                {PLAYER_ROLES[game].map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {similar && (
        <SimilarPlayers
          players={similar.players}
          note="If one of them is in this squad, leave that row empty, save the team, then move the player with Transfer on their page. If they are other players, press the save button again."
        />
      )}
      <FormError message={error} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : similar ? "New players: save" : "Save team"}
        </button>
        <button type="button" onClick={() => router.push("/admin/teams")} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
