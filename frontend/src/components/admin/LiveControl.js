"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { formatMatchTime, ordinal, stageLabel } from "@/lib/format";
import { lineStatus, recallWords } from "@/lib/playerStatus";
import { decideClick, modeAfter } from "./liveClick";

// One person runs a live match from this screen:
// click the killer, then the victim. K = knock mode (knocker, then victim; a knocked player = revive),
// R = recall mode (when Recall is on), Z = zone death, U or Ctrl+Z = undo, Esc = cancel.
// Free Fire calls recall "Revive", and one click on a red or dark grey player is enough.

export default function LiveControl() {
  const { id } = useParams();
  const router = useRouter();
  const { token, request } = useAdminApi();
  const [control, setControl] = useState(null); // { match, feed }
  const [loadError, setLoadError] = useState(null);
  // { playerId, ign, teamId } for a killer, or { zone: true } for a zone death
  const [selection, setSelection] = useState(null);
  const [mode, setMode] = useState("kill"); // "kill" | "knock" | "recall"
  const [notice, setNotice] = useState(null); // { kind: "info" | "error", text }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    request(`/admin/matches/${id}`).then(
      (data) => !cancelled && setControl(data),
      (error) => !cancelled && setLoadError(error.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id, token, request]);

  const isFreeFire = control?.match.game.code === "FREE_FIRE";
  const words = recallWords(control?.match.game.code);

  // Sends one action. Every action returns the new match state.
  async function run(path, options, doneText) {
    setBusy(true);
    try {
      const next = await request(`/admin/matches/${id}${path}`, options);
      setControl(next);
      setNotice({ kind: "info", text: next.undone ?? doneText });
      return true;
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function undo() {
    if (busy) return;
    setSelection(null);
    run("/undo", { method: "POST" });
  }

  // Switches between kill, knock and recall modes. Pressing the current mode again goes back to kill.
  function changeMode(next) {
    setSelection(null);
    setMode((current) => (current === next ? "kill" : next));
  }

  function onPlayerClick(line, team) {
    if (busy) return;
    const { player } = line;
    const decision = decideClick({
      mode,
      selection,
      status: lineStatus(line),
      playerId: player._id,
      teamId: team._id,
      oneClickRevive: isFreeFire,
      oneClickRecall: isFreeFire && control.match.recallEnabled,
    });
    const post = (path, body, doneText) => {
      setSelection(null);
      setMode(modeAfter(mode, decision.type));
      run(path, { method: "POST", body }, doneText);
    };

    switch (decision.type) {
      case "select":
        setSelection({ playerId: player._id, ign: player.ign, teamId: team._id });
        setNotice(null);
        break;
      case "clear":
        setSelection(null);
        break;
      case "kill":
        post(
          "/kills",
          { killerId: decision.killerId, victimId: decision.victimId },
          `${selection.zone ? "Zone" : selection.ign} → ${player.ign}`,
        );
        break;
      case "knock":
        post(
          "/knocks",
          { knockerId: decision.knockerId, victimId: decision.victimId },
          `${selection.ign} knocked ${player.ign}`,
        );
        break;
      case "revive":
        post("/revives", { playerId: decision.playerId }, `${player.ign} ${words.up}`);
        break;
      case "recall":
        post("/recalls", { playerId: decision.playerId }, `${player.ign} ${words.done}`);
        break;
      default:
        setNotice({ kind: "error", text: decision.message });
    }
  }

  function toggleRecall() {
    if (busy) return;
    const recallEnabled = !control.match.recallEnabled;
    if (!recallEnabled && mode === "recall") setMode("kill");
    run("", { method: "PATCH", body: { recallEnabled } }, `${words.name} ${recallEnabled ? "on" : "off"}`);
  }

  function place(team, placement) {
    if (busy) return;
    run(
      "/placements",
      { method: "POST", body: { teamId: team._id, placement } },
      `${team.name} placed ${ordinal(placement)}`,
    );
  }

  function changeZone(step) {
    const zonePhase = control.match.zonePhase + step;
    if (busy || zonePhase < 0 || zonePhase > 15) return;
    run("", { method: "PATCH", body: { zonePhase } }, `Zone phase ${zonePhase}`);
  }

  async function finish() {
    if (busy || !window.confirm("Finish this match? Results will be final.")) return;
    if (await run("/finish", { method: "POST" }, "Match finished")) {
      router.push(`/admin/matches/${id}/results`);
    }
  }

  const onKeyDown = useEffectEvent((event) => {
    if (event.repeat || event.target.closest?.("input, textarea, select")) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      setSelection(null);
      setMode("kill");
    } else if (key === "k" && !event.ctrlKey && !event.metaKey) {
      changeMode("knock");
    } else if (key === "r" && !event.ctrlKey && !event.metaKey && control?.match.recallEnabled) {
      changeMode("recall");
    } else if ((key === "z" && (event.ctrlKey || event.metaKey)) || key === "u") {
      event.preventDefault();
      undo();
    } else if (key === "z") {
      setMode("kill");
      setSelection((current) => (current?.zone ? null : { zone: true }));
    }
  });

  useEffect(() => {
    const listener = (event) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (loadError) return <Message text={loadError} isError />;
  if (!control) return <Message text="Loading…" />;

  const { match, feed } = control;
  if (match.status !== "live") {
    const next =
      match.status === "finished"
        ? { href: `/admin/matches/${id}/results`, label: "Go to damage entry" }
        : { href: "/admin", label: "Start it from the match list" };
    return (
      <Message text={`This match is ${match.status}.`}>
        <Link href={next.href} className="font-semibold text-brand underline">
          {next.label}
        </Link>
      </Message>
    );
  }

  // Fixed order, so cards never move while the admin is clicking.
  const teams = [...match.table].sort((a, b) => a.team.name.localeCompare(b.team.name));
  const compact = teams.length > 12; // 16-team lobbies must fit on one screen
  const unplaced = match.table.filter((row) => row.placement === null).length;
  const teamsWithAlive = match.table.filter((row) => row.aliveCount > 0);

  let instruction = "Click the killer, then the victim.";
  if (isFreeFire) {
    instruction += ` Click a red${match.recallEnabled ? " or dark grey" : ""} player to revive them (self revive too).`;
  }
  if (selection?.zone) {
    instruction = "Zone death or bleed-out: click the player who died (a knocked player's kill goes to the knocker). Esc to cancel.";
  }
  else if (mode === "recall") instruction = `${words.name}: click a dark grey player. Esc to cancel.`;
  else if (mode === "knock" && selection) {
    instruction = `Knocker: ${selection.ign}. Now click the knocked player. Esc to cancel.`;
  } else if (mode === "knock") {
    instruction = "Knock: click the knocker, then the victim. Click a red (knocked) player when they get back up. Esc to cancel.";
  } else if (selection) instruction = `Killer: ${selection.ign}. Now click the victim. Esc to cancel.`;

  const modeButton = (active) =>
    `h-11 rounded-lg border px-3 text-sm font-semibold ${active ? "border-ink bg-ink text-white" : "border-line bg-white"}`;

  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/admin" className="text-sm font-semibold text-brand">
          ← Matches
        </Link>
        <h1 className="text-lg font-bold">
          <span className="mr-2 rounded bg-live px-2 py-0.5 text-xs font-bold text-white">LIVE</span>
          {match.game.name} · {match.tournament.name} · {stageLabel(match)} · Match {match.number} ·{" "}
          {match.map}
        </h1>
        <span className="text-sm text-muted">
          Teams {match.teamsAlive}/{match.totalTeams} · Players {match.playersAlive}/{match.totalPlayers}
        </span>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-line bg-white" role="group" aria-label="Zone phase">
            <button type="button" onClick={() => changeZone(-1)} className="h-11 w-10 font-bold" aria-label="Zone phase down">
              −
            </button>
            <span className="px-1 text-sm font-semibold">Zone {match.zonePhase}</span>
            <button type="button" onClick={() => changeZone(1)} className="h-11 w-10 font-bold" aria-label="Zone phase up">
              +
            </button>
          </div>
          <button
            type="button"
            onClick={toggleRecall}
            disabled={busy}
            aria-pressed={match.recallEnabled}
            title={isFreeFire ? "Turn off when players can no longer be revived" : "Turn on for maps with a recall machine"}
            className={`${modeButton(match.recallEnabled)} disabled:opacity-60`}
          >
            {words.name}: {match.recallEnabled ? "On" : "Off"}
          </button>
          <button type="button" onClick={() => changeMode("knock")} aria-pressed={mode === "knock"} className={modeButton(mode === "knock")}>
            Knock (K)
          </button>
          {match.recallEnabled && (
            <button
              type="button"
              onClick={() => changeMode("recall")}
              aria-pressed={mode === "recall"}
              className={modeButton(mode === "recall")}
            >
              {words.name} (R)
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode("kill");
              setSelection(selection?.zone ? null : { zone: true });
            }}
            aria-pressed={Boolean(selection?.zone)}
            className={modeButton(Boolean(selection?.zone))}
          >
            Zone death (Z)
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={busy}
            className="h-11 rounded-lg border border-line bg-white px-3 text-sm font-semibold disabled:opacity-60"
          >
            Undo (U)
          </button>
          <button
            type="button"
            onClick={finish}
            disabled={busy || unplaced > 0}
            title={unplaced > 0 ? "Every team needs a placement first" : undefined}
            className="h-11 rounded-lg bg-brand px-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-40"
          >
            Finish match
          </button>
        </div>
      </div>

      <div
        role="status"
        className={`mt-2 rounded-lg px-3 py-2 text-sm font-medium ${
          notice?.kind === "error" ? "bg-red-50 text-live" : "bg-white text-ink"
        }`}
      >
        <span className="font-semibold">{instruction}</span>
        {notice && <span className="ml-3">{notice.text}</span>}
      </div>

      <div className="mt-3 flex flex-col gap-3 lg:flex-row">
        <div
          className={`grid flex-1 grid-cols-1 sm:grid-cols-2 ${
            compact ? "gap-2 lg:grid-cols-4 2xl:grid-cols-6" : "gap-3 xl:grid-cols-4"
          }`}
        >
          {teams.map((row) => (
            <TeamCard
              key={row.team._id}
              row={row}
              compact={compact}
              mode={mode}
              words={words}
              oneClickRecall={isFreeFire && match.recallEnabled}
              selection={selection}
              busy={busy}
              suggestedPlacement={unplaced}
              isLastTeamAlive={teamsWithAlive.length === 1 && row.aliveCount > 0}
              onPlayerClick={onPlayerClick}
              onPlace={place}
            />
          ))}
        </div>
        <KillFeed feed={feed} />
      </div>
    </div>
  );
}

// compact: more than 12 teams, so 16 cards fit on one laptop screen (players in one row).
// Player button look for each state. Knocked = red, can be recalled = dark grey, out = crossed out.
const PLAYER_STYLE = {
  alive: "border-line bg-white hover:border-brand",
  knocked: "border-live bg-live-soft text-live-dark hover:border-live-dark",
  down: "border-down bg-down text-white",
  out: "border-line bg-page text-muted line-through",
};
const STATUS_TITLE = { alive: "alive", knocked: "knocked", out: "eliminated" };

function TeamCard({
  row,
  compact,
  mode,
  words,
  oneClickRecall,
  selection,
  busy,
  suggestedPlacement,
  isLastTeamAlive,
  onPlayerClick,
  onPlace,
}) {
  const { team } = row;
  const isWiped = row.aliveCount === 0;

  return (
    <section
      aria-label={team.name}
      className={`rounded-card border border-line p-2 ${isWiped ? "bg-page" : "bg-white"}`}
    >
      <div className="flex items-baseline gap-2">
        <span className="text-xs text-muted">#{row.rank}</span>
        <h2 className="truncate font-bold" title={team.name}>
          {team.name}
        </h2>
        {row.placement !== null && (
          <span className="ml-auto rounded bg-ink px-1.5 text-xs font-bold text-white">
            {ordinal(row.placement)}
          </span>
        )}
      </div>
      <div className="text-xs text-muted">
        Finish {row.finishPts} · Position {row.positionPts} ·{" "}
        <span className="font-bold text-ink">Total {row.totalPts}</span>
      </div>

      <div className={`mt-1.5 grid gap-1 ${compact ? "grid-cols-4" : "grid-cols-2 gap-1.5"}`}>
        {row.players.map((line) => {
          const isSelected = selection?.playerId === line.player._id;
          const status = lineStatus(line);
          const style = isSelected ? "border-brand bg-brand text-white" : PLAYER_STYLE[status];
          const canClick = status === "alive" || status === "knocked" || (status === "down" && (mode === "recall" || (oneClickRecall && !selection)));
          return (
            <button
              key={line.player._id}
              type="button"
              disabled={!canClick || busy}
              aria-pressed={isSelected}
              onClick={() => onPlayerClick(line, team)}
              title={`${line.player.ign} · ${line.kills} kills · ${STATUS_TITLE[status] ?? `can be ${words.done}`}`}
              className={`flex items-center justify-between gap-1 rounded-lg border text-left ${
                compact ? "min-h-9 px-1 text-xs" : "min-h-11 px-2 text-sm"
              } ${style}`}
            >
              <span className="truncate font-semibold">{line.player.ign}</span>
              <span className="text-xs">{line.kills}</span>
            </button>
          );
        })}
      </div>

      {isWiped && row.placement === null && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onPlace(team, suggestedPlacement)}
          className="mt-2 h-9 w-full rounded-lg bg-ink text-sm font-bold text-white disabled:opacity-60"
        >
          Mark {ordinal(suggestedPlacement)}
        </button>
      )}
      {isLastTeamAlive && row.placement === null && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onPlace(team, 1)}
          className="mt-2 h-9 w-full rounded-lg bg-brand text-sm font-bold text-white disabled:opacity-60"
        >
          Mark winner (1st)
        </button>
      )}
    </section>
  );
}

