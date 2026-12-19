import mongoose from "mongoose";
import { buildContent } from "./buildContent.js";
import { devices, games, hometowns, roles } from "./data.js";
import { createRandom, simulateMatch } from "./simulateMatch.js";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const MATCH_GAP = 45 * MINUTE;
const LIVE_MATCH_AGE = 24 * MINUTE;

const newId = () => new mongoose.Types.ObjectId();

// Builds all sample documents in memory. Dates are relative to `now`.
export function buildSeed(now = new Date()) {
  const random = createRandom(2026);
  const docs = {
    games: [],
    teams: [],
    players: [],
    tournaments: [],
    matches: [],
    teamStats: [],
    playerStats: [],
    killEvents: [],
  };
  for (const game of games) addGame(docs, game, now, random);
  Object.assign(docs, buildContent({ games: docs.games, tournaments: docs.tournaments, now }));
  return docs;
}

function addGame(docs, game, now, random) {
  const gameId = newId();
  const daysFromNow = (days) => new Date(now.getTime() + days * DAY);
  docs.games.push({ _id: gameId, code: game.code, name: game.name });

  const squads = addTeams(docs, game, gameId, daysFromNow);
  const teamIds = squads.map((squad) => squad.teamId);
  const shared = { gameId, teamIds, pointsTable: game.pointsTable };

  const [league, semis, finals] = ["League Stage", "Semi Finals", "Grand Finals"].map(
    (name, index) => ({ _id: newId(), name, order: index + 1 }),
  );
  const main = {
    ...shared,
    _id: newId(),
    name: game.mainTournament,
    status: "ongoing",
    startDate: daysFromNow(-9),
    endDate: daysFromNow(2),
    stages: [league, semis, finals],
  };
  const upcomingStage = { _id: newId(), name: "Grand Finals", order: 1 };
  const upcoming = {
    ...shared,
    _id: newId(),
    name: game.upcomingTournament,
    status: "upcoming",
    startDate: daysFromNow(3),
    endDate: daysFromNow(5),
    stages: [upcomingStage],
  };
  const completed = {
    ...shared,
    _id: newId(),
    name: game.completedTournament,
    status: "completed",
    startDate: daysFromNow(-30),
    endDate: daysFromNow(-20),
    stages: [{ _id: newId(), name: "Grand Finals", order: 1 }],
    championTeamId: teamIds[0],
  };
  docs.tournaments.push(main, upcoming, completed);

  const addStageMatches = ({ tournament, stage, count, firstStart, firstNumber = 1, status }) => {
    for (let i = 0; i < count; i += 1) {
      const number = firstNumber + i;
      addMatch(docs, {
        tournament,
        stage,
        number,
        status,
        map: game.maps[(number - 1) % game.maps.length],
        startTime: new Date(firstStart.getTime() + i * MATCH_GAP),
        squads,
        random,
      });
    }
  };

  const liveStart = new Date(now.getTime() - LIVE_MATCH_AGE);
  const fromLive = (gaps) => new Date(liveStart.getTime() + gaps * MATCH_GAP);
  const finalsDayOne = new Date(fromLive(-4).getTime() - DAY);

  const inMain = { tournament: main };
  addStageMatches({ ...inMain, stage: league, count: 4, firstStart: daysFromNow(-9), status: "finished" });
  addStageMatches({ ...inMain, stage: semis, count: 4, firstStart: daysFromNow(-5), status: "finished" });
  addStageMatches({ ...inMain, stage: finals, count: 4, firstStart: finalsDayOne, status: "finished" });
  addStageMatches({ ...inMain, stage: finals, count: 4, firstNumber: 5, firstStart: fromLive(-4), status: "finished" });
  addStageMatches({ ...inMain, stage: finals, count: 1, firstNumber: 9, firstStart: liveStart, status: "live" });
  addStageMatches({ ...inMain, stage: finals, count: 3, firstNumber: 10, firstStart: fromLive(1), status: "upcoming" });
  addStageMatches({
    tournament: upcoming,
    stage: upcomingStage,
    count: 3,
    firstStart: upcoming.startDate,
    status: "upcoming",
  });
}

function addTeams(docs, game, gameId, daysFromNow) {
  const teamIds = game.teams.map(() => newId());

  return game.teams.map(([name, shortName, igns], teamIndex) => {
    const teamId = teamIds[teamIndex];
    docs.teams.push({
      _id: teamId,
      gameId,
      name,
      shortName,
      foundedYear: 2020 + (teamIndex % 4),
      achievements:
        teamIndex === 0
          ? [{ place: "Champion", event: game.completedTournament, date: daysFromNow(-20) }]
          : [],
    });

    const playerIds = igns.map((ign, slot) => {
      const playerId = newId();
      const sample = teamIndex * igns.length + slot;
      const role = roles[slot];
      const proDebut = new Date(Date.UTC(2022, sample % 12, 1));
      const joinedTeam = new Date(Date.UTC(2024, sample % 12, 1));
      const previousTeamId = teamIds[(teamIndex + 1) % teamIds.length];

      docs.players.push({
        _id: playerId,
        gameId,
        teamId,
        ign,
        realName: `Sample Player ${sample + 1}`,
        role,
        dateOfBirth: new Date(Date.UTC(2000 + (sample % 5), sample % 12, 1 + (sample % 28))),
        hometown: hometowns[sample % hometowns.length],
        device: devices[sample % devices.length],
        proDebut,
        careerHistory: [
          { teamId, role, from: joinedTeam },
          { teamId: previousTeamId, role, from: proDebut, to: joinedTeam },
        ],
      });
      return playerId;
    });

    return { teamId, playerIds };
  });
}

function addMatch(docs, { tournament, stage, number, map, status, startTime, squads, random }) {
  const matchId = newId();
  const source = "admin";
  const match = {
    _id: matchId,
    tournamentId: tournament._id,
    stageId: stage._id,
    number,
    map,
    status,
    startTime,
    source,
  };
  docs.matches.push(match);
  if (status === "upcoming") return;

  const isLive = status === "live";
  const result = simulateMatch({
    squads,
    pointsTable: tournament.pointsTable,
    random,
    stopAtTeams: isLive ? 6 : 1,
    lastKillTime: (isLive ? 23 : 29) * 60,
  });

  match.zonePhase = isLive ? 6 : 9;
  match.mvpPlayerId = result.mvpPlayerId;
  match.actionSeq = result.actionSeq;

  const addTo = (list, rows) => rows.forEach((row) => list.push({ ...row, matchId, source }));
  addTo(docs.teamStats, result.teamStats);
  addTo(docs.playerStats, result.playerStats);
  addTo(docs.killEvents, result.killEvents);
}
