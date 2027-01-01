"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import PlayerFinalsForm from "./PlayerFinalsForm";
import PlayerRankingForm from "./PlayerRankingForm";
import { FormError, inputClass, primaryButton } from "./FormField";

const COLUMNS = [
  { field: "matches", label: "Matches", min: 1, step: 1 },
  { field: "points", label: "Points", min: 0, step: 1 },
  { field: "wins", label: "Wins", min: 0, step: 1 },
  { field: "score", label: "Score", min: 0, step: 0.01 },
];

const isFilled = (row) => COLUMNS.some(({ field }) => (row?.[field] ?? "") !== "");

const LISTS = [
  { game: "BGMI", key: "india", label: "BGMI ranking", majors: "BGIS, BMPS and BMSD", example: "BGIS 2027", playersByKills: true },
  { game: "BGMI", key: "global", label: "PUBG Global ranking", majors: "PMGO (both seasons), PMWC and PMGC", example: 'PMGC 2027" or "PMGO 2027 Season 1', playersByKills: true },
  { game: "FREE_FIRE", key: "india", label: "Free Fire ranking", note: "Indian teams only." },
];

const KINDS = ["Teams", "Players"];
const choice = (on) => `h-11 rounded-lg border px-4 text-sm font-bold ${on ? "border-ink bg-ink text-white" : "border-line bg-white"}`;

// The rankings, one form each, for teams and for players. A new key loads the other list's numbers.
export default function RankingEditor() {
  const [list, setList] = useState(LISTS[0]);
  const [kind, setKind] = useState(KINDS[0]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="text-2xl font-bold">Rankings</h1>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ranking">
        {LISTS.map((l) => (
          <button
            key={l.label}
            type="button"
            onClick={() => setList(l)}
            aria-pressed={l === list}
            className={choice(l === list)}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2" role="group" aria-label="Teams or players">
        {KINDS.map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={k === kind} className={choice(k === kind)}>
            {k}
          </button>
        ))}
      </div>
      {kind === "Players" &&
        (list.playersByKills ? <PlayerFinalsForm list={list} /> : <PlayerRankingForm key={list.label} list={list} />)}
      {kind === "Teams" && (list.majors ? <MajorsNote list={list} /> : <RankingForm key={list.label} list={list} />)}
    </div>
  );
}

// The BGMI team rankings make themselves, so there is nothing to type here.
function MajorsNote({ list }) {
  return (
    <p className="mt-4 rounded-card border border-line bg-white p-5 text-sm">
      This ranking is made by itself from the Grand Finals places in {list.majors} of each year. A tournament on
      ArenaBuzz counts when it is completed; its name must be like &quot;{list.example}&quot;. For one that is not on the
      site, type each team&apos;s place on the team&apos;s page, under &quot;Tournaments → Results&quot;.
    </p>
  );
}

// Starting numbers of one ranking. The site adds every match finished on it after the first save.
function RankingForm({ list }) {
  const { token, request } = useAdminApi();
  const [teams, setTeams] = useState(null);
  const [startsAt, setStartsAt] = useState(null);
  const [values, setValues] = useState({}); // team id -> { matches, points, wins, score } as text
  const [search, setSearch] = useState("");
  const [restart, setRestart] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([request(`/teams?game=${list.game}`), request(`/admin/ranking-base?game=${list.game}&list=${list.key}`)]).then(
      ([{ teams: allTeams }, base]) => {
        if (cancelled) return;
        setTeams(allTeams);
        setStartsAt(base.startsAt);
        setValues(
          Object.fromEntries(
            base.rows.map((row) => [
              row.teamId,
              Object.fromEntries(COLUMNS.map(({ field }) => [field, String(row[field])])),
            ]),
          ),
        );
      },
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [token, request, list]);

  const change = (teamId, field, value) =>
    setValues((all) => ({ ...all, [teamId]: { ...all[teamId], [field]: value } }));

  async function onSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    const filled = teams.filter((team) => isFilled(values[team._id]));
    const incomplete = filled.find((team) => COLUMNS.some(({ field }) => (values[team._id][field] ?? "") === ""));
    if (incomplete) return setError(`${incomplete.name}: fill in all four numbers, or none`);

    setBusy(true);
    try {
      const rows = filled.map((team) => ({
        teamId: team._id,
        ...Object.fromEntries(COLUMNS.map(({ field }) => [field, Number(values[team._id][field])])),
      }));
      const saved = await request("/admin/ranking-base", { method: "PUT", body: { game: list.game, list: list.key, rows, restart } });
      setStartsAt(saved.startsAt);
      setRestart(false);
      setMessage(`Saved: ${saved.rows.length} teams.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  const query = search.trim().toLowerCase();
  return (
    <form onSubmit={onSubmit}>
      <p className="mt-3 text-sm text-muted">
        {list.note} Starting numbers of each team. Matches finished on ArenaBuzz are added by themselves
        {startsAt ? ` since ${new Date(startsAt).toLocaleString("en-IN")}` : " after the first save"}. Leave a team empty
        to keep it out.
      </p>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search teams"
        aria-label="Search teams"
        className={`mt-4 max-w-sm ${inputClass}`}
      />
      {!teams && !error && <p className="mt-6 text-muted">Loading…</p>}
      {teams && (
        <>
          <ul className="mt-4 rounded-card border border-line bg-white">
            {/* Filtered teams are only hidden, so the browser still checks their numbers. */}
            {teams.map((team) => (
              <li
                key={team._id}
                hidden={!team.name.toLowerCase().includes(query)}
                className="border-t border-line-soft px-4 py-3 first:border-t-0"
              >
                <p className="mb-2 text-sm font-bold">
                  {team.name}
                  {team.archived && <span className="font-normal text-muted"> · Archived</span>}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {COLUMNS.map(({ field, label, min, step }) => (
                    <label key={field} className="text-xs text-muted">
                      {label}
                      <input
                        type="number"
                        min={min}
                        step={step}
                        value={values[team._id]?.[field] ?? ""}
                        onChange={(e) => change(team._id, field, e.target.value)}
                        aria-label={`${team.name}: ${label}`}
                        className={`${inputClass} text-ink`}
                      />
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="sticky bottom-0 mt-4 flex flex-col gap-3 border-t border-line bg-page py-4">
            {startsAt && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={restart}
                  onChange={(e) => setRestart(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                These numbers already include all matches so far: count ArenaBuzz matches only from now on
              </label>
            )}
            <FormError message={error} />
            {message && <p className="text-sm font-medium text-brand">{message}</p>}
            <button type="submit" disabled={busy} className={`self-start ${primaryButton}`}>
              {busy ? "Saving…" : "Save rankings"}
            </button>
          </div>
        </>
      )}
      {!teams && <FormError message={error} />}
    </form>
  );
}
