// Pure calculation of the team ranking of one game.
//
// Contribution of a stage = weight x (points + 5 x match wins)
// Score of a team         = all its contributions / its matches

const WIN_BONUS = 5;
// A team with fewer matches is listed without a rank, so one good day cannot put it on top.
export const MIN_MATCHES = 10;

// Later stages count more. Stages are free text ("Grand Finals", "Qualifiers Week 3"), so this goes by the name.
export function stageWeight(name) {
  const text = name.toLowerCase();
  if (/qualif/.test(text)) return 0.4;
  if (/semi|quarter/.test(text)) return 1;
  if (/\bfinals?\b/.test(text)) return 1.6;
  return 1;
}

export const stageContribution = ({ weight, points, wins }) => weight * (points + WIN_BONUS * wins);

// The Indian ranking adds only Indian teams' matches; the world ranking adds everyone's.
export const isIndian = (team) => (team.country ?? "").trim().toLowerCase() === "india";

// An international tournament has at least one team from outside India. foreignIds: Set of team ids.
export const isInternational = (tournament, foreignIds) =>
  tournament.teamIds.some((id) => foreignIds.has(String(id)));

const round = (value, digits) => Number(value.toFixed(digits));

/**
 * baseRows: starting numbers, [{ teamId, matches, wins, points, score }]
 * played:   one row per team and stage name of the matches on the site since then,
 *           [{ teamId, stage, matches, wins, points }]
 * teams:    team documents. A row whose team is not in the list is left out.
 *
 * Returns the ranked teams (best score first), then the teams with too few matches (rank null).
 */
export function buildRanking({ teams, baseRows, played }) {
  const rows = new Map();
  const rowOf = (teamId) => {
    const id = String(teamId);
    if (!rows.has(id)) rows.set(id, { matches: 0, wins: 0, points: 0, weighted: 0, stages: [] });
    return rows.get(id);
  };
  const add = (row, { matches, wins, points }, contribution) => {
    row.matches += matches;
    row.wins += wins;
    row.points += points;
    row.weighted += contribution;
  };

  for (const base of baseRows) add(rowOf(base.teamId), base, base.score * base.matches);
  for (const { teamId, stage, ...numbers } of played) {
    if (numbers.matches === 0) continue;
    const row = rowOf(teamId);
    const weight = stageWeight(stage);
    const contribution = stageContribution({ weight, ...numbers });
    add(row, numbers, contribution);
    row.stages.push({ name: stage, weight, ...numbers, contribution: round(contribution, 1) });
  }

  let rank = 0;
  return teams
    .filter((team) => rows.has(String(team._id)))
    .map((team) => {
      const { weighted, ...row } = rows.get(String(team._id));
      return { team, ...row, score: round(weighted / row.matches, 2), ranked: row.matches >= MIN_MATCHES };
    })
    .sort(
      (a, b) =>
        b.ranked - a.ranked || b.score - a.score || b.points - a.points || a.team.name.localeCompare(b.team.name),
    )
    .map(({ ranked, ...row }) => ({ rank: ranked ? ++rank : null, ...row }));
}
