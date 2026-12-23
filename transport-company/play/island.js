'use strict';
// ===================== 🏝️ One big island, bought bit by bit =====================
// A new game is one island of 384 x 384 tiles: the middle (the old Heartland, 10 towns) and eight regions
// round it along the coast (5 towns each). The island is cut into 6 x 6 pieces of land of 64 x 64 tiles.
// You own the 4 in the middle from the start; buy a piece next to your land to build there. The first
// one is cheap and every next one costs more. Land you do not own lies grey and still: its towns do not
// grow and no cars drive there, so the phone only works on the land you have.
// Old games (made before this) own all their land and play as before.

const PLOT = 64, PLOTS = N / PLOT, LAND_START = [14, 15, 20, 21], LAND_PRICE = 50000, LAND_RISE = 1.25;
const plotOf = (x, y) => ((y / PLOT) | 0) * PLOTS + ((x / PLOT) | 0);
const plotXY = p => [p % PLOTS, (p / PLOTS) | 0];
let landCache = null, landArr = null, landLen = -1;
function landSet() { const a = G.land.own; if (landCache && a === landArr && a.length === landLen) return landCache; landCache = new Set(a); landArr = a; landLen = a.length; return landCache; }
const ownsPlot = p => !G || !G.land || landSet().has(p);
const owned = i => !G || !G.land || landSet().has(plotOf(i % N, (i / N) | 0));
let townOwned = t => owned(idx(t.x, t.y));
const landPrice = () => Math.round(LAND_PRICE * Math.pow(LAND_RISE, G.land.bought || 0) * (typeof staffLv === 'function' ? staffLandF() : 1) / 1000) * 1000;
const plotNear = p => { const [x, y] = plotXY(p); return [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([a, b]) => { const nx = x + a, ny = y + b; return nx >= 0 && ny >= 0 && nx < PLOTS && ny < PLOTS && ownsPlot(ny * PLOTS + nx); }); };
const plotLand = p => { const [px, py] = plotXY(p); let land = 0; for (let y = py * PLOT; y < (py + 1) * PLOT; y += 4) for (let x = px * PLOT; x < (px + 1) * PLOT; x += 4) if (G.terrain[idx(x, y)] !== 1) land++; return land; };
const canBuyPlot = p => !ownsPlot(p) && plotNear(p) && plotLand(p) > 0 && !(typeof rivalPlotsAll === 'function' && rivalPlotsAll().includes(p)); // the rival's land is not for sale

// ---------- a new game: the whole island ----------
newGame = function (company) {
  G = {
    terrain: new Uint8Array(N * N), road: new Uint8Array(N * N), rail: new Uint8Array(N * N),
    towns: [], inds: [], stations: [], vehicles: [],
    company: company || 'Pixel Transport Co.', railV: 2, rot: 0, sites: [], depots: [], money: 200000, loan: 100000, day: 0, nextId: 1, vcount: {},
    incomeYear: 0, costYear: 0, lastIncome: 0, lastCost: 0, land: { own: LAND_START.slice(), bought: 0 },
  };
  occ = new Array(N * N).fill(null);
  const h1 = noise(16), h2 = noise(6), f1 = noise(8);
  REGION_COAST = { n: true, s: true, w: true, e: true }; // the sea all round the island
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = h1(x, y) * 0.7 + h2(x, y) * 0.3, i = idx(x, y);
    G.terrain[i] = h < 0.27 || seaAt(x, y, h2(x, y)) ? 1 : (f1(x, y) > 0.6 ? 2 : 0);
  }
  REGION_COAST = null;
  const used = new Set();
  for (let k = 0; k < 9; k++) genRegionTowns(k, k === 4 ? TOWNS_PER_MAP : Math.ceil(TOWNS_PER_MAP / 2), used);
  for (let k = 0; k < 9; k++) genRegionInds(k);
  afterLoad();
  const mid = G.towns.filter(townOwned).sort((a, b) => Math.hypot(a.x - N / 2, a.y - N / 2) - Math.hypot(b.x - N / 2, b.y - N / 2))[0] || G.towns[0];
  centerOn(mid.x, mid.y);
};


