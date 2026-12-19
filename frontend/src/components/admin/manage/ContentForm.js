"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import AdminGameSwitch, { ADMIN_GAMES } from "./AdminGameSwitch";
import { CONTENT_KINDS, VIDEO_CATEGORIES } from "./contentKinds";
import { formatDurationInput, parseDuration } from "./duration";
import FormField, { FormError, dangerButton, inputClass, primaryButton, secondaryButton } from "./FormField";
import { needsSavedOption, tournamentLinkToSend } from "./tournamentLink";
import useGameTournaments from "./useGameTournaments";

// "2026-12-19T13:00:00.000Z" → "2026-12-19T18:30" in the browser's time, for <input type="datetime-local">.
function localInputValue(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// New or edit form for a news story (kind "news") or a video (kind "videos").
// With an id in the URL it loads the item and shows Delete; without one it creates.
export default function ContentForm({ kind }) {
  const { id } = useParams();
  const params = useSearchParams();
  const router = useRouter();
  const { token, request } = useAdminApi();
  const [item, setItem] = useState(null);
  const [newGame, setNewGame] = useState(params.get("game") === "FREE_FIRE" ? "FREE_FIRE" : "BGMI");
  // Controlled, so the saved choice stays selected when the tournament list arrives later.
  const [tournamentId, setTournamentId] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const info = CONTENT_KINDS[kind];
  const game = id ? item?.game.code : newGame;
  const tournaments = useGameTournaments(game);
  const listHref = `/admin/content?game=${game ?? "BGMI"}&kind=${kind}`;

  useEffect(() => {
    if (!id || !token) return;
    let cancelled = false;
    request(`/admin/${kind}/${id}`).then(
      (loaded) => {
        if (cancelled) return;
        setItem(loaded);
        setTournamentId(loaded.tournamentId ?? "");
      },
      (loadError) => !cancelled && setError(loadError.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, kind, token, request]);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const published = form.get("publishedAt");
    const body = {
      title: form.get("title"),
      tournamentId: tournamentLinkToSend(form.get("tournamentId"), item?.tournamentId, Boolean(id)),
      url: form.get("url"),
      // Empty on a new item means "now"; on an edit the field is required.
      publishedAt: published ? new Date(published).toISOString() : undefined,
    };
    if (kind === "news") {
      Object.assign(body, {
        summary: form.get("summary"),
        tag: form.get("tag"),
        image: form.get("image"),
        featured: form.get("featured") === "on",
      });
    } else {
      const seconds = parseDuration(form.get("duration"));
      if (seconds === null) {
        setError("Duration must look like 12:05 (minutes:seconds)");
        return;
      }
      Object.assign(body, { category: form.get("category"), durationSeconds: seconds, thumbnail: form.get("thumbnail") });
    }

    setBusy(true);
    setError(null);
    try {
      if (id) {
        await request(`/admin/${kind}/${id}`, { method: "PATCH", body });
      } else {
        await request(`/admin/${kind}`, { method: "POST", body: { ...body, game } });
      }
      router.push(listHref);
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await request(`/admin/${kind}/${id}`, { method: "DELETE" });
      router.push(listHref);
    } catch (deleteError) {
      setError(deleteError.message);
      setBusy(false);
    }
  }

  if (id && !item) {
    return error ? (
      <p role="alert" className="px-4 py-10 text-center text-live">{error}</p>
    ) : (
      <p className="px-4 py-10 text-center text-muted">Loading…</p>
    );
  }

  const gameName = ADMIN_GAMES.find((g) => g.code === game)?.label;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div>
        <Link href={listHref} className="text-sm font-semibold text-brand">← All {info.title.toLowerCase()}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">
            {id ? `Edit ${info.noun}` : `New ${info.noun}`}
            {id && <span className="text-base font-semibold text-muted"> · {gameName}</span>}
          </h1>
          {!id && (
            <AdminGameSwitch
              value={newGame}
              onChange={(code) => {
                setNewGame(code);
                setTournamentId("");
              }}
            />
          )}
        </div>
      </div>

      {/* key: a new game or a loaded item starts the form fresh. */}
      <form key={id ?? newGame} onSubmit={onSubmit} className="flex flex-col gap-5">
        <section className="grid gap-4 rounded-card border border-line bg-white p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Title">
              <input name="title" required maxLength={140} defaultValue={item?.title ?? ""} className={inputClass} />
            </FormField>
          </div>

          {kind === "news" ? (
            <>
              <div className="sm:col-span-2">
                <FormField label="Summary" hint="Optional. Shown on the featured story.">
                  <textarea
                    name="summary"
                    maxLength={500}
                    rows={3}
                    defaultValue={item?.summary ?? ""}
                    className={`${inputClass} h-auto py-2`}
                  />
                </FormField>
              </div>
              <FormField label="Tag" hint="e.g. Transfers, Results, Interviews">
                <input name="tag" maxLength={30} defaultValue={item?.tag ?? ""} className={inputClass} />
              </FormField>
              <FormField label="Image link" hint="Optional. https://… or /images/…">
                <input name="image" defaultValue={item?.image ?? ""} className={inputClass} />
              </FormField>
              <FormField label="Story link" hint="Optional. Where the full story is.">
                <input name="url" defaultValue={item?.url ?? ""} className={inputClass} />
              </FormField>
            </>
          ) : (
            <>
              <FormField label="Category">
                <select name="category" defaultValue={item?.category ?? "highlights"} className={inputClass}>
                  {VIDEO_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Duration" hint="minutes:seconds, e.g. 12:05">
                <input
                  name="duration"
                  inputMode="numeric"
                  placeholder="12:05"
                  defaultValue={formatDurationInput(item?.durationSeconds)}
                  className={inputClass}
                />
              </FormField>
              <FormField label="Video link" hint="e.g. https://youtube.com/…">
                <input name="url" defaultValue={item?.url ?? ""} className={inputClass} />
              </FormField>
              <FormField label="Thumbnail link" hint="Optional. https://… or /images/…">
                <input name="thumbnail" defaultValue={item?.thumbnail ?? ""} className={inputClass} />
              </FormField>
            </>
          )}

          <FormField label="Tournament" hint="Optional. Shows on that tournament's page.">
            <select
              name="tournamentId"
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className={inputClass}
            >
              <option value="">None</option>
              {needsSavedOption(tournaments, tournamentId) && (
                <option value={tournamentId}>{tournaments ? "Saved tournament" : "Loading…"}</option>
              )}
              {tournaments?.map((t) => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Published" hint={id ? undefined : "Leave empty for now."}>
            <input
              name="publishedAt"
              type="datetime-local"
              required={Boolean(id)}
              defaultValue={item ? localInputValue(item.publishedAt) : ""}
              className={inputClass}
            />
          </FormField>
          {kind === "news" && (
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
              <input name="featured" type="checkbox" defaultChecked={item?.featured ?? false} className="h-4 w-4 accent-brand" />
              Featured (shown big at the top of the News page)
            </label>
          )}
        </section>

        <FormError message={error} />
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Saving…" : id ? "Save changes" : `Save ${info.noun}`}
          </button>
          <button type="button" onClick={() => router.push(listHref)} className={secondaryButton}>
            Cancel
          </button>
        </div>
      </form>

      {id && (
        <section className="rounded-card border border-live/40 bg-white p-5">
          <h2 className="font-bold">Delete {info.noun}</h2>
          <p className="mb-3 text-sm text-muted">It is removed from the site at once.</p>
          <button type="button" onClick={onDelete} disabled={busy} className={dangerButton}>
            Delete {info.noun}
          </button>
        </section>
      )}
    </div>
  );
}
