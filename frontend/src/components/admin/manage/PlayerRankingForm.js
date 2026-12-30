"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { rowsToText, textToRows } from "@/lib/playerRankingText";
import RankingQuestions from "./RankingQuestions";
import FormField, { FormError, primaryButton } from "./FormField";

// Starting numbers of one player ranking, typed as text: 50 players are quicker to paste than to fill in.
export default function PlayerRankingForm({ list }) {
  const { token, request } = useAdminApi();
  const [text, setText] = useState(null);
  const [startsAt, setStartsAt] = useState(null);
  const [loads, setLoads] = useState(0);
  const [saves, setSaves] = useState(0);
  const [restart, setRestart] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/player-ranking-base?game=${list.game}&list=${list.key}`).then(
      (base) => {
        if (cancelled) return;
        setText(rowsToText(base.rows));
        setStartsAt(base.startsAt);
      },
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [token, request, list, loads]);

  async function onSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setBusy(true);
    try {
      const body = { game: list.game, list: list.key, rows: textToRows(text), restart };
      const saved = await request("/admin/player-ranking-base", { method: "PUT", body });
      setText(rowsToText(saved.rows));
      setStartsAt(saved.startsAt);
      setRestart(false);
      setSaves((n) => n + 1);
      setMessage(`Saved: ${saved.rows.length} players.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-4">
      {/* key: asks again after a save. An answer changes the list, so the text below is loaded again. */}
      <RankingQuestions key={saves} game={list.game} list={list.key} onAnswer={() => setLoads((n) => n + 1)} />
      <p className="text-sm text-muted">
        One player per line, best first. Matches run live on ArenaBuzz are added by themselves
        {startsAt ? ` since ${new Date(startsAt).toLocaleString("en-IN")}` : " after the first save"}. A player with
        an IGN at the end of their line keeps these numbers; other players join as new after 10 matches.
      </p>
      {text === null && !error && <p className="text-muted">Loading…</p>}
      {text !== null && (
        <FormField label="Name, Matches, Finishes, K/D, MVP, Score, IGN on the site (optional)">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={20}
            spellCheck={false}
            placeholder="Shubh, 38, 56, 1.60, 0, 0.12, 8BIT.Shubh"
            className="w-full rounded-lg border border-field-line bg-white p-3 text-sm outline-none focus:border-brand"
          />
        </FormField>
      )}
      {startsAt && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={restart} onChange={(e) => setRestart(e.target.checked)} className="mt-0.5 h-4 w-4" />
          These numbers already include all matches so far: count ArenaBuzz matches only from now on
        </label>
      )}
      <FormError message={error} />
      {message && <p className="text-sm font-medium text-brand">{message}</p>}
      {text !== null && (
        <button type="submit" disabled={busy} className={`self-start ${primaryButton}`}>
          {busy ? "Saving…" : "Save rankings"}
        </button>
      )}
    </form>
  );
}
