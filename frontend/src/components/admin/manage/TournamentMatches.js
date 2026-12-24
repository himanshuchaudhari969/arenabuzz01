"use client";

import { useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { formatDateTime, localDateTimeInput } from "@/lib/format";
import FormField, { FormError, inputClass, primaryButton, secondaryButton } from "./FormField";

const DEFAULT_MAPS = { BGMI: "Erangel, Miramar, Sanhok", FREE_FIRE: "Bermuda, Purgatory, Kalahari" };

const splitMaps = (text) => String(text).split(",").map((m) => m.trim()).filter(Boolean);

const daysOf = (stage) => [...(stage?.days ?? [])].sort((a, b) => a.order - b.order);

// Matches section: schedule many at once, then edit or delete each one until it starts.
export default function TournamentMatches({ data, reload }) {
  const { tournament, matches } = data;
  const stages = tournament.stages;
  const nextNumber = (stageId) => Math.max(0, ...matches.filter((m) => m.stageId === stageId).map((m) => m.number)) + 1;

  return (
    <div className="flex flex-col gap-5">
      {tournament.status === "completed" ? (
        <p className="rounded-card border border-line bg-white p-5 text-sm text-muted">This tournament is completed.</p>
      ) : (
        <ScheduleForm data={data} nextNumber={nextNumber} reload={reload} />
      )}
      {stages.map((stage) => {
        const list = matches.filter((m) => m.stageId === stage._id).sort((a, b) => a.number - b.number);
        return (
          <section key={stage._id} className="rounded-card border border-line bg-white p-5">
            <h2 className="mb-2 font-bold">
              {stage.name} <span className="text-sm font-semibold text-muted">· {list.length} matches</span>
            </h2>
            {list.length === 0 && <p className="text-sm text-muted">No matches yet.</p>}
            {groupByStageDay(list, stage).map((group) => (
              <div key={group.key} className="mt-3 first-of-type:mt-0">
                {group.title && (
                  <h3 className="text-sm font-bold text-brand">
                    {group.title} <span className="font-semibold text-muted">· {group.items.length} matches</span>
                  </h3>
                )}
                <ul className="flex flex-col">
                  {group.items.map((match) => (
                    <MatchRow key={match._id} match={match} stage={stage} data={data} reload={reload} />
                  ))}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

// One group per day of the stage; a stage without days is one group with no title.
function groupByStageDay(list, stage) {
  const days = daysOf(stage);
  if (days.length === 0) return [{ key: "all", title: null, items: list }];
  const groups = days.map((day) => ({ key: day._id, title: day.name, items: list.filter((m) => m.dayId === day._id) }));
  const loose = list.filter((m) => !m.dayId);
  return loose.length > 0 ? [...groups, { key: "none", title: "No day chosen", items: loose }] : groups;
}

function ScheduleForm({ data, nextNumber, reload }) {
  const { request } = useAdminApi();
  const { tournament } = data;
  const [stageId, setStageId] = useState(tournament.stages[0]?._id ?? "");
  // The first day without matches, else the last day. "" for a stage without days.
  const nextDay = (id) => {
    const days = daysOf(tournament.stages.find((s) => s._id === id));
    const empty = days.find((day) => !data.matches.some((m) => m.dayId === day._id));
    return (empty ?? days.at(-1))?._id ?? "";
  };
  const [dayId, setDayId] = useState(() => nextDay(tournament.stages[0]?._id));
  const [count, setCount] = useState(6);
  const [firstNumber, setFirstNumber] = useState(() => nextNumber(tournament.stages[0]?._id));
  const [firstStart, setFirstStart] = useState("");
  const [gap, setGap] = useState(45);
  const [maps, setMaps] = useState(DEFAULT_MAPS[tournament.game.code] ?? "");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const mapList = splitMaps(maps);
  const preview =
    firstStart && count > 0 && mapList.length > 0
      ? Array.from({ length: Math.min(Number(count), 30) }, (_, i) => ({
          number: Number(firstNumber) + i,
          map: mapList[i % mapList.length],
          time: new Date(new Date(firstStart).getTime() + i * Number(gap) * 60_000),
        }))
      : [];

  const days = daysOf(tournament.stages.find((s) => s._id === stageId));

  function changeStage(id) {
    setStageId(id);
    setDayId(nextDay(id));
    setFirstNumber(nextNumber(id));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/tournaments/${tournament._id}/matches`, {
        method: "POST",
        body: {
          stageId,
          dayId: dayId || null,
          count: Number(count),
          firstNumber: Number(firstNumber),
          firstStart: new Date(firstStart).toISOString(),
          gapMinutes: Number(gap),
          maps: mapList,
        },
      });
      reload();
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-line bg-white p-5">
      <h2 className="mb-3 font-bold">Schedule matches</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Stage">
          <select value={stageId} onChange={(e) => changeStage(e.target.value)} className={inputClass}>
            {tournament.stages.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </FormField>
        {days.length > 0 && (
          <FormField label="Day">
            <select value={dayId} onChange={(e) => setDayId(e.target.value)} className={inputClass}>
              {days.map((day) => (
                <option key={day._id} value={day._id}>
                  {day.name}
                </option>
              ))}
            </select>
          </FormField>
        )}
        <FormField label="How many">
          <input type="number" min={1} max={30} value={count} onChange={(e) => setCount(e.target.value)} required className={inputClass} />
        </FormField>
        <FormField label="First match number">
          <input type="number" min={1} max={999} value={firstNumber} onChange={(e) => setFirstNumber(e.target.value)} required className={inputClass} />
        </FormField>
        <FormField label="First match starts">
          <input type="datetime-local" value={firstStart} onChange={(e) => setFirstStart(e.target.value)} required className={inputClass} />
        </FormField>
        <FormField label="Gap (minutes)">
          <input type="number" min={0} max={600} value={gap} onChange={(e) => setGap(e.target.value)} required className={inputClass} />
        </FormField>
        <FormField label="Maps in order" hint="They repeat. Separated by commas.">
          <input value={maps} onChange={(e) => setMaps(e.target.value)} required className={inputClass} />
        </FormField>
      </div>
      {preview.length > 0 && (
        <ul className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
          {preview.map((row) => (
            <li key={row.number} className="text-muted">
              <span className="font-semibold text-ink">Match {row.number}</span> · {row.map} · {formatDateTime(row.time)}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-col gap-3">
        <FormError message={error} />
        <div>
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Saving…" : `Schedule ${preview.length || count} matches`}
          </button>
        </div>
      </div>
    </form>
  );
}

function MatchRow({ match, stage, data, reload }) {
  const { request } = useAdminApi();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const upcoming = match.status === "upcoming";
  const days = daysOf(stage);

  async function onDayChange(event) {
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/matches/${match._id}/day`, { method: "PUT", body: { dayId: event.target.value } });
      reload();
    } catch (dayError) {
      setError(dayError.message);
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!confirm(`Delete Match ${match.number} of ${stage.name}?`)) return;
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/matches/${match._id}`, { method: "DELETE" });
      reload();
    } catch (deleteError) {
      setError(deleteError.message);
      setBusy(false);
    }
  }

  return (
    <li className="border-t border-line-soft py-2 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="w-20 font-bold">Match {match.number}</span>
        <span className="text-sm">{match.map}</span>
        <span className="text-sm text-muted">{formatDateTime(match.startTime)}</span>
        {match.teamIds.length > 0 && <span className="text-xs text-muted">{match.teamIds.length} teams</span>}
        <span className="text-xs font-bold uppercase text-muted">{match.status}</span>
        {days.length > 0 && (
          <select
            value={match.dayId ?? ""}
            onChange={onDayChange}
            disabled={busy}
            aria-label={`Day of Match ${match.number}`}
            className="h-9 rounded-lg border border-field-line bg-white px-2 text-sm"
          >
            {!match.dayId && <option value="">Choose day</option>}
            {days.map((day) => (
              <option key={day._id} value={day._id}>
                {day.name}
              </option>
            ))}
          </select>
        )}
        {upcoming && !editing && (
          <span className="ml-auto flex gap-3">
            <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-brand">
              Edit
            </button>
            <button type="button" onClick={onDelete} disabled={busy} className="text-sm font-semibold text-live">
              Delete
            </button>
          </span>
        )}
      </div>
      <FormError message={error} />
      {editing && (
        <MatchEditForm match={match} stage={stage} data={data} onDone={() => (setEditing(false), reload())} onCancel={() => setEditing(false)} />
      )}
    </li>
  );
}

function MatchEditForm({ match, stage, data, onDone, onCancel }) {
  const { request } = useAdminApi();
  const { tournament, teams } = data;
  const stageTeams = stage.teamIds?.length > 0 ? stage.teamIds : tournament.teamIds;
  const teamName = (id) => teams.find((t) => t._id === id)?.name ?? "Unknown team";
  const [teamIds, setTeamIds] = useState(match.teamIds);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const all = teamIds.length === 0;

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/matches/${match._id}/schedule`, {
        method: "PATCH",
        body: {
          number: Number(form.get("number")),
          map: form.get("map"),
          startTime: new Date(form.get("startTime")).toISOString(),
          teamIds,
        },
      });
      onDone();
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-col gap-3 rounded-lg bg-page p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField label="Number">
          <input name="number" type="number" min={1} max={999} defaultValue={match.number} required className={inputClass} />
        </FormField>
        <FormField label="Map">
          <input name="map" defaultValue={match.map} required maxLength={30} className={inputClass} />
        </FormField>
        <FormField label="Starts">
          <input name="startTime" type="datetime-local" defaultValue={localDateTimeInput(match.startTime)} required className={inputClass} />
        </FormField>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={all} onChange={(e) => setTeamIds(e.target.checked ? [] : stageTeams.map(String))} className="h-4 w-4" />
        All {stage.name} teams ({stageTeams.length})
      </label>
      {!all && (
        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {stageTeams.map(String).map((id) => (
            <label key={id} className="flex min-h-8 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={teamIds.includes(id)}
                onChange={() => setTeamIds(teamIds.includes(id) ? teamIds.filter((t) => t !== id) : [...teamIds, id])}
                className="h-4 w-4"
              />
              {teamName(id)}
            </label>
          ))}
        </div>
      )}
      <FormError message={error} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save match"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}

