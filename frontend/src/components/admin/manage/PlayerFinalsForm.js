"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { finalToText, textToFinal } from "@/lib/playerFinalText";
import FormField, { FormError, inputClass, primaryButton } from "./FormField";

const chip = (on) => `h-10 rounded-lg border px-3 text-sm font-semibold ${on ? "border-brand text-brand" : "border-line bg-white"}`;

// Every player's kills and matches in the grand finals of the majors, one final at a time. They make the player ranking.
export default function PlayerFinalsForm({ list }) {
  const { token, request } = useAdminApi();
  const [finals, setFinals] = useState(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/player-finals?game=${list.game}`).then(
      (loaded) => !cancelled && setFinals(loaded.finals),
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [token, request, list]);

  function open(final) {
    setName(final?.name ?? "");
    setText(final ? finalToText(final.rows) : "");
    setMessage(null);
    setError(null);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setBusy(true);
    try {
      const rows = textToFinal(text);
      const saved = await request("/admin/player-finals", { method: "PUT", body: { game: list.game, name, rows } });
      setFinals(saved.finals);
      setMessage(rows.length > 0 ? `Saved: ${name}, ${rows.length} players.` : `Removed: ${name}.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-4">
      <p className="text-sm text-muted">
        The ranking adds up every player&apos;s kills in the Grand Finals of {list.majors} of one year. A final that was
        run live on ArenaBuzz is added by itself when its tournament is completed; type the others here.
      </p>
      {!finals && !error && <p className="text-muted">Loading…</p>}
      {finals && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Saved finals">
            {finals.map((final) => (
              <button key={final.name} type="button" onClick={() => open(final)} aria-pressed={final.name === name} className={chip(final.name === name)}>
                {final.name}
              </button>
            ))}
            <button type="button" onClick={() => open(null)} className={chip(false)}>
              + New
            </button>
          </div>
          <FormField label="Tournament">
            <input name="final" value={name} onChange={(e) => setName(e.target.value)} placeholder={list.example} required className={`max-w-xs ${inputClass}`} />
          </FormField>
          <FormField label="Name, Kills, Matches, IGN on the site (optional). Empty: the final is removed">
            <textarea
              name="kills"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={20}
              spellCheck={false}
              placeholder="Legit, 38, 18, SOUL.LEGIT"
              className="w-full rounded-lg border border-field-line bg-white p-3 text-sm outline-none focus:border-brand"
            />
          </FormField>
        </>
      )}
      <FormError message={error} />
      {message && (
        <p role="status" className="text-sm font-medium text-brand">
          {message}
        </p>
      )}
      {finals && (
        <button type="submit" disabled={busy} className={`self-start ${primaryButton}`}>
          {busy ? "Saving…" : "Save final"}
        </button>
      )}
    </form>
  );
}
