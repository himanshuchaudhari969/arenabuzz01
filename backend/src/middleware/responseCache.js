// Keeps public GET answers in memory for up to 30 minutes, so repeat visits skip the database.
// Every write (any POST, PUT, PATCH or DELETE, e.g. an admin adding a kill) empties the memory,
// so viewers never see old data after a change; the time limit is only a safety net
// (e.g. for a script that changes the database directly).
export function createResponseCache({ ttlMs = 30 * 60_000, maxEntries = 500, now = Date.now } = {}) {
  const entries = new Map(); // url -> { body, expires }
  let version = 0; // goes up on every write

  function clear() {
    entries.clear();
    version++;
  }

  // Use on every route that can write, after its login check: empties the memory when a write starts and again when it ends,
  // so a GET answered in between is not kept either.
  function clearOnWrite(req, res, next) {
    if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
      clear();
      res.on("finish", clear);
    }
    next();
  }

  // Use only on public routes. Requests with a login token are passed through untouched.
  function middleware(req, res, next) {
    if (req.method !== "GET" || req.headers.authorization) return next();
    const key = req.originalUrl;
    const hit = entries.get(key);
    if (hit && hit.expires > now()) {
      res.set("X-Cache", "HIT");
      res.type("application/json").send(hit.body);
      return;
    }
    entries.delete(key);

    const startVersion = version;
    const json = res.json.bind(res);
    res.json = (data) => {
      if (res.statusCode === 200 && version === startVersion) {
        if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
        entries.set(key, { body: JSON.stringify(data), expires: now() + ttlMs });
      }
      res.set("X-Cache", "MISS");
      return json(data);
    };
    next();
  }

  return { middleware, clearOnWrite, clear, size: () => entries.size };
}