// ---------- the 9 regions (128 x 128) of the island: towns and industries ----------
function genRegionTowns(k, want, used) {
  const R = 128, rx = (k % 3) * R, ry = ((k / 3) | 0) * R; let n = 0;
  for (let tries = 0; tries < 3000 && n < want; tries++) {
    const x = rx + RI(6, R - 7), y = ry + RI(6, R - 7);
    if (G.terrain[idx(x, y)] === 1 || G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 14)) continue;
    let water = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (G.terrain[idx(x + dx, y + dy)] === 1) water++;
    if (water > 12) continue;
    const t = townData({ id: G.towns.length, name: townName(used), x, y, houses: [], lv: {}, civic: {} });
    G.towns.push(t); buildTown(t); n++;
  }
}
function genRegionInds(k) {
  const R = 128, rx = (k % 3) * R, ry = ((k / 3) | 0) * R;
  REGION_K = k; const list = bigList(regionInds()); REGION_K = null;
  for (const type of list) for (let tries = 0; tries < 400; tries++) {
    const x = rx + RI(2, R - 4), y = ry + RI(2, R - 4); let ok = true;
    for (let dy = 0; dy < 2 && ok; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); if (G.terrain[i] === 1 || occ[i] || G.road[i] || G.rail[i]) { ok = false; break; } }
    if (ok && tries < 320 && typeof indSpotOk === 'function' && !indSpotOk(type, x, y)) ok = false;
    if (!ok || G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 8) || G.inds.some(d => Math.hypot(d.x - x, d.y - y) < 5)) continue;
    const near = nearestTown(x, y);
    const ind = { id: G.inds.length, type, x, y, name: (near ? near.name + ' ' : '') + IND[type].n, rate: RI(60, 140), stock: 0, mProd: 0, mTrans: 0, mDel: 0, lProd: 0, lTrans: 0, lDel: 0 };
    G.inds.push(ind);
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); occ[i] = { k: 'i', id: ind.id }; G.terrain[i] = 0; }
    if (type === 'skog') for (const i of forestTiles(ind)) if (G.terrain[i] === 0 && !occ[i] && !G.road[i] && hash(i, 77) < 0.75) G.terrain[i] = 2;
    break;
  }
}

