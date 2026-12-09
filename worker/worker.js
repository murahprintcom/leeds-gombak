import FILES from "./assets.js";
import { json, isOpen, MIN_VOTERS } from "./lib.js";
const bin = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const cache = {};
function serve(path) {
  const f = FILES[path] || FILES["/index.html"];
  const body = (cache[path] ||= bin(f.b));
  const h = { "content-type": f.t };
  h["cache-control"] = (path === "/sw.js" || f.t.startsWith("text/html")) ? "no-cache" : "public, max-age=3600";
  return new Response(body, { headers: h });
}
async function ratings(env) {
  const { results: counts } = await env.DB.prepare("SELECT match, COUNT(DISTINCT voter) AS voters FROM votes2 GROUP BY match").all();
  const out = {};
  for (const c of counts) out[c.match] = { voters: c.voters, players: {} };
  const { results: avgs } = await env.DB.prepare("SELECT match, player, AVG(score) AS avg, COUNT(*) AS n FROM votes2 GROUP BY match, player").all();
  for (const a of avgs) {   // averages only after voting closes and with enough voters
    const m = out[a.match];
    if (!m || (await isOpen(a.match)) || m.voters < MIN_VOTERS) continue;
    m.players[a.player] = { avg: Math.round(a.avg * 10) / 10, n: a.n };
  }
  return json({ matches: out });
}
const ok = s => typeof s === "string" && s.length > 0 && s.length <= 80;
async function vote(request, env) {
  let b; try { b = await request.json(); } catch { return json({ error: "bad request" }, 400); }
  const { match, voter, ratings } = b || {};
  if (!ok(match) || !ok(voter) || !ratings || typeof ratings !== "object") return json({ error: "bad request" }, 400);
  if (!(await isOpen(match))) return json({ error: "voting is closed for this match" }, 403);
  const rows = Object.entries(ratings).filter(([p, v]) => ok(p) && p !== voter && typeof v === "number" && v >= 0 && v <= 10 && Number.isInteger(v * 2));
  if (!rows.length) return json({ error: "rate at least one player" }, 400);
  if (rows.length > 30) return json({ error: "too many players" }, 400);
  const ts = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM votes2 WHERE match = ? AND voter = ?").bind(match, voter),
    ...rows.map(([p, v]) => env.DB.prepare("INSERT INTO votes2 (match, voter, player, score, ts) VALUES (?, ?, ?, ?, ?)").bind(match, voter, p, Number(v), ts)),
  ]);
  return json({ ok: true });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname === "/" ? "/index.html" : url.pathname;
    try {
      if (path === "/api/ratings" && request.method === "GET") return await ratings(env);
      if (path === "/api/vote" && request.method === "POST") return await vote(request, env);
      if (path.startsWith("/api/")) return json({ error: "not found" }, 404);
    } catch (e) { return json({ error: "server error" }, 500); }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    return serve(path);
  }
};
