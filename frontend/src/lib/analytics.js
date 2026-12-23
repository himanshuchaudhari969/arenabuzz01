// Vercel Web Analytics counts visitors. Admin panel visits are the ArenaBuzz team's own,
// so they are dropped before they are sent. Returning null drops an event.
export function keepAnalyticsEvent(event) {
  const path = new URL(event.url).pathname;
  return path === "/admin" || path.startsWith("/admin/") ? null : event;
}
