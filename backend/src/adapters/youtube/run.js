import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { askHidden } from "../../scripts/hiddenInput.js";
import { ConflictError, createApiClient } from "./apiClient.js";
import { captureFrame, getStreamUrl, parseCrop } from "./frames.js";
import { parseKillFeed, rosterFromMatch } from "./killFeed.js";
import { createReader } from "./ocr.js";
import { placementsToSet } from "./placements.js";

// YouTube live stream → kill feed text → kills and placements on our backend.
// How to use it: see ADAPTER.md in the backend folder.

const HELP = `
Usage:
  npm run adapter -- --match <matchId> --url <youtube link> --crop x,y,w,h
Options:
  --match     Match id (from the admin panel address: /admin/matches/<id>)
  --url       YouTube live stream link
  --crop      Kill feed box in the 720p video: x,y,width,height
  --every     Seconds between pictures (default 2)
  --snapshot  Save one full picture as adapter-snapshot.png and stop (to find --crop)
  --image     Read a saved picture instead of the stream (for testing)
  --dry-run   Only print what it reads; save nothing
  --api       Backend address (default: ADAPTER_API_URL in .env, else http://localhost:5000)
`;

const { values: args } = parseArgs({
  options: {
    match: { type: "string" },
    url: { type: "string" },
    crop: { type: "string" },
    every: { type: "string", default: "2" },
    snapshot: { type: "boolean", default: false },
    image: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    api: { type: "string" },
    help: { type: "boolean", default: false },
  },
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const time = () => new Date().toLocaleTimeString();
const log = (text) => console.log(`[${time()}] ${text}`);

async function snapshot() {
  if (!args.url) throw new Error("--snapshot needs --url");
  const picture = await captureFrame(await getStreamUrl(args.url));
  await writeFile("adapter-snapshot.png", picture);
  console.log("Saved adapter-snapshot.png. Open it in Paint to find the kill feed box (see ADAPTER.md).");
}

async function login(api) {
  const username = process.env.ADMIN_USERNAME;
  if (!username) throw new Error("ADMIN_USERNAME is missing in backend/.env");
  const password = await askHidden(`Admin password for ${username}: `);
  await api.login(username, password, () => askHidden("6-digit code from your phone app: "));
}

// Saves kills, then any placements they cause. Returns the newest state.
async function save(api, matchId, state, kills, dryRun) {
  let current = state;
  const ign = new Map(rosterFromMatch(current.match).map((p) => [p.playerId, p.ign]));
  for (const kill of kills) {
    const text = `${ign.get(kill.killerId)} → ${ign.get(kill.victimId)}`;
    if (dryRun) {
      log(`KILL (dry run) ${text}`);
      continue;
    }
    try {
      current = await api.recordKill(matchId, kill);
      log(`KILL ${text}`);
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      log(`skipped ${text}: ${error.message}`);
    }
  }
  if (dryRun) return current;

  for (const place of placementsToSet(current.match)) {
    try {
      current = await api.setPlacement(matchId, place);
      const team = current.match.table.find((row) => String(row.team._id) === place.teamId);
      log(`PLACEMENT ${team?.team.name ?? place.teamId} #${place.placement}`);
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      log(`skipped placement: ${error.message}`);
    }
  }
  return current;
}

async function main() {
  if (args.help) return console.log(HELP);
  if (args.snapshot) return snapshot();
  if (!args.match || (!args.url && !args.image)) {
    console.log(HELP);
    throw new Error("--match and --url (or --image) are needed");
  }

  const matchId = args.match;
  const crop = parseCrop(args.crop);
  const everyMs = Math.max(1, Number(args.every) || 2) * 1000;
  const dryRun = args["dry-run"] || Boolean(args.image);
  const api = createApiClient(args.api || process.env.ADAPTER_API_URL || "http://localhost:5000");

  await login(api);
  let state = await api.getState(matchId);
  if (state.match.status !== "live") {
    throw new Error(`Match is "${state.match.status}". Press Start in the admin panel first.`);
  }
  log(`Connected. ${state.match.totalPlayers} players, ${state.match.totalTeams} teams.`);

  const reader = await createReader();
  const shownUnsure = new Set();

  const readOnce = async (picture) => {
    const lines = await reader.readLines(picture);
    state = await api.getState(matchId); // fresh: the admin may have changed something
    const { kills, unsure } = parseKillFeed(lines, rosterFromMatch(state.match));
    for (const line of unsure) {
      if (shownUnsure.has(line)) continue;
      shownUnsure.add(line);
      log(`CHECK BY HAND: "${line}"`);
    }
    state = await save(api, matchId, state, kills, dryRun);
  };

  if (args.image) {
    log("Read lines:");
    (await reader.readLines(await readFile(args.image))).forEach((line) => console.log(`  ${line}`));
    await readOnce(await readFile(args.image));
    await reader.close();
    return;
  }

  let streamUrl = await getStreamUrl(args.url);
  log(`Watching the stream every ${everyMs / 1000}s${dryRun ? " (dry run)" : ""}. Ctrl+C to stop.`);
  let failures = 0;
  while (state.match.status === "live") {
    const started = Date.now();
    try {
      await readOnce(await captureFrame(streamUrl, crop));
      failures = 0;
    } catch (error) {
      failures += 1;
      log(`problem: ${error.message}`);
      if (failures % 3 === 0) {
        log("Getting a fresh stream address...");
        streamUrl = await getStreamUrl(args.url).catch(() => streamUrl);
      }
    }
    await sleep(Math.max(0, everyMs - (Date.now() - started)));
  }
  log("Match is no longer live. Stopping.");
  await reader.close();
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
