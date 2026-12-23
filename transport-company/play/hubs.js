'use strict';
// ===================== 🔗 connected stations =====================
// Your passenger stations and stops with at most one tile between them are one place: they share one queue
// and show one number on the map. More parts, and lines to more towns, bring more passengers.
// Nothing extra is saved: each part holds its share of the queue (by size) in its own st.cargo.pass.
const HUB_GAP = 2;                              // tiles from edge to edge: 2 = one free tile between
const HUB_STEP = 0.1, HUB_MAX = 0.5;            // +10% for each part after the first
const HUB_TOWN = 0.05, HUB_TOWN_MAX = 0.3;      // +5% for each town after the first
// How many can wait in one connected station, by how many different kinds are in it: train, metro, tram, bus stop, bus central
const HUB_CAP = [500, 500, 550, 600, 650];
const hubKind = s => s.net === 'road' ? (s.kind === 'central' ? 'central' : 'bus') : s.net;
let hubCache = null;
const stTiles = s => s.tiles || [idx(s.x, s.y)];
const hubCan = s => !s.own && s.kind !== 'goods' && s.kind !== 'freight' && !!s.want && s.want.has('pass');
const carriesPass = v => v.mix ? v.mix.includes('pass') : v.cargo === 'pass';
function stNear(a, b) {
  for (const i of stTiles(a)) for (const j of stTiles(b))
    if (Math.abs(i % N - j % N) <= HUB_GAP && Math.abs(((i / N) | 0) - ((j / N) | 0)) <= HUB_GAP) return true;
  return false;
}
function hubsMake() {
  const left = G.stations.concat(G.metro ? G.metro.st : []).filter(hubCan), of = new Map();
  while (left.length) {
    const m = [left.shift()];
    for (let k = 0; k < m.length; k++) for (let j = left.length - 1; j >= 0; j--) if (stNear(m[k], left[j])) m.push(left.splice(j, 1)[0]);
    const ids = new Set(m.map(s => s.id)), home = new Set(m.flatMap(s => s.towns || [])), to = new Set();
    for (const v of G.vehicles) {
      if (v.own || !carriesPass(v) || !v.orders.some(o => ids.has(o))) continue;
      for (const o of v.orders) { const s = ids.has(o) ? null : stById(o); if (s) for (const t of s.towns || []) if (!home.has(t)) to.add(t); }
    }
    if (G.metro) for (const L of G.metro.ln) { // the metro lines that stop here
      if (!L.stops.some(o => ids.has(o)) || !G.metro.tr.some(q => q.ln === L.id)) continue;
      for (const o of L.stops) for (const t of metroSt(o).towns || []) if (!home.has(t)) to.add(t);
    }
    const h = { m, towns: to.size, join: Math.min(HUB_MAX, HUB_STEP * (m.length - 1)), net: Math.min(HUB_TOWN_MAX, HUB_TOWN * Math.max(0, to.size - 1)) };
    h.size = m.reduce((a, s) => a + cargoCap(s), 0); h.kinds = new Set(m.map(hubKind)).size;
    h.cap = Math.min(h.size, HUB_CAP[Math.min(h.kinds, 5) - 1]);
    for (const s of m) of.set(s.id, h);
  }
  return of;
}
function stHub(s) {
  if (!s || s.own) return null;
  const day = Math.floor(G.day);
  if (!hubCache || hubCache.st !== G.stations || hubCache.n !== G.stations.length || hubCache.day !== day) hubCache = { st: G.stations, n: G.stations.length, day, of: hubsMake() };
  const h = hubCache.of.get(s.id); return h && h.m.includes(s) ? h : null; // a maglev station is not in G.stations
}
const hubPass = h => h.m.reduce((a, s) => a + (s.cargo.pass || 0), 0);
function hubSpread(h, n) { n = Math.max(0, Math.min(h.cap, n)); for (const s of h.m) s.cargo.pass = n * cargoCap(s) / h.size; }
// how much of c waits here – for passengers in the whole connected station
const stWaiting = (s, c) => { const h = c === 'pass' ? stHub(s) : null; return h ? hubPass(h) : s.cargo[c] || 0; };

const hubWants = recalcWants;
recalcWants = function () { hubCache = null; return hubWants(); };
const hubCatch = recalcCatchments;
recalcCatchments = function () { hubCache = null; return hubCatch(); };

const hubAdd = addCargo;
addCargo = function (st, c, a) {
  const h = c === 'pass' ? stHub(st) : null; if (!h) return hubAdd(st, c, a);
  a *= 1 + h.join + h.net;
  if (h.m.length < 2) return hubAdd(st, c, a);
  const had = hubPass(h); st.cargo.pass = 0; hubAdd(st, c, a); // the part's own stars count
  hubSpread(h, had + st.cargo.pass);
};
const hubLoad = loadStep;
loadStep = function (v, st) {
  const h = carriesPass(v) && !v.own ? stHub(st) : null; if (!h || h.m.length < 2) return hubLoad(v, st);
  for (const s of h.m) if (s !== st) { st.cargo.pass = (st.cargo.pass || 0) + (s.cargo.pass || 0); s.cargo.pass = 0; }
  try { return hubLoad(v, st); } finally { hubSpread(h, st.cargo.pass); }
};
// the number on the map: one for the whole connected station, in the middle of it
function stBadge(s) {
  const h = stHub(s), sum = q => { let n = 0; for (const c of q.want) if (c !== 'pass' || !h) n += Math.floor(q.cargo[c] || 0); return n; };
  if (!h) return { n: sum(s), x: s.x, y: s.y };
  if (h.m[0] !== s) return null;
  const n = Math.floor(hubPass(h) + 1e-6) + h.m.reduce((a, q) => a + sum(q), 0); if (h.m.length < 2) return { n, x: s.x, y: s.y };
  const T = h.m.flatMap(stTiles);
  return { metro: h.m.some(q => q.net === 'metro'), n, x: T.reduce((a, i) => a + i % N, 0) / T.length, y: T.reduce((a, i) => a + ((i / N) | 0), 0) / T.length };
}
const stIcon = s => s.net === 'metro' ? 'Ⓜ️' : s.kind === 'central' ? '🚌' : s.net === 'tram' ? '🚊' : s.net === 'road' ? '🚏' : '🚉';
function stHubRow(s) {
  const h = stHub(s); if (!h) return '';
  const pct = f => t('+{p}% passengers', { p: Math.round(f * 100) }), k = h.m.length;
  return (k > 1 ? `<div class="row">🔗 <b>${t('Connected: {n} stations', { n: k })}</b> · ${pct(h.join)}<br><span class="muted">${t('One shared queue with {names}', { names: h.m.filter(q => q !== s).map(q => stIcon(q) + ' ' + esc(q.name)).join(', ') })}</span></div>` : '')
    + (h.towns ? `<div class="row">🗺️ <b>${h.towns === 1 ? t('Direct to 1 town') : t('Direct to {n} towns', { n: h.towns })}</b> · ${pct(h.net)}</div>` : '');
}
