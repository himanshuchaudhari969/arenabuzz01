"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { FormError, primaryButton, secondaryButton } from "./FormField";

const LIST_NAMES = { BGMI: { india: "BGMI Ranking", global: "PUBG Global Ranking" }, FREE_FIRE: { india: "Free Fire Ranking" } };

// "Is this the Harsh from the player ranking?" for players whose name fits a ranking row that has no
// player on the site yet. Yes adds their matches to that row. Shows nothing when there is nothing to ask.
// playerIds: only these players (a team or player page). list: only this ranking (the rankings page).
export default function RankingQuestions({ game, list, playerIds, onAnswer }) {
  const { token, request } = useAdminApi();
  const [questions, setQuestions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    // Not worth an error on a team page: the question is asked again next time.
    request(`/admin/ranking-questions?game=${game}`).then(
      (data) => !cancelled && setQuestions(data.questions),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [token, request, game]);

  async function answer({ list: questionList, name, player }, same) {
    setBusy(true);
    setError(null);
    try {
      await request("/admin/ranking-questions", {
        method: "POST",
        body: { game, list: questionList, name, playerId: player._id, same },
      });
      setQuestions((await request(`/admin/ranking-questions?game=${game}`)).questions);
      onAnswer?.();
    } catch (answerError) {
      setError(answerError.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = questions.filter((q) => (!list || q.list === list) && (!playerIds || playerIds.includes(q.player._id)));
  if (shown.length === 0) return <FormError message={error} />;

  return (
    <section className="rounded-card border border-brand bg-white p-5">
      <h2 className="font-bold">Same player as in the ranking?</h2>
      <p className="mb-3 text-sm text-muted">Yes adds the player&apos;s matches on ArenaBuzz to their ranking numbers.</p>
      <ul>
        {shown.map((q) => (
          <li key={`${q.list}-${q.name}-${q.player._id}`} className="flex flex-wrap items-center gap-2 border-t border-line-soft py-3">
            <p className="basis-full text-sm sm:flex-1 sm:basis-0">
              Is <b>{q.player.ign}</b> ({q.player.team ?? "Free agent"}) the <b>{q.name}</b> of the {LIST_NAMES[game][q.list]}?
              <span className="block text-xs text-muted">
                In the ranking: {q.matches} matches, {q.finishes} finishes
              </span>
            </p>
            <button type="button" disabled={busy} onClick={() => answer(q, true)} aria-label={`Yes, ${q.player.ign} is ${q.name}`} className={primaryButton}>
              Yes
            </button>
            <button type="button" disabled={busy} onClick={() => answer(q, false)} aria-label={`No, ${q.player.ign} is not ${q.name}`} className={secondaryButton}>
              No
            </button>
          </li>
        ))}
      </ul>
      <FormError message={error} />
    </section>
  );
}
