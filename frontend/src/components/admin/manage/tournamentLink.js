// The tournament <select> of the news/video form. A story must never lose its
// tournament by accident (for example when the tournament list failed to load).

// What to send as tournamentId. selected: the select's value ("" = None).
// On an edit an unchanged choice sends nothing (undefined), so the backend keeps the link.
export function tournamentLinkToSend(selected, savedId, isEdit) {
  const chosen = selected || null;
  if (isEdit && chosen === (savedId ?? null)) return undefined;
  return chosen;
}

// True when the saved tournament is not in the list (still loading, or the list failed),
// so the select needs its own option to keep showing it.
export function needsSavedOption(tournaments, savedId) {
  if (!savedId) return false;
  return !tournaments?.some((t) => t._id === savedId);
}
