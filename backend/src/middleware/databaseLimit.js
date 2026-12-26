import { rateLimit } from "express-rate-limit";

// Slows down one address that floods the public API. Used after the response cache, so only requests that
// really reach the database count. The limit is high on purpose: the website's own server asks for the
// pages of many visitors from a few shared addresses, and a live match empties the cache at every kill.
export function createDatabaseLimit({ perMinute = 3000 } = {}) {
  return rateLimit({
    windowMs: 60_000,
    limit: perMinute,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({ error: "Too many requests. Try again in a minute." });
    },
  });
}
