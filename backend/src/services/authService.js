import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { HttpError } from "../utils/http.js";

// There is one admin. Their username, password hash and token secret come from .env.

export const PASSWORD_HASH_COST = 12;
const TOKEN_LIFETIME = "12h";

let dummyHash;

export function isAdminConfigured(admin) {
  return Boolean(admin?.username && admin.passwordHash && admin.jwtSecret);
}

export const isAdminPassword = (admin, password) => bcrypt.compare(password, admin.passwordHash);

// twoStep = services/twoStepService.js. Gives { token }, or { needsCode: true } when only the code is missing.
export async function login(admin, twoStep, { username, password, code }) {
  const isRightUser = username === admin.username;
  // Check a password even for a wrong username, so both take the same time.
  dummyHash ??= bcrypt.hashSync("not-the-password", PASSWORD_HASH_COST);
  const isRightPassword = await bcrypt.compare(
    password,
    isRightUser ? admin.passwordHash : dummyHash,
  );
  if (!isRightUser || !isRightPassword) {
    throw new HttpError(401, "Wrong username or password");
  }
  if (!(await twoStep.allowsLogin(code))) return { needsCode: true };
  const token = jwt.sign({ role: "admin" }, admin.jwtSecret, {
    subject: admin.username,
    expiresIn: TOKEN_LIFETIME,
    algorithm: "HS256",
  });
  return { token, username: admin.username };
}

export function verifyToken(admin, token) {
  try {
    const payload = jwt.verify(token, admin.jwtSecret, { algorithms: ["HS256"] });
    if (payload.role === "admin" && payload.sub === admin.username) return payload;
  } catch {
    // Expired or changed token. Handled below.
  }
  throw new HttpError(401, "Please log in again");
}
