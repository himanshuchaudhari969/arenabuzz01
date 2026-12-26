import { readFile } from "node:fs/promises";
import "dotenv/config";
import { importTournament } from "../import/importTournament.js";
import { askHidden } from "./hiddenInput.js";

// Adds a finished tournament from a data file, through the admin API (asks for the admin password).
//   npm run import:tournament -- data/ffws-global-finals-2026.json
// The backend is ADAPTER_API_URL from .env, or http://localhost:5000.
async function run() {
  const [file, username = process.env.ADMIN_USERNAME] = process.argv.slice(2);
  if (!file) throw new Error("Give a data file, e.g. data/ffws-global-finals-2026.json");
  const data = JSON.parse(await readFile(file, "utf8"));
  const base = (process.env.ADAPTER_API_URL || "http://localhost:5000").replace(/\/$/, "");

  let token = null;
  async function request(path, { method = "GET", body } = {}) {
    const res = await fetch(`${base}/api${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const answer = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${answer.error ?? "error"}`);
    return answer;
  }

  const password = await askHidden(`Password of ${username} on ${base}: `);
  const login = (code) => request("/admin/login", { method: "POST", body: { username, password, code } });
  let answer = await login();
  // Two-step login is on.
  if (answer.needsCode) answer = await login(await askHidden("6-digit code from your phone app: "));
  token = answer.token;
  await importTournament({ request, data, log: console.log });
}

run().catch((error) => {
  console.error(`Import failed: ${error.message}`);
  process.exitCode = 1;
});
