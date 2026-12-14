'use strict';
// ===================== Bigger maps: old 64 x 64 games grow to 128 x 128 =====================
// A map saved before the maps grew is put in the middle of a new, bigger map. Everything you built stays
// where it was (just moved to the middle), and new land with new towns and industries is made all round it.

function growMap(k) {
  const old = Math.round(Math.sqrt(G.terrain.length)); if (old >= N) return false;
  const off = (N - old) >> 1;
  const re = i => (((i / old) | 0) + off) * N + (i % old) + off;
  const grow = a => { const b = new Uint8Array(N * N); for (let i = 0; i < a.length; i++) b[re(i)] = a[i]; return b; };
  const inOld = (x, y) => x >= off && y >= off && x < off + old && y < off + old;
  G.terrain = grow(G.terrain); G.road = grow(G.road); G.rail = grow(G.rail);
  // move everything that knows where it stands
  const keys = o => { const n = {}; for (const key in o || {}) n[re(+key)] = o[key]; return n; };
  for (const t of G.towns) { t.x += off; t.y += off; t.houses = t.houses.map(re); t.lv = keys(t.lv); t.civic = keys(t.civic); delete t._roads; delete t._roadSet; }
  for (const d of G.inds) { d.x += off; d.y += off; delete d.dock; d.popDay = null; }
  for (const s of G.stations) { s.x += off; s.y += off; if (s.tiles) s.tiles = s.tiles.map(re); }
  for (const d of G.depots || []) { d.x += off; d.y += off; }
  for (const s of G.sites || []) s.i = re(s.i);
  for (const q of G.squares || []) for (const f of ['a1', 'a2', 'b1', 'b2']) if (q[f] != null) q[f] = re(q[f]);
  for (const t of G.tunnels || []) { t.a = re(t.a); t.b = re(t.b); }
  for (const f of ['wire', 'buslane', 'signals', 'aiRoad']) if (G[f]) G[f] = G[f].map(re);
  G.sqIndex = null; G.diag = null;
  for (const v of G.vehicles) {
    v.px += off; v.py += off; if (v.lastT >= 0) v.lastT = re(v.lastT);
    v.trail = (v.trail || []).map(q => ({ x: q.x + off * TS, y: q.y + off * TS }));
    v.path = null; v.pts = null; v.redAt = null; v.resSec = null; v.fresh = true;
  }
  // new land all round, with the sea on the outer sides of a coast map
  REGION_COAST = k === 4 ? null : coastOf(k);
  const h1 = noise(16), h2 = noise(6), f1 = noise(8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (inOld(x, y)) continue;
    const h = h1(x, y) * 0.7 + h2(x, y) * 0.3;
    G.terrain[idx(x, y)] = h < 0.27 || seaAt(x, y, h2(x, y)) ? 1 : (f1(x, y) > 0.6 ? 2 : 0);
  }
  REGION_COAST = null;
  occ = new Array(N * N).fill(null); rebuildOcc();
  // new towns and industries out in the new land
  const used = new Set([...G.towns.map(t => t.name), ...(G.world ? (G.world.maps || []).flatMap(m => m ? m.towns.map(t => t.name) : []) : [])]);
  for (let tries = 0; tries < 4000 && G.towns.length < TOWNS_PER_MAP; tries++) {
    const x = RI(6, N - 7), y = RI(6, N - 7);
    if (inOld(x - 4, y - 4) || inOld(x + 4, y + 4) || inOld(x - 4, y + 4) || inOld(x + 4, y - 4)) continue;
    if (G.terrain[idx(x, y)] === 1 || G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 14)) continue;
    let water = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (G.terrain[idx(x + dx, y + dy)] === 1) water++;
    if (water > 12) continue;
    const t = townData({ id: G.towns.length, name: townName(used), x, y, houses: [], lv: {}, civic: {} });
    G.towns.push(t); buildTown(t);
  }
  REGION_K = k; const want = bigList(regionInds()); REGION_K = null;
  const have = {}; for (const d of G.inds) have[d.type] = (have[d.type] || 0) + 1;
  for (const type of want) {
    if (have[type] > 0) { have[type]--; continue; } // the old map has this one already
    for (let tries = 0; tries < 30; tries++) { const d = placeIndustry(type); if (!d) break; if (!inOld(d.x, d.y) && !inOld(d.x + 1, d.y + 1)) break; removeIndustryAt(d); }
  }
  return true;
}
// Take back an industry that was put inside the old map by mistake (it is always the last one).
function removeIndustryAt(d) {
  if (G.inds[G.inds.length - 1] !== d) return;
  G.inds.pop();
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) occ[idx(d.x + dx, d.y + dy)] = null;
}
