// Shared helpers for the secret player-rating API (D1 binding: DB).
export const VOTE_DAYS = 3, MIN_VOTERS = 2;
export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
// Malaysia time (UTC+8), as YYYY-MM-DD
export const myToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
export const closesOn = d => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + VOTE_DAYS); return x.toISOString().slice(0, 10); };
// match keys look like "2026-12-04|travers homies fc"
export const matchDate = mk => { const m = /^(\d{4}-\d{2}-\d{2})\|/.exec(mk || ""); return m ? m[1] : null; };
export const isOpen = mk => { const d = matchDate(mk), t = myToday(); return !!d && d <= t && t <= closesOn(d); };