function KillFeed({ feed }) {
  return (
    <aside className="rounded-card border border-line bg-white p-3 lg:w-64">
      <h2 className="text-sm font-bold">Kill feed</h2>
      {feed.length === 0 && <p className="mt-2 text-sm text-muted">No kills yet.</p>}
      <ol className="mt-1 text-sm">
        {feed.map((event) => (
          <li key={event._id} className="border-t border-line py-1.5">
            <span className="mr-2 text-xs text-muted">{formatMatchTime(event.time)}</span>
            {event.type === "knock" ? (
              <>
                <b>{event.killer?.ign ?? "Unknown player"}</b> <span className="text-live">knocked</span>{" "}
                <b>{event.victim.ign}</b>
              </>
            ) : (
              <>
                <b>{event.killer?.ign ?? "Zone"}</b> → <b>{event.victim.ign}</b>
              </>
            )}
            {event.teamEliminated && (
              <div className="text-xs font-semibold text-live">
                {event.teamEliminated.team.name} out · {ordinal(event.teamEliminated.placement)}
              </div>
            )}
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Message({ text, isError = false, children }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 text-center">
      <p className={isError ? "font-medium text-live" : "text-muted"}>{text}</p>
      {children && <p className="mt-3">{children}</p>}
    </div>
  );
}