// ---------- old games: the maps of the island are joined into one big map ----------
// Every map you had goes to its own place on the island, with all you built on it. The land of those maps is
// yours. Maps you had not opened yet are made new (5 towns each) and are land you can buy.
growMap = function () {
  const W = G.world, act = W ? W.active : 4, R = 128;
  const src = []; for (let k = 0; k < 9; k++) src[k] = k === act ? G : (W && W.open && W.open[k] && W.maps[k]) || null;
  const NG = Object.assign({}, G, {
    terrain: new Uint8Array(N * N), road: new Uint8Array(N * N), rail: new Uint8Array(N * N),
    towns: [], inds: [], stations: [], vehicles: [], sites: [], depots: [], squares: [], tunnels: [], bridges: [],
    wire: [], buslane: [], signals: [], aiRoad: [], tram: [], sigDir: {}, mag: { way: [], st: [], tr: [], loops: [] }, lines: [],
    land: { own: [], bought: 0 }, sqIndex: null, diag: null, prop: null,
  });
  delete NG.world; const indMap = {};
  for (let k = 0; k < 9; k++) {
    const m = src[k]; if (!m) continue;
    const o = Math.round(Math.sqrt(m.terrain.length)), ox = (k % 3) * R + ((R - o) >> 1), oy = ((k / 3) | 0) * R + ((R - o) >> 1);
    const re = i => (((i / o) | 0) + oy) * N + (i % o) + ox, keys = q => { const n = {}; for (const key in q || {}) n[re(+key)] = q[key]; return n; };
    for (let i = 0; i < m.terrain.length; i++) { const j = re(i); NG.terrain[j] = m.terrain[i]; NG.road[j] = m.road[i]; NG.rail[j] = m.rail[i]; }
    for (const t0 of m.towns) { const t = Object.assign({}, t0); t.id = NG.towns.length; t.x += ox; t.y += oy; t.houses = t.houses.map(re); t.lv = keys(t.lv); t.civic = keys(t.civic); if (t.kinds) t.kinds = keys(t.kinds); delete t._roads; delete t._roadSet; NG.towns.push(t); }
    indMap[k] = {};
    for (const d0 of m.inds) { const d = Object.assign({}, d0); indMap[k][d.id] = NG.inds.length; d.id = NG.inds.length; d.x += ox; d.y += oy; delete d.dock; d.popDay = null; NG.inds.push(d); }
    for (const s of m.stations) { s.x += ox; s.y += oy; if (s.tiles) s.tiles = s.tiles.map(re); NG.stations.push(s); }
    for (const d of m.depots || []) { d.x += ox; d.y += oy; NG.depots.push(d); }
    for (const q of m.sites || []) { q.i = re(q.i); NG.sites.push(q); }
    for (const q of m.squares || []) { for (const f of ['a1', 'a2', 'b1', 'b2']) if (q[f] != null) q[f] = re(q[f]); NG.squares.push(q); }
    for (const t of m.tunnels || []) { t.a = re(t.a); t.b = re(t.b); NG.tunnels.push(t); }
    for (const b of m.bridges || []) { const du = b.axis === 'x' ? ox : oy, df = b.axis === 'x' ? oy : ox; b.u0 += du; b.u1 += du; b.fix += df; NG.bridges.push(b); }
    for (const f of ['wire', 'buslane', 'signals', 'aiRoad', 'tram']) if (m[f]) NG[f] = NG[f].concat(m[f].map(re));
    Object.assign(NG.sigDir, keys(m.sigDir));
    if (m.mag) {
      const M = m.mag; NG.mag.way = NG.mag.way.concat((M.way || []).map(re));
      for (const s of M.st || []) { s.x += ox; s.y += oy; s.tiles = s.tiles.map(re); NG.mag.st.push(s); }
      for (const L of M.loops || []) { L.x += ox; L.y += oy; L.tiles = L.tiles.map(re); NG.mag.loops.push(L); }
      for (const t of M.tr || []) { if (t.pts) t.pts = t.pts.map(([x, y]) => [x + ox, y + oy]); if (t.seg) t.seg = t.seg.map(re); NG.mag.tr.push(t); }
    }
    for (const v of m.vehicles) {
      v.px += ox; v.py += oy; if (v.lastT >= 0) v.lastT = re(v.lastT);
      v.trail = (v.trail || []).map(q => ({ x: q.x + ox * TS, y: q.y + oy * TS })); if (v._h) v._h = v._h.map(([x, y]) => [x + ox, y + oy]);
      v.path = null; v.pts = null; v.redAt = null; v.resSec = null; v.resT = null; v.fresh = true; NG.vehicles.push(v);
    }
    if (m.prop && (G.hqMap == null ? k === act : k === G.hqMap)) NG.prop = Object.assign({}, m.prop, { x: m.prop.x + ox, y: m.prop.y + oy });
    const px = (k % 3) * 2, py = ((k / 3) | 0) * 2; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) NG.land.own.push((py + b) * PLOTS + px + a);
  }
  // ship and plane lines now run between harbours and airports on the one map
  for (const L of (W && W.lines) || []) { for (const e of ['a', 'b']) { const r = L[e]; L[e] = { m: 4, id: indMap[r.m] && indMap[r.m][r.id] != null ? indMap[r.m][r.id] : -1 }; } if (L.a.id >= 0 && L.b.id >= 0) NG.lines.push(L); }
  if (NG.prop) NG.hqMap = 4;
  G = NG; occ = new Array(N * N).fill(null); rebuildOcc();
  // the maps you never opened: new land with new towns and industries
  const h1 = noise(16), h2 = noise(6), f1 = noise(8), used = new Set(G.towns.map(t => t.name));
  REGION_COAST = { n: true, s: true, w: true, e: true };
  for (let k = 0; k < 9; k++) {
    if (src[k]) continue;
    const rx = (k % 3) * R, ry = ((k / 3) | 0) * R;
    for (let y = ry; y < ry + R; y++) for (let x = rx; x < rx + R; x++) { const h = h1(x, y) * 0.7 + h2(x, y) * 0.3; G.terrain[idx(x, y)] = h < 0.27 || seaAt(x, y, h2(x, y)) ? 1 : (f1(x, y) > 0.6 ? 2 : 0); }
  }
  REGION_COAST = null;
  for (let k = 0; k < 9; k++) if (!src[k]) genRegionTowns(k, Math.ceil(TOWNS_PER_MAP / 2), used);
  for (let k = 0; k < 9; k++) if (!src[k]) genRegionInds(k);
  G.land.bought = Math.max(0, G.land.own.length - LAND_START.length);
  setTimeout(() => toast('🏝️ Your maps are now one big island – all you built is still there. Buy more land on the 🗺️ page', 6000), 800);
  return true;
};

