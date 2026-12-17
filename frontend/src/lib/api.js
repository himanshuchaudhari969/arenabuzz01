// The frontend talks only to our own backend, always through this file.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function apiGet(path) {
  const res = await fetch(`${API_URL}/api${path}`);
  if (!res.ok) {
    throw new Error(`GET ${path} failed with status ${res.status}`);
  }
  return res.json();
}
