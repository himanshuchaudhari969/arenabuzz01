// One write at a time per match. The admin panel and the YouTube adapter can both write
// to a live match at the same moment; without this, two checks could both pass and save
// an impossible state (for example a knock landing after the kill of the same player).
// Works because the backend runs as one server process.

const queues = new Map(); // matchId → promise of the last write in line

export function withMatchLock(matchId, fn) {
  const key = String(matchId);
  const previous = queues.get(key) ?? Promise.resolve();
  const run = previous.then(fn, fn);
  const done = run.catch(() => {});
  queues.set(key, done);
  done.then(() => {
    if (queues.get(key) === done) queues.delete(key);
  });
  return run;
}
