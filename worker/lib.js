// Shared rules for the secret player-rating API.
// Voting opens at 00:00 on match day (Malaysia time) and closes CLOSE_HOURS after the match ends.
export const CLOSE_HOURS = 12, MIN_VOTERS = 2;
const MYT = 8 * 3600e3;
export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// "10pm – 11pm" → end of match as epoch ms. Falls back to 11pm when the time is missing or unreadable.
export function matchEnd(date, kickoff) {
  const times = [...String(kickoff || "").matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/gi)]
    .map(t => ({ h: +t[1], m: +(t[2] || 0), ap: (t[3] || "").toLowerCase() })).filter(t => t.h <= 24 && t.m < 60);
  const ap = (times.find(t => t.ap) || {}).ap || "pm";            // evening games unless the sheet says am
  const to24 = t => { const a = t.ap || ap; return a === "pm" ? (t.h % 12) + 12 : t.h % 12; };
  let endMin = 23 * 60, startMin = null;
  if (times.length) { const e = times[times.length - 1]; endMin = to24(e) * 60 + e.m; }
  if (times.length > 1) { const s = times[0]; startMin = to24(s) * 60 + s.m; }
  else if (times.length === 1) { startMin = endMin; endMin += 60; }  // only a kick-off time: assume 1 hour
  const day = Date.parse(date + "T00:00:00Z") - MYT;               // midnight Malaysia time, as UTC ms
  if (startMin !== null && endMin <= startMin) endMin += 24 * 60;   // e.g. 11pm – 12am
  return day + endMin * 60e3;
}
export const opensAt = date => Date.parse(date + "T00:00:00Z") - MYT;
export const closesAt = (date, kickoff) => matchEnd(date, kickoff) + CLOSE_HOURS * 3600e3;
export const matchDate = mk => { const m = /^(\d{4}-\d{2}-\d{2})\|/.exec(mk || ""); return m ? m[1] : null; };

// Kick-off times come from the public Google Sheet (Matches tab), cached for a few minutes.
const SHEET = "https://docs.google.com/spreadsheets/d/1N3gZr-XbGrNb1JKsF1OdyLIr1dmlG7d6jPJT8tRgb-o/gviz/tq?tqx=out:csv&headers=1&sheet=Matches";
let kickoffs = null, fetchedAt = 0;
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const isoDate = v => { const t = String(v || "").trim(); const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : t; };
export async function kickoffMap() {
  if (kickoffs && Date.now() - fetchedAt < 5 * 60e3) return kickoffs;
  try {
    const r = await fetch(SHEET, { cf: { cacheTtl: 60 } });
    if (!r.ok) throw new Error("sheet " + r.status);
    const [head, ...rows] = parseCsv(await r.text());
    const h = head.map(x => x.trim().toLowerCase()), iD = h.indexOf("date"), iO = h.indexOf("opponent"), iK = h.indexOf("kick-off");
    const map = {};
    for (const r of rows) if (r[iD]) map[isoDate(r[iD]) + "|" + String(r[iO] || "").trim().toLowerCase()] = r[iK] || "";
    kickoffs = map; fetchedAt = Date.now();
  } catch (e) { if (!kickoffs) kickoffs = {}; }
  return kickoffs;
}
export async function isOpen(mk, now = Date.now()) {
  const d = matchDate(mk); if (!d) return false;
  const k = (await kickoffMap())[mk];
  return now >= opensAt(d) && now < closesAt(d, k);
}
