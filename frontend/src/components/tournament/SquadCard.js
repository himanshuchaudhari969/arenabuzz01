"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import TeamLogo from "@/components/ui/TeamLogo";
import { ordinal } from "@/lib/format";

/**
 * One team in the squads list. The team name opens its profile; the button shows or hides its players.
 * Players start hidden, so the list of teams stays short.
 */
export default function SquadCard({ team, rank, game }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const count = team.players.length;
  const profile = `/${game.slug}/teams/${team._id}`;

  return (
    <section className="rounded-card border border-line bg-white px-4 py-2.5 sm:px-5">
      <div className="flex items-center gap-3">
        <Link href={profile} className="group flex min-w-0 flex-1 items-center gap-3">
          <TeamLogo team={team} size={44} />
          <span className="min-w-0 flex-1">
            <span className="block text-base leading-tight font-bold break-words group-hover:text-brand">{team.name}</span>
            <span className="block text-xs text-muted">{rank ? `${ordinal(rank)} in table` : "Team profile"}</span>
          </span>
        </Link>
        {count > 0 && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={listId}
            aria-label={`${team.name}: ${count} players`}
            className={`flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-brand hover:bg-brand-soft ${
              open ? "bg-brand-soft" : ""
            }`}
          >
            Players
            <span className="text-[11px]" aria-hidden="true">
              {open ? "▲" : "▼"}
            </span>
          </button>
        )}
      </div>
      <div id={listId} hidden={!open} className="mt-2.5">
        <ul>
          {team.players.map((player) => (
            <li key={player._id} className="border-t border-line-soft">
              <Link
                href={`/${game.slug}/players/${player._id}`}
                className="flex items-center gap-3 py-2 text-sm hover:text-brand"
              >
                <Avatar name={player.ign} photo={player.photo} size={30} />
                <span className="flex-1 font-semibold">{player.ign}</span>
                <span className="text-xs text-muted">{player.role}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={profile} className="block border-t border-line-soft pt-3 pb-1.5 text-[13px] font-semibold text-brand">
          Team profile →
        </Link>
      </div>
    </section>
  );
}
