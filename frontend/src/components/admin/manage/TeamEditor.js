"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import RankingQuestions from "./RankingQuestions";
import TeamStatsEditor from "./TeamStatsEditor";
import FormField, { FormError, dangerButton, dateInputValue, inputClass, primaryButton, secondaryButton } from "./FormField";

const emptyAchievement = () => ({ place: "", event: "", date: "" });

// Edit one team: its details, achievements, stats, results, players and the Delete button.
export default function TeamEditor() {
  const { id } = useParams();
  const router = useRouter();
  const { token, request } = useAdminApi();
  const [team, setTeam] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState(null); // archive / restore result
  const [archiveError, setArchiveError] = useState(null);
  const [statsNote, setStatsNote] = useState(null); // { error } or { saved } of the stats form
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/teams/${id}`).then(
      (loaded) => {
        if (cancelled) return;
        setTeam(loaded);
        setAchievements(
          (loaded.achievements ?? []).map((a) => ({ place: a.place, event: a.event, date: dateInputValue(a.date) })),
        );
      },
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, token, request]);

  function changeAchievement(index, key, value) {
    setAchievements((list) => list.map((a, i) => (i === index ? { ...a, [key]: value } : a)));
  }

  async function onSave(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const year = form.get("foundedYear");
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await request(`/admin/teams/${id}`, {
        method: "PATCH",
        body: {
          name: form.get("name"),
          shortName: form.get("shortName"),
          logo: form.get("logo"),
          country: form.get("country"),
          foundedYear: year ? Number(year) : null,
          achievements,
        },
      });
      setTeam((old) => ({ ...old, ...updated }));
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  async function onSaveStats(stats) {
    setBusy(true);
    setStatsNote(null);
    try {
      const { typedStats } = await request(`/admin/teams/${id}/stats`, { method: "PUT", body: stats });
      setTeam((old) => ({ ...old, typedStats }));
      setStatsNote({ saved: "Saved." });
    } catch (saveError) {
      setStatsNote({ error: saveError.message });
    } finally {
      setBusy(false);
    }
  }

  async function onArchive() {
    const names = team.players.map((p) => p.ign).join(", ");
    const players = team.players.length > 0 ? ` Its players (${names}) become free agents.` : "";
    if (!confirm(`Archive ${team.name}?${players}`)) return;
    await changeArchive("archive", `${team.name} is archived.`);
  }

  // Archive or restore, then show the result. Archiving empties the squad.
  async function changeArchive(action, doneMessage) {
    setBusy(true);
    setArchiveError(null);
    setNotice(null);
    try {
      const updated = await request(`/admin/teams/${id}/${action}`, { method: "POST" });
      setTeam((old) => ({ ...old, archived: updated.archived, players: updated.archived ? [] : old.players }));
      setNotice(doneMessage);
    } catch (actionError) {
      setArchiveError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!confirm(`Delete ${team.name}? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/teams/${id}`, { method: "DELETE" });
      router.push("/admin/teams");
    } catch (deleteError) {
      setError(deleteError.message);
      setBusy(false);
    }
  }

  if (!team) {
    return error ? (
      <p role="alert" className="px-4 py-10 text-center text-live">{error}</p>
    ) : (
      <p className="px-4 py-10 text-center text-muted">Loading…</p>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div>
        <Link href="/admin/teams" className="text-sm font-semibold text-brand">← All teams</Link>
        <h1 className="mt-1 text-2xl font-bold">
          {team.name} <span className="text-base font-semibold text-muted">· {team.game.name}</span>
          {team.archived && <span className="ml-2 text-base font-semibold text-muted">· Archived</span>}
        </h1>
      </div>

      <RankingQuestions game={team.game.code} playerIds={team.players.map((p) => p._id)} />

      <form onSubmit={onSave} className="flex flex-col gap-5">
        <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
          <FormField label="Team name">
            <input name="name" required maxLength={60} defaultValue={team.name} className={inputClass} />
          </FormField>
          <FormField label="Short name" hint="2 to 4 letters">
            <input name="shortName" required minLength={2} maxLength={4} defaultValue={team.shortName} className={`${inputClass} uppercase`} />
          </FormField>
          <FormField label="Logo link" hint="Optional. https://… or /images/…">
            <input name="logo" defaultValue={team.logo ?? ""} className={inputClass} />
          </FormField>
          <FormField label="Country">
            <input name="country" defaultValue={team.country ?? ""} className={inputClass} />
          </FormField>
          <FormField label="Founded year">
            <input name="foundedYear" type="number" min={1990} max={2100} defaultValue={team.foundedYear ?? ""} className={inputClass} />
          </FormField>
        </section>

        <section className="rounded-card border border-line bg-white p-5">
          <h2 className="font-bold">Achievements</h2>
          <p className="mb-3 text-sm text-muted">The site shows only titles: place &quot;Champion&quot; or &quot;1st&quot;.</p>
          <div className="flex flex-col gap-2">
            {achievements.length === 0 && <p className="text-sm text-muted">No achievements yet.</p>}
            {achievements.map((a, i) => (
              <div key={i} className="grid grid-cols-[5rem_1fr_9.5rem_auto] gap-2">
                <input value={a.place} onChange={(e) => changeAchievement(i, "place", e.target.value)} placeholder="1st" aria-label={`Achievement ${i + 1} place`} required className={inputClass} />
                <input value={a.event} onChange={(e) => changeAchievement(i, "event", e.target.value)} placeholder="Event name" aria-label={`Achievement ${i + 1} event`} required className={inputClass} />
                <input type="date" value={a.date} onChange={(e) => changeAchievement(i, "date", e.target.value)} aria-label={`Achievement ${i + 1} date`} required className={inputClass} />
                <button type="button" onClick={() => setAchievements((list) => list.filter((_, j) => j !== i))} aria-label={`Remove achievement ${i + 1}`} className={secondaryButton}>
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setAchievements((list) => [...list, emptyAchievement()])} className={`mt-3 ${secondaryButton}`}>
            + Add achievement
          </button>
        </section>

        <FormError message={error} />
        {saved && <p role="status" className="text-sm font-medium text-brand">Saved.</p>}
        <div>
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <TeamStatsEditor
          key={JSON.stringify(team.typedStats)}
          saved={team.typedStats}
          busy={busy}
          onSave={onSaveStats}
        />
        <FormError message={statsNote?.error} />
        {statsNote?.saved && <p role="status" className="text-sm font-medium text-brand">{statsNote.saved}</p>}
      </div>

      <section className="rounded-card border border-line bg-white p-5">
        <div className="mb-3 flex items-center">
          <h2 className="font-bold">Players ({team.players.length})</h2>
          {!team.archived && (
            <Link href={`/admin/players/new?team=${team._id}&game=${team.game.code}`} className="ml-auto text-sm font-semibold text-brand">
              + Add player
            </Link>
          )}
        </div>
        {team.players.length === 0 && <p className="text-sm text-muted">No players in this team.</p>}
        <ul className="flex flex-col">
          {team.players.map((p) => (
            <li key={p._id} className="flex items-center border-t border-line-soft py-2 first:border-t-0">
              <span className="flex-1 font-semibold">{p.ign}</span>
              <span className="mr-4 text-sm text-muted">{p.role}</span>
              <Link href={`/admin/players/${p._id}`} className="text-sm font-semibold text-brand">Edit →</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-line bg-white p-5">
        <h2 className="font-bold">{team.archived ? "Archived team" : "Archive team"}</h2>
        {team.archived ? (
          <>
            <p className="mb-3 text-sm text-muted">
              This team is hidden from team pickers. Its page, past matches and tables stay. Restore it to add
              players or enter it in a tournament again.
            </p>
            <button
              type="button"
              onClick={() => changeArchive("restore", `${team.name} is back.`)}
              disabled={busy}
              className={secondaryButton}
            >
              Restore team
            </button>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              For a team that no longer plays. Its players are released, and it leaves the team pickers. Past
              matches and tables stay. Not possible while it is in an upcoming or ongoing tournament.
            </p>
            <button type="button" onClick={onArchive} disabled={busy} className={secondaryButton}>
              Archive team
            </button>
          </>
        )}
        <div className="mt-3">
          <FormError message={archiveError} />
        </div>
        {notice && <p role="status" className="mt-3 text-sm font-medium text-brand">{notice}</p>}
      </section>

      <section className="rounded-card border border-live/40 bg-white p-5">
        <h2 className="font-bold">Delete team</h2>
        <p className="mb-3 text-sm text-muted">Only works for a team with no players, no tournaments and no match history.</p>
        <button type="button" onClick={onDelete} disabled={busy} className={dangerButton}>
          Delete team
        </button>
      </section>
    </div>
  );
}