// ---------- building only on your own land ----------
const landMsg = () => toast('🏝️ This land is not yours yet – buy it first (🗺️ button at the top)', 3000);
const landBuildCost = buildCost;
buildCost = function (kind, i) { if (G && G.land && !owned(i)) return -1; return landBuildCost(kind, i); };
const landCommit = commitBuild;
commitBuild = function (kind, tiles, confirmed) {
  if (G && G.land && tiles.some(i => !owned(i))) { if (kind === 'rail' || kind === 'rail2' || tiles.every(i => !owned(i))) return landMsg(); tiles = tiles.filter(owned); }
  return landCommit(kind, tiles, confirmed);
};
const landOnTap = onTap;
onTap = function (sxp, syp) {
  if (G && G.land && !pick && !moveQueue.length) {
    const t = s2t(sxp, syp);
    if (inb(t.x, t.y) && !owned(idx(t.x, t.y))) {
      if (tool !== 'info') return landMsg();
      const o = occ[idx(t.x, t.y)];
      if (!o || o.k === 'h') return openLand(plotOf(t.x, t.y)); // tap grey land: see what it costs
    }
  }
  return landOnTap(sxp, syp);
};
if (typeof placeCheck === 'function') { const landPlace = placeCheck; placeCheck = function (tiles) { if (G && G.land && tiles.some(([x, y]) => inb(x, y) && !owned(idx(x, y)))) return { why: 'Not on land you have not bought' }; return landPlace(tiles); }; }

// ---------- grey land that is not yours ----------
const landDrawTile = drawTileRaw;
drawTileRaw = function (x, y) {
  landDrawTile(x, y);
  if (!G || !G.land || !inb(x, y) || owned(idx(x, y))) return;
  const X = x * TS, Y = y * TS;
  sx.save(); sx.setTransform(...isoMat()); sx.fillStyle = 'rgba(20,24,30,.42)'; sx.fillRect(X - 0.5, Y - 0.5, TS + 1, TS + 1);
  if (x % PLOT === 0 || y % PLOT === 0) { sx.fillStyle = 'rgba(255,214,77,.5)'; if (x % PLOT === 0) sx.fillRect(X, Y, 1.5, TS); if (y % PLOT === 0) sx.fillRect(X, Y, TS, 1.5); }
  sx.restore();
};

