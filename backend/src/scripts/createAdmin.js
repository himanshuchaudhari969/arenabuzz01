import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { PASSWORD_HASH_COST } from "../services/authService.js";
import { setEnvValues } from "./envFile.js";
import { askHidden } from "./hiddenInput.js";

// Asks for the admin username and password and saves them in backend/.env.
// The password is stored only as a bcrypt hash. Run: npm run create-admin

const ENV_PATH = fileURLToPath(new URL("../../.env", import.meta.url));
const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,30}$/;
const MIN_PASSWORD_LENGTH = 8;

async function askVisible(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

async function main() {
  if (!process.stdin.isTTY) {
    throw new Error("Run this in a terminal: npm run create-admin");
  }

  const username = (await askVisible("Admin username: ")).trim();
  if (!USERNAME_PATTERN.test(username)) {
    throw new Error("Username: 3 to 30 letters, numbers, dots, dashes or underscores");
  }
  const password = await askHidden("Password (not shown while typing): ");
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if ((await askHidden("Type the password again: ")) !== password) {
    throw new Error("The two passwords are different");
  }

  const envText = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  const updated = setEnvValues(envText, {
    ADMIN_USERNAME: username,
    // Single quotes, because the hash contains $ signs.
    ADMIN_PASSWORD_HASH: `'${bcrypt.hashSync(password, PASSWORD_HASH_COST)}'`,
    // A new secret also logs out every old session.
    JWT_SECRET: crypto.randomBytes(48).toString("hex"),
  });
  fs.writeFileSync(ENV_PATH, updated);

  console.log("\nAdmin saved in backend/.env");
  console.log("Restart the backend to use it: Ctrl+C, then npm run dev");
}

main().catch((error) => {
  console.error(`\nAdmin not saved: ${error.message}`);
  process.exitCode = 1;
});
