// Adds a whole finished tournament from one data file (see backend/data/): teams with squads,
// stages, every match with its result, and the champion. It only calls the admin API, so every
// rule of the admin panel applies. No Node code here: it also runs in the browser.
// Safe to run again: teams, the tournament and finished matches that exist are skipped. A finished
// match is saved again only when its map was corrected in the file.
//
//   request(path, { method, body }) → the JSON answer; throws on an error answer.
//   log(text) → progress.
export async function importTournament({ request, data, log = () => {} }) {
  const post = (path, body) => request(path, { method: "POST", body });
  const query = `game=${data.game}`;

  // Teams
  const existingTeams = new Map((await request(`/teams?${query}`)).teams.map((team) => [team.name, team._id]));
  const teamIds = new Map(); // code → _id
  for (const { code, name, country, players } of data.teams) {
    const id =
      existingTeams.get(name) ??
      (await post("/admin/teams", { game: data.game, name, shortName: code, country, players }))._id;
    teamIds.set(code, id);
  }
  log(`Teams: ${teamIds.size}`);

  // Tournament and its stages
  const { tournaments } = await request(`/tournaments?${query}`);
  const { _id: id } =
    tournaments.find((t) => t.name === data.name) ??
    (await post("/admin/tournaments", {
      game: data.game,
      name: data.name,
      startDate: data.startDate,
      endDate: data.endDate,
      prizePool: data.prizePool,
      pointsTable: data.pointsTable,
      stages: data.stages.map(({ name, days, championRush = null }) => ({
        name,
        days: days.map((day) => ({ name: day })),
        championRush,
      })),
    }));
  let state = await request(`/admin/tournaments/${id}`);
  const stageOf = (name) => state.tournament.stages.find((stage) => stage.name === name);

  // Teams of each stage: everyone who has a result in it
  const codesOf = (stageName) => {
    const sessions = data.sessions.filter((session) => session.stage === stageName);
    return [...new Set(sessions.flatMap((s) => s.matches.flatMap((match) => Object.keys(match.results))))];
  };
  await request(`/admin/tournaments/${id}/teams`, {
    method: "PUT",
    body: {
      teamIds: [...teamIds.values()],
      stages: data.stages.map(({ name }) => ({
        stageId: stageOf(name)._id,
        teamIds: codesOf(name).map((code) => teamIds.get(code)),
      })),
    },
  });

  // Matches: numbers run on through a stage
  const nextNumber = new Map();
  let done = 0;
  for (const session of data.sessions) {
    const stage = stageOf(session.stage);
    const dayId = stage.days.find((day) => day.name === session.day)?._id ?? null;
    const first = nextNumber.get(session.stage) ?? 1;
    nextNumber.set(session.stage, first + session.matches.length);

    const inStage = (match) => match.stageId === stage._id && match.number >= first;
    let saved = state.matches.filter((match) => inStage(match) && match.number < first + session.matches.length);
    if (saved.length === 0) {
      ({ matches: saved } = await post(`/admin/tournaments/${id}/matches`, {
        stageId: stage._id,
        dayId,
        count: session.matches.length,
        firstNumber: first,
        firstStart: session.matches[0].startTime,
        gapMinutes: 30, // the real start times are saved with the results
        maps: session.matches.map((match) => match.map),
      }));
    }
    const stageSize = codesOf(session.stage).length;
    for (const [index, match] of session.matches.entries()) {
      const row = saved.find((m) => m.number === first + index);
      if (row.status !== "finished" || row.map !== match.map) {
        const codes = Object.keys(match.results);
        if (row.status === "upcoming" && codes.length < stageSize) {
          const list = codes.map((code) => teamIds.get(code));
          await request(`/admin/matches/${row._id}/schedule`, { method: "PATCH", body: { teamIds: list } });
        }
        await request(`/admin/matches/${row._id}/final-result`, {
          method: "PUT",
          body: {
            startTime: match.startTime,
            map: match.map,
            teams: codes.map((code) => {
              const [placement, finishPts, penaltyPts = 0] = match.results[code];
              return { teamId: teamIds.get(code), placement, finishPts, penaltyPts };
            }),
          },
        });
      }
      done += 1;
      log(`Matches: ${done}`);
    }
  }

  state = await request(`/admin/tournaments/${id}`);
  if (state.tournament.status !== "completed") {
    await post(`/admin/tournaments/${id}/complete`, { championTeamId: teamIds.get(data.champion) });
  }
  log("Done");
  return id;
}
