"use client";

import { useState } from "react";
import { searchRows } from "@/lib/rankingSearch";
import KillRankingTable from "./KillRankingTable";
import MajorRankingTable from "./MajorRankingTable";
import PlayerRankingTable from "./PlayerRankingTable";
import RankingTable from "./RankingTable";
import RankingTabs from "./RankingTabs";

const TEAMS = { path: "/rankings", label: "Search team", namesOf: (row) => [row.team.name, row.team.shortName, row.team.nameNow] };
const PLAYERS = { path: "/rankings/players", label: "Search player", namesOf: (row) => [row.name] };
const KINDS = {
  teams: { ...TEAMS, Table: RankingTable },
  majors: { ...TEAMS, Table: MajorRankingTable },
  players: { ...PLAYERS, Table: PlayerRankingTable },
  kills: { ...PLAYERS, Table: KillRankingTable },
};

// The tabs, a search box under them (on laptops too, owner's choice), and the ranking table.
// kind: "teams", "majors" (teams by grand final places), "players" or "kills"
// (players by kills in the grand finals). children: a filter at the right end of the
// search box. A search only hides rows: everyone keeps their real rank.
export default function RankingBoard({ kind, rows, game, list, children }) {
  const { path, Table, label, namesOf } = KINDS[kind];
  const [search, setSearch] = useState("");
  const shown = searchRows(rows, search, namesOf);

  return (
    <>
      <div className="mb-4 space-y-3">
        <RankingTabs game={game} list={list} path={path} />
        {rows.length > 0 && (
          <div className="relative">
            <SearchBox value={search} onChange={setSearch} label={label} hasFilter={Boolean(children)} />
            {children}
          </div>
        )}
      </div>
      <p role="status" className="sr-only">
        {search.trim() && `${shown.length} found`}
      </p>
      {shown.length > 0 && <Table rows={shown} game={game} showFlags={list === "global"} />}
      {rows.length > 0 && shown.length === 0 && (
        <p className="rounded-card border border-line bg-white px-5 py-6 text-sm text-muted">
          No {path === PLAYERS.path ? "player" : "team"} found for “{search.trim()}”.
        </p>
      )}
    </>
  );
}

function SearchBox({ value, onChange, label, hasFilter }) {
  return (
    <label className="relative block">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 stroke-muted" aria-hidden="true">
        <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
      </svg>
      {/* 16px text on phones: iPhones zoom in on anything smaller. */}
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        className={`h-10 w-full rounded-lg border border-field-line bg-white pl-9 text-base outline-none placeholder:text-muted focus:border-brand sm:text-sm ${
          hasFilter ? "pr-28" : "pr-3"
        }`}
      />
    </label>
  );
}
