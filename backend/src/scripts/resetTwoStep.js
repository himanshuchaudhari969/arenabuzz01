import { createInterface } from "node:readline/promises";
import { config } from "../config.js";
import { connectDB, disconnectDB } from "../db.js";
import { twoStepStore } from "../services/twoStepStore.js";

// For a lost phone without backup codes: turns two-step login off in the database of MONGODB_URI.
// The password alone logs in after that; turn it on again at /admin/security.  npm run reset-two-step
async function reset() {
  await connectDB(config);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Turn off two-step login for the admin? Type yes: ");
  rl.close();
  if (answer.trim().toLowerCase() !== "yes") throw new Error("Nothing was changed.");
  await twoStepStore.disable();
  console.log("Two-step login is off. Log in with your password and turn it on again at /admin/security.");
}

reset()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
