// Rules for managing tournaments and their matches. Pure functions, no database:
// the admin services load the data, ask these functions, then save.

const ids = (list) => (list ?? []).map(String);
const hasItems = (list) => Array.isArray(list) && list.length > 0;

// The teams of a stage: its own list, or all the tournament's teams when the list is empty.
export function stageTeamIds(stage, tournament) {
  return hasItems(stage?.teamIds) ? stage.teamIds : tournament.teamIds;
}

// The teams to show in a stage's points table. A stage with no list of its own and no matches yet is
// still open when another stage does have a list (e.g. the finals, before anyone has qualified): no teams.
export function announcedTeamIds(stage, tournament, { hasMatches }) {
  const isOpen = !hasItems(stage.teamIds) && !hasMatches && tournament.stages.some((s) => hasItems(s.teamIds));
  return isOpen ? [] : stageTeamIds(stage, tournament);
}

// The teams that play a match: the match's own list, else the stage's, else the tournament's.
export function resolveMatchTeamIds({ match, stage, tournament }) {
  return hasItems(match?.teamIds) ? match.teamIds : stageTeamIds(stage, tournament);
}

// teams: [{ _id, name, starterCount }]. Returns why the match cannot start, or null.
export function checkStartable({ teams }) {
  if (teams.length < 2) return "A match needs at least 2 teams";
  const empty = teams.find((team) => team.starterCount === 0);
  if (empty) {
    return `${empty.name} has no players who are not Substitutes. Add players or remove the team from this match.`;
  }
  return null;
}

// A team that has played (in a stage, or anywhere in the tournament) cannot leave that list.
export function teamRemovalBlock({ before, after, playedIds, teamNames, where }) {
  const kept = new Set(ids(after));
  const played = new Set(ids(playedIds));
  const removedPlayer = ids(before).find((id) => !kept.has(id) && played.has(id));
  if (!removedPlayer) return null;
  return `${teamNames.get(removedPlayer) ?? "A team"} has played in ${where}, so it cannot be removed`;
}

// Positions points already given used this table, so it cannot change after a match started.
export function pointsTableChange({ current, next, started }) {
  if (next === undefined || !started) return null;
  const same = next.length === current.length && next.every((points, i) => points === current[i]);
  return same ? null : "The points table is locked because a match has started";
}

// Days of one stage in their new order; { _id } keeps a day, no _id adds one.
function dayChanges({ stageName, current, next, dayIdsWithMatches }) {
  const currentIds = new Set(current.map((day) => String(day._id)));
  const unknown = next.find((day) => day._id && !currentIds.has(String(day._id)));
  if (unknown) return { error: `Unknown day ${unknown._id}` };

  const names = next.map((day) => day.name.trim());
  const repeated = names.find((name, i) => names.findIndex((n) => n.toLowerCase() === name.toLowerCase()) !== i);
  if (repeated) return { error: `Day name "${repeated}" is used twice in ${stageName}` };

  const keptIds = new Set(ids(next.filter((day) => day._id).map((day) => day._id)));
  const withMatches = new Set(ids(dayIdsWithMatches));
  const removed = current.find((day) => !keptIds.has(String(day._id)) && withMatches.has(String(day._id)));
  if (removed) return { error: `${stageName} ${removed.name} has matches, so it cannot be deleted` };

  return {
    days: next.map((day, i) => ({ ...(day._id ? { _id: day._id } : {}), name: names[i], order: i + 1 })),
  };
}

// A match's day must be one of its stage's days. Returns the problem, or null.
export function dayProblem(stage, dayId) {
  const days = stage.days ?? [];
  if (!dayId) return days.length > 0 ? `Choose a day of ${stage.name}` : null;
  return days.some((day) => String(day._id) === String(dayId)) ? null : `That day is not in ${stage.name}`;
}

// next: the stages in their new order; { _id } keeps a stage, no _id adds one.
// A stage sent without `days` or `championRush` keeps what it has.
export function stageChanges({ current, next, stageIdsWithMatches, dayIdsWithMatches = [] }) {
  const currentById = new Map(current.map((stage) => [String(stage._id), stage]));
  const unknown = next.find((stage) => stage._id && !currentById.has(String(stage._id)));
  if (unknown) return { error: `Unknown stage ${unknown._id}` };

  const seen = new Set();
  for (const stage of next) {
    const key = stage.name.trim().toLowerCase();
    if (seen.has(key)) return { error: `Stage name "${stage.name.trim()}" is used twice` };
    seen.add(key);
  }

  const keptIds = new Set(next.filter((stage) => stage._id).map((stage) => String(stage._id)));
  const withMatches = new Set(ids(stageIdsWithMatches));
  const removed = current.find((stage) => !keptIds.has(String(stage._id)) && withMatches.has(String(stage._id)));
  if (removed) return { error: `${removed.name} has matches, so it cannot be deleted` };

  const stages = [];
  for (const [i, stage] of next.entries()) {
    const name = stage.name.trim();
    const row = { ...(stage._id ? { _id: stage._id } : {}), name, order: i + 1 };
    if (stage.championRush !== undefined) row.championRush = stage.championRush;
    if (stage.days) {
      const currentDays = currentById.get(String(stage._id))?.days ?? [];
      const result = dayChanges({ stageName: name, current: currentDays, next: stage.days, dayIdsWithMatches });
      if (result.error) return result;
      row.days = result.days;
    }
    stages.push(row);
  }
  return { stages };
}

// Rows for "schedule many matches": numbers in a row, a fixed gap, maps taken in turn.
export function buildSchedule({ count, firstNumber, firstStart, gapMinutes, maps }) {
  return Array.from({ length: count }, (_, i) => ({
    number: firstNumber + i,
    startTime: new Date(firstStart.getTime() + i * gapMinutes * 60_000),
    map: maps[i % maps.length],
  }));
}

export function numberClashes(existing, wanted) {
  const taken = new Set(existing);
  return wanted.filter((number) => taken.has(number));
}

// The champion team's achievements, with this tournament's title added only once.
export function withChampionAchievement(achievements, { event, date }) {
  const list = achievements ?? [];
  if (list.some((a) => a.place === "Champion" && a.event === event)) return list;
  return [...list, { place: "Champion", event, date }];
}

// Deleting a tournament that was played also deletes its results, so the admin must type its name.
export function deleteProblem({ name, started, confirmName }) {
  if (!started || confirmName?.trim() === name) return null;
  return `${name} has played matches. Type its name to delete it with all its results.`;
}

// Undoes withChampionAchievement when the tournament is deleted.
export function withoutChampionAchievement(achievements, { event }) {
  return (achievements ?? []).filter((a) => !(a.place === "Champion" && a.event === event));
}
