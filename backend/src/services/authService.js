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

export async function login(admin, { username, password }) {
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
  return jwt.sign({ role: "admin" }, admin.jwtSecret, {
    subject: admin.username,
    expiresIn: TOKEN_LIFETIME,
    algorithm: "HS256",
  });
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
