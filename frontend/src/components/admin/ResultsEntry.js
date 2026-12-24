"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { ordinal, stageLabel } from "@/lib/format";

// After the match: type damage and knocks from the game's final results screen.

const toText = (value) => (value === null || value === undefined ? "" : String(value));
const toNumber = (text) => (text.trim() === "" ? null : Number(text));

function valuesFrom(match) {
  const values = {};
  for (const row of match.table) {
    for (const line of row.players) {
      values[line.player._id] = { damage: toText(line.damage), knocks: toText(line.knocks) };
    }
  }
  return values;
}

export default function ResultsEntry() {
  const { id } = useParams();
  const { token, request } = useAdminApi();
  const [match, setMatch] = useState(null);
  const [values, setValues] = useState({}); // playerId → { damage, knocks } as typed
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/matches/${id}`).then(
      (data) => {
        if (cancelled) return;
        setMatch(data.match);
        setValues(valuesFrom(data.match));
      },
      (error) => !cancelled && setNotice({ kind: "error", text: error.message }),
    );
    return () => {
      cancelled = true;
    };
  }, [id, token, request]);

  function setValue(playerId, field, text) {
    setValues((current) => ({ ...current, [playerId]: { ...current[playerId], [field]: text } }));
  }

  async function save(event) {
    event.preventDefault();
    const stats = Object.entries(values).map(([playerId, v]) => ({
      playerId,
      damage: toNumber(v.damage),
      knocks: toNumber(v.knocks),
    }));
    setBusy(true);
    try {
      const data = await request(`/admin/matches/${id}/player-stats`, {
        method: "PUT",
        body: { stats },
      });
      setMatch(data.match);
      setValues(valuesFrom(data.match));
      setNotice({ kind: "info", text: `Saved. MVP: ${data.match.mvp?.player.ign ?? "—"}` });
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  if (!match) {
    return <p className="px-4 py-10 text-center text-muted">{notice?.text ?? "Loading…"}</p>;
  }
  if (match.status !== "finished") {
    return (
      <p className="px-4 py-10 text-center text-muted">
        Damage can be entered after the match is finished.{" "}
        <Link href={`/admin/matches/${id}`} className="font-semibold text-brand underline">
          Back to live control
        </Link>
      </p>
    );
  }

  // Entered from the final points table: there are no players to give damage to.
  if (match.totalPlayers === 0) {
    return (
      <p className="px-4 py-10 text-center text-muted">
        This match only has team results.{" "}
        <Link href={`/admin/matches/${id}/final`} className="font-semibold text-brand underline">
          Edit the final result
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl px-4 py-6">
      <Link href="/admin" className="text-sm font-semibold text-brand">
        ← Matches
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Damage entry</h1>
      <p className="text-muted">
        {match.game.name} · {match.tournament.name} · {stageLabel(match)} · Match {match.number} ·{" "}
        {match.map}. Leave a box empty if you do not know the number.
      </p>

      <div className="mt-4 flex flex-col gap-4">
        {match.table.map((row) => (
          <section key={row.team._id} className="overflow-x-auto rounded-card border border-line bg-white">
            <table className="w-full min-w-[480px] text-sm">
              <caption className="px-4 pt-3 text-left font-bold">
                {ordinal(row.placement)} · {row.team.name} · {row.totalPts} pts
              </caption>
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="px-4 py-2 font-medium">Player</th>
                  <th className="px-2 py-2 text-right font-medium">Kills</th>
                  <th className="px-2 py-2 font-medium">Damage</th>
                  <th className="px-4 py-2 font-medium">Knocks</th>
                </tr>
              </thead>
              <tbody>
                {row.players.map((line) => {
                  const v = values[line.player._id] ?? { damage: "", knocks: "" };
                  return (
                    <tr key={line.player._id} className="border-t border-line">
                      <td className="px-4 py-1.5 font-semibold">{line.player.ign}</td>
                      <td className="px-2 py-1.5 text-right">{line.kills}</td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min="0"
                          max="100000"
                          step="1"
                          inputMode="numeric"
                          aria-label={`${line.player.ign} damage`}
                          value={v.damage}
                          onChange={(e) => setValue(line.player._id, "damage", e.target.value)}
                          className="h-10 w-28 rounded-lg border border-line px-2"
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          inputMode="numeric"
                          aria-label={`${line.player.ign} knocks`}
                          value={v.knocks}
                          onChange={(e) => setValue(line.player._id, "knocks", e.target.value)}
                          className="h-10 w-20 rounded-lg border border-line px-2"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        ))}
      </div>

      <div className="sticky bottom-0 mt-4 flex items-center gap-4 border-t border-line bg-page py-3">
        <button
          type="submit"
          disabled={busy}
          className="h-11 rounded-lg bg-brand px-6 font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save all"}
        </button>
        {notice && (
          <p role="status" className={notice.kind === "error" ? "font-medium text-live" : "font-medium"}>
            {notice.text}
          </p>
        )}
      </div>
    </form>
  );
}
