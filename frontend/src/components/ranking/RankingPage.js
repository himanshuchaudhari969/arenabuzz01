import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet } from "@/lib/api";
import { gameOrNotFound } from "@/lib/data";
import { rankingLists } from "@/lib/rankings";
import MajorRankings from "./MajorRankings";
import RankingBoard from "./RankingBoard";

// The team rankings: "india" has Indian teams only, "global" has the whole world.
export default function RankingPage({ params, list }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        {params.then(({ game }) => (
          <Rankings game={gameOrNotFound(game)} list={list} />
        ))}
      </Suspense>
    </div>
  );
}

async function Rankings({ game, list }) {
  const current = rankingLists(game).find((l) => l.key === list);
  if (!current) notFound();
  const ranking = await apiGet(`/rankings?game=${game.code}&list=${list}`);
  const { rows, minMatches, majors } = ranking;

  return (
    <>
      {/* Not shown (owner's choice: the tabs say it already); kept for Google and screen readers. */}
      <h1 className="sr-only">{current.name} team rankings</h1>
      {majors && rows.length > 0 ? (
        <MajorRankings years={[ranking, ...ranking.olderYears]} game={game} list={list} />
      ) : (
        <RankingBoard kind="teams" rows={rows} game={game} list={list} />
      )}
      {rows.length === 0 && <p className="text-muted">Rankings coming soon.</p>}
      {rows.length > 0 && majors && <MajorRules majors={majors} />}
      {rows.length > 0 && !majors && (
        <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
          <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
          <p>Score = weighted points per match. Each match win adds 5 bonus points.</p>
          <p className="mt-1">Finals count ×1.6, Semi Finals and other stages ×1, Qualifiers ×0.4.</p>
          {list === "global" && <p className="mt-1">Only major international tournaments count here: PMGC, PMWC, PMGO and BMIC.</p>}
          <p className="mt-1">A team needs {minMatches} matches to get a rank.</p>
        </section>
      )}
    </>
  );
}

// The backend has the points too (services/majorRanking.js); this is only the explanation.
const PLACE_POINTS = [35, 29, 24, 20, 17, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1];

function MajorRules({ majors }) {
  return (
    <section className="mt-5 rounded-card border border-line bg-white px-5 py-4 text-[13px] text-muted sm:px-6">
      <h2 className="mb-2 text-sm font-bold text-ink">How the ranking works</h2>
      <p>
        Rank Score = points for the final place in the Grand Finals of {majors.slice(0, -1).join(", ")} and {majors.at(-1)}{" "}
        in one year. A team that did not reach a Grand Final gets 0 for it.
      </p>
      <ul className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {PLACE_POINTS.map((points, i) => (
          <li key={points} className="rounded-lg bg-page px-2 py-1.5 text-center">
            #{i + 1} <span className="font-bold text-ink">{points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">Same score: the team with the better best place is higher. This is ArenaBuzz&apos;s own ranking.</p>
    </section>
  );
}