// ---------- 🗺️ the land page: buy the next piece ----------
function openLand(focus) {
  if (!G.land) return typeof openIsland === 'function' ? openIsland() : null;
  openPage('🗺️ The island', () => {
    const price = landPrice(), cells = [];
    for (let p = 0; p < PLOTS * PLOTS; p++) {
      const own = ownsPlot(p), can = canBuyPlot(p), riv = rivalPlotsAll().includes(p), [px, py] = plotXY(p);
      const towns = G.towns.filter(t => plotOf(t.x, t.y) === p).length, inds = G.inds.filter(d => plotOf(d.x, d.y) === p).length, sea = plotLand(p) === 0;
      const bg = sea ? '#24508a' : own ? '#3a7a40' : riv ? ((rivalOfPlot(p) || {}).col || '#a04040') : can ? '#6a5a2a' : '#3a3e44';
      cells.push(`<button data-a="plot" data-v="${p}" style="aspect-ratio:1;padding:1px;border-radius:4px;background:${bg};border:2px solid ${p === focus ? '#ffd84a' : own ? '#5aa060' : '#2a2e34'};color:#fff;font-size:10px;line-height:1.15;min-width:0" ${sea ? 'disabled' : ''}>${sea ? '' : `${riv ? '🏢<br>' : ''}${towns ? '🏘️' + towns : ''}${inds ? '<br>🏭' + inds : ''}${can ? '<br>🛒' : ''}`}</button>`);
    }
    const fp = focus != null && !ownsPlot(focus) ? focus : null;
    return {
      html: `<div style="display:grid;grid-template-columns:repeat(${PLOTS},1fr);gap:3px;max-width:340px;margin:4px auto">${cells.join('')}</div>
      <div class="row muted" style="font-size:12px">🟩 your land · 🟫 🛒 can be bought (next to your land)${rivalPlotsAll().length ? ` · 🏢 the rival's land (not for sale – buy the rival out to get it)` : ''} · ⬛ further away · 🏘️ towns · 🏭 industries</div>
      <div class="box"><div style="margin-bottom:6px">${permitText()}</div><b>Next piece of land: ${fmt(price)}</b><div class="mut" style="font-size:13px;margin-top:3px">You own ${G.land.own.length} of ${PLOTS * PLOTS} pieces (64 × 64 tiles each). Every piece you buy makes the next one ${Math.round((LAND_RISE - 1) * 100)}% dearer. Tap a 🛒 piece to buy it.</div>
      ${fp != null ? (canBuyPlot(fp) ? `<button class="big" data-a="buy" data-v="${fp}" ${G.money < price || permits().permits < 1 ? 'disabled style="opacity:.5"' : ''}>🛒 Buy this piece – ${fmt(price)} + 🎫 1</button>` : `<div class="row neg">${rivalPlots().includes(fp) ? '🏢 This is the rival\'s land – it is not for sale. Buy the rival out to get it.' : 'You can only buy land next to land you have.'}</div>`) : ''}</div>`,
      h: {
        plot: v => { const p = +v; if (ownsPlot(p)) { closePageAll(); const [px, py] = plotXY(p); centerOn(px * PLOT + 32, py * PLOT + 32); return; } focus = p; },
        buy: v => buyPlot(+v),
      },
    };
  });
}
// ---------- 🎫 land permits: money alone does not buy land ----------
// To buy a piece you need a permit as well as the money. You start with 1, get one more every 4 years, one when
// every industry on your land is served (again after each new piece), and one each time a town of yours passes
// 2,000 people. You can keep at most 3.
const PERMIT_YEARS = 4, PERMIT_MAX = 3;
function permits() {
  const L = G.land; if (L.permits == null) { L.permits = 1; L.nextPermit = curYear() + PERMIT_YEARS; L.towns2k = []; L.indsDone = false; }
  return L;
}
function givePermit(why) {
  const L = permits(); if (L.permits >= PERMIT_MAX) return;
  L.permits++; toast(`🎫 A new land permit – ${why}. You have ${L.permits}: buy land on the 🗺️ page`, 5000);
}
function permitMonth() {
  if (!G || !G.land) return; const L = permits();
  if (curYear() >= L.nextPermit) { L.nextPermit = curYear() + PERMIT_YEARS; givePermit(PERMIT_YEARS + ' more years in business'); }
  if (!L.indsDone && typeof industryStats === 'function') {
    const mine = { inds: G.inds.filter(d => owned(idx(d.x, d.y))), stations: G.stations, vehicles: G.vehicles.filter(v => !v.own) }, st = industryStats(mine);
    if (st.all && st.ok >= st.all) { L.indsDone = true; givePermit('every industry on your land is served'); }
  }
  for (const t of G.towns) if (townOwned(t) && !L.towns2k.includes(t.id) && townPop(t) >= 2000) { L.towns2k.push(t.id); givePermit(t.name + ' has 2,000 people'); }
}
const permitMonthly = monthly;
monthly = function () { const r = permitMonthly(); try { permitMonth(); } catch (e) { } return r; };
const permitText = () => {
  const L = permits(), y = Math.max(0, L.nextPermit - curYear());
  const next = L.permits >= PERMIT_MAX ? t('(the most you can keep)') : '· ' + (y <= 0 ? t('the next in under a year') : y === 1 ? t('the next in 1 year') : t('the next in {n} years', { n: y }));
  return `🎫 ${t('Land permits:')} <b>${L.permits}</b> ${next}<br>${t('More: serve every industry on your land{c}, or let a town of yours pass 2,000 people.', { c: L.indsDone ? ' ✓' : '' })}`;
};
function buyPlot(p) {
  if (!canBuyPlot(p)) return toast('You can only buy land next to land you have');
  if (permits().permits < 1) return toast('🎫 You need a land permit to buy land – see the 🗺️ page for how to get one', 4000);
  if (typeof hasFull === 'function' && !hasFull()) { closePageAll(); return openFullIsland(); }
  const price = landPrice(); if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
  spend(price); G.land.own = G.land.own.concat([p]); G.land.bought = (G.land.bought || 0) + 1; G.land.permits--; G.land.indsDone = false; // new land, new industries to serve
  redrawAll(); recalcCatchments();
  const [px, py] = plotXY(p); closePageAll(); centerOn(px * PLOT + 32, py * PLOT + 32);
  fx(px * PLOT + 32, py * PLOT + 32, '-' + fmt(price), '#ff9a8a');
  toast(`🏝️ The land is yours – build away! The next piece costs ${fmt(landPrice())}`, 3500);
}
document.getElementById('islandBtn').onclick = () => { if (!G) return; if (G.land) openLand(); else openIsland(); };
// a game saved on the big island while it still kept the old map list: drop the list, keep the lines
const landAfterLoad = afterLoad;
afterLoad = function () { if (G && G.land && G.world) { if (G.world.lines && !G.lines) G.lines = G.world.lines; delete G.world; } return landAfterLoad(); };

// ---------- 🏢 a rival on the big island ----------
// When you buy your 3rd piece of land, the game asks if you want a rival. It gets land of its own (4 pieces in a
// square, a little way from yours) and builds truck routes there – between the industries on its land. You cannot
// build on its land and it cannot build on yours. Buy the rival out and its land is yours.
let AI_BUILD = false;
const rivalPlots = () => (G && G.land && G.rival && !G.rival.gone && (G.rival.plots || G.land.rival)) || []; // the land of the rival being worked on
const rivalPlotsAll = () => (G && G.land ? activeRivals().flatMap(R => R.plots || (R === G.rival && G.land.rival) || []) : []); // every rival's land
const rivalOfPlot = p => activeRivals().find(R => (R.plots || []).includes(p));
const rivalOwns = i => rivalPlots().includes(plotOf(i % N, (i / N) | 0));
const islAsRival = asRival;
asRival = function (fn) { AI_BUILD = true; try { return islAsRival(fn); } finally { AI_BUILD = false; } };
const islRivalCost = buildCost;
buildCost = function (kind, i) {
  if (AI_BUILD && G.land) { if (!rivalOwns(i)) return kind === 'road' && G.road[i] ? 0 : -1; const keep = G.land.own; G.land.own = keep.concat(rivalPlots()); try { return islRivalCost(kind, i); } finally { G.land.own = keep; } }
  return islRivalCost(kind, i);
};
const islRouteIdeas = routeIdeas;
routeIdeas = function () { if (!G.land) return islRouteIdeas(); const keep = G.inds; G.inds = keep.filter(d => rivalOwns(idx(d.x, d.y))); try { return islRouteIdeas(); } finally { G.inds = keep; } }; // only industries on its own land
const islTownOwned = townOwned;
townOwned = t => islTownOwned(t) || rivalOwns(idx(t.x, t.y)); // the rival's towns grow too
function rivalLandSpot() { // a 2 x 2 square of pieces with land, none of them yours or next to yours, as close to yours as can be
  let best = null;
  for (let py = 0; py < PLOTS - 1; py++) for (let px = 0; px < PLOTS - 1; px++) {
    const sq = [py * PLOTS + px, py * PLOTS + px + 1, (py + 1) * PLOTS + px, (py + 1) * PLOTS + px + 1];
    if (sq.some(p => ownsPlot(p) || plotNear(p) || plotLand(p) < 20 || rivalPlotsAll().some(q => Math.abs(q % PLOTS - p % PLOTS) <= 1 && Math.abs(((q / PLOTS) | 0) - ((p / PLOTS) | 0)) <= 1))) continue; // not next to you or another rival
    const its = G.inds.filter(d => sq.includes(plotOf(d.x, d.y)) && !IND[d.type].hub); if (its.length < 4) continue;
    let pairs = 0; // industries near enough to each other for a truck route: land with fewer than 3 such pairs counts as further away
    for (const d of its) for (const e of its) { const m = Math.abs(e.x - d.x) + Math.abs(e.y - d.y); if (e !== d && m >= 10 && m <= 46 && prodsOf(IND[d.type]).some(c => truckCargos().includes(c) && IND[e.type].acc.includes(c))) pairs++; }
    const dist = 3 - Math.min(3, pairs) + Math.min(...G.land.own.map(o => Math.hypot(o % PLOTS - px - 0.5, ((o / PLOTS) | 0) - py - 0.5)));
    if (!best || dist < best.dist) best = { sq, dist };
  }
  return best && best.sq;
}
function newRivalIsland(level) {
  const sq = rivalLandSpot(); if (!sq) return toast('🏢 There is no free land for a rival on the island');
  const L = RIVAL_LEVELS[level] || RIVAL_LEVELS.normal, k = G.land.rivalN = (G.land.rivalN || 0) + 1;
  if (!G.rivals) G.rivals = G.rival ? [G.rival] : [];
  G.rival = { id: k === 1 ? 'ai' : 'ai' + k, plots: sq, road: [], name: RIVAL_NAMES[(k - 1) % RIVAL_NAMES.length], col: RIVAL_COLS[(k - 1) % RIVAL_COLS.length], level, money: L.money, income: 0, cost: 0, profitLast: 0, routes: [], trucks: 0, next: G.day + 15, since: G.day };
  G.rivals.push(G.rival); G.aiRoad = G.aiRoad || []; G.land.rival = sq; redrawAll();
  const [px, py] = plotXY(sq[0]);
  toast(`🏢 <b style="color:${G.rival.col}">${esc(G.rival.name)}</b> has bought land on the island and is after the same cargo as you! (see the 🗺️ page)`, 6000);
  fx(px * PLOT + 64, py * PLOT + 64, '🏢', G.rival.col);
}
function askRivalIsland() {
  let lvl = 'normal';
  openPanel(() => ({
    html: `<h3>🏢 A rival company?</h3>
    <div class="row">A <b>rival transport company</b> can buy land on the island a little way from yours. It builds truck routes between the industries there, and later passenger railways between its towns.</div>
    <div class="row muted">Neither of you can build on the other's land. A rival doing badly can be bought – then its land is yours.</div>
    <div class="row grid">${Object.keys(RIVAL_LEVELS).map(k => `<button class="chip ${lvl === k ? 'on' : ''}" data-a="lvl" data-v="${k}">${RIVAL_LEVELS[k].n}<br><small>${fmt(RIVAL_LEVELS[k].money)} to start</small></button>`).join('')}</div>
    <button class="big" data-a="yes">🏢 Yes, bring on a rival</button>
    <div class="row grid"><button class="chip" data-a="no">No rivals – the island is mine</button></div>`,
    h: { lvl: v => { lvl = v; }, yes: () => { G.land.rivalOn = true; closePanel(); newRivalIsland(lvl); }, no: () => { G.land.rivalOn = false; closePanel(); } },
  }), true);
}
const islBuyPlot = buyPlot;
buyPlot = function (p) {
  const n0 = G.land.own.length; if (rivalPlotsAll().includes(p)) return toast('🏢 That land belongs to a rival – buy the rival out to get it');
  const r = islBuyPlot(p);
  if (G.land.own.length > n0 && (G.land.bought || 0) >= 3 && G.land.rivalOn == null && !G.rival) setTimeout(askRivalIsland, 600);
  return r;
};
const islBuyRival = typeof buyRival === 'function' ? buyRival : null;
if (islBuyRival) buyRival = function () { const plots = rivalPlots().slice(); const r = islBuyRival.apply(this, arguments); if (G.land && G.rival && G.rival.gone && plots.length) { G.land.own = G.land.own.concat(plots.filter(p => !ownsPlot(p))); G.rival.plots = []; G.land.rival = null; redrawAll(); } return r; };
// the rival's land in its colour
const islRivalDraw = drawTileRaw;
drawTileRaw = function (x, y) {
  islRivalDraw(x, y);
  if (!G || !G.land || !inb(x, y)) return; const RO = rivalOfPlot(plotOf(x, y)); if (!RO) return;
  sx.save(); sx.setTransform(...isoMat()); sx.globalAlpha = 0.18; sx.fillStyle = RO.col; sx.fillRect(x * TS - 0.5, y * TS - 0.5, TS + 1, TS + 1); sx.restore();
};
