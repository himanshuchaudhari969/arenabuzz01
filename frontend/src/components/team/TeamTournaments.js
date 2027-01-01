"use client";

import { useState } from "react";
import TeamPlayed from "./TeamPlayed";
import TeamResults from "./TeamResults";

// Two buttons (owner's choice): the team's numbers per tournament, and where it finished.
export default function TeamTournaments({ game, played, results }) {
  const [open, setOpen] = useState("matches");
  return (
    <>
      <div className="mb-2 flex gap-2.5">
        {[
          ["matches", "Matches"],
          ["result", "Results"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === open}
            onClick={() => setOpen(key)}
            className={`h-10 cursor-pointer rounded-full border px-6 text-sm font-bold ${
              key === open ? "border-brand bg-brand text-white" : "border-field-line bg-white text-ink-soft hover:border-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {open === "matches" ? <TeamPlayed game={game} played={played} /> : <TeamResults game={game} results={results} />}
    </>
  );
}
