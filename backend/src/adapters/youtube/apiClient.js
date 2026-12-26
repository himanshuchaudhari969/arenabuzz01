// Talks to our own backend, the same way the admin panel does.
// Writes go through the backend (not straight to the database), so Socket.io
// tells every viewer about them, exactly like an admin click.

const SOURCE = "api";

export class ConflictError extends Error {}

export function createApiClient(baseUrl) {
  let token = null;

  async function call(path, { method = "GET", body } = {}) {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409) throw new ConflictError(data.error ?? "Conflict");
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${data.error ?? "error"}`);
    return data;
  }

  return {
    // askCode is called only when two-step login is on.
    async login(username, password, askCode) {
      const send = (code) => call("/admin/login", { method: "POST", body: { username, password, code } });
      let answer = await send();
      if (answer.needsCode) answer = await send(await askCode());
      token = answer.token;
    },
    // { match, feed }
    getState: (matchId) => call(`/admin/matches/${matchId}`),
    recordKill: (matchId, { killerId, victimId }) =>
      call(`/admin/matches/${matchId}/kills`, {
        method: "POST",
        body: { killerId, victimId, source: SOURCE },
      }),
    setPlacement: (matchId, { teamId, placement }) =>
      call(`/admin/matches/${matchId}/placements`, {
        method: "POST",
        body: { teamId, placement, source: SOURCE },
      }),
  };
}
