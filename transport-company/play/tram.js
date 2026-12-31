'use strict';
// ===================== 🚋 Trams =====================
// Trams run on a track of their own (Road → 🚋 Tram track), drawn like road. Laid in a street, the rails go into
// the road: cars, buses and trucks still drive there, so a tram waits in the queue behind them and in town
// traffic. On grass it is the tram's own track, with gravel and sleepers, where nothing gets in its way.
// The street has a track in each lane, so trams going opposite ways pass each other. The overhead wire and
// its poles come with the track. 🚊 Tram stops are built on the track like bus stops, and trams are bought
// and repaired at a tram depot. Trams are slower than buses but carry far more people.

COST.tram = 300; COST.tramGrass = 200; COST.tstop = 3000; COST.tramdep = 7000;
VT.sparv = { n: 'Tram', i: '🚋', net: 'tram', cap: 45, speed: 1.1, price: 30000, run: 2500, cargos: ['pass'], col: '#c8402a' };
AGE_LIMIT.sparv = 15; REPAIR_DAYS.sparv = 6;
const TRAM_MODELS = {
  clipper:   { n: 'Clipper',    from: 1930, to: 1958, seats: 30,  kmh: 35, price: 0.8, run: 1.0, secs: [0.42], col: '#a8302a', note: 'two axles, open platforms and a trolley pole' },
  boulevard: { n: 'Boulevard',  from: 1950, to: 1985, seats: 45,  kmh: 45, price: 1.0, run: 1.0, secs: [0.5], col: '#2a6a9a', note: 'a round 50s tram on two bogies, a bow on the roof' },
  twinset:   { n: 'Twinset',    from: 1965, to: 2000, seats: 80,  kmh: 55, price: 1.6, run: 1.4, secs: [0.36, 0.36], col: '#e0a020', note: 'two parts that bend in the middle, a pantograph' },
  lowliner:  { n: 'Lowliner',   from: 1990, to: 2022, seats: 120, kmh: 60, price: 2.4, run: 1.6, secs: [0.3, 0.36, 0.3], col: '#c8402a', note: 'three parts, a low floor and big windows' },
  glide:     { n: 'Glide',      from: 2015, to: 9999, seats: 200, kmh: 70, price: 3.5, run: 1.5, secs: [0.28, 0.28, 0.28, 0.28, 0.28], col: '#2a8a6a', note: 'five parts, a sleek nose, batteries on the roof', electric: 1 },
  hydrotram: { n: 'Hydro Tram', from: 2022, to: 9999, seats: 200, kmh: 65, price: 3.8, run: 1.2, secs: [0.28, 0.28, 0.28, 0.28, 0.28], col: '#3a5a9a', note: 'five parts like the Glide, hydrogen tanks on the roof, cheap to run', h2: 1 },
};
const tramOk = (m, y = curYear()) => !!TRAM_MODELS[m] && TRAM_MODELS[m].from <= y && y <= TRAM_MODELS[m].to;
const tramsNow = () => Object.keys(TRAM_MODELS).filter(m => tramOk(m));
const newestTram = y => { const k = Object.keys(TRAM_MODELS).filter(m => tramOk(m, y)); return k.filter(m => !TRAM_MODELS[m].h2).pop() || k.pop() || 'clipper'; };
const tramOf = v => TRAM_MODELS[v.tram] ? v.tram : 'boulevard';
const tramCap = v => TRAM_MODELS[tramOf(v)].seats;
const tramPrice = m => Math.round(VT.sparv.price * TRAM_MODELS[m].price / 100) * 100;
const tramRun = m => Math.round(VT.sparv.run * TRAM_MODELS[m].run / 10) * 10;
const TRAM_GAP = 0.015; // between the parts, in tiles on the map (trams are drawn at half size)
const tramParts = v => TRAM_MODELS[tramOf(v)].secs.map(s => s * VEH_SCALE);
const tramLen = v => tramParts(v).reduce((a, b) => a + b + TRAM_GAP, 0);

// ---------- the track ----------
let tramCache = null, tramArrRef = null, tramLenRef = -1, tramGrid = null;
function tramSet() {
  const a = G.tram || (G.tram = []);
  if (tramCache && a === tramArrRef && a.length === tramLenRef) return tramCache;
  tramCache = new Set(a); tramArrRef = a; tramLenRef = a.length; tramGrid = new Uint8Array(N * N); for (const i of a) tramGrid[i] = 1;
  return tramCache;
}
const tramHas = i => i >= 0 && tramSet().has(i);
const tramArr = () => { tramSet(); return tramGrid; };
function addTram(i) { if (!tramHas(i)) G.tram = (G.tram || []).concat([i]); }
function dropTram(i) { if (tramHas(i)) G.tram = G.tram.filter(j => j !== i); }
const tramAt = (x, y) => inb(x, y) && tramHas(idx(x, y));
const tramHoriz = (x, y) => tramAt(x - 1, y) || tramAt(x + 1, y) || !(tramAt(x, y - 1) || tramAt(x, y + 1));

const tramBuildCost = buildCost;
buildCost = function (kind, i) {
  if (kind === 'tram') {
    const o = occ[i];
    if (G.terrain[i] === 1 || (typeof bridgeAt === 'function' && G.bridges && G.bridges.length && bridgeAt(i))) return -1;
    if (o && o.k === 's') { const st = stById(o.id); return st && st.net === 'tram' ? 0 : -1; }
    if (o && o.k === 'd') { const d = depById(o.id); return d && d.net === 'tram' ? 0 : -1; }
    if (o && o.k !== 'h') return -1; // not through industries, building sites, tunnel ends or maglev stations
    if (tramHas(i)) return 0;
    if (G.rail[i] && !isStraightBit(G.rail[i])) return -1;
    const house = o ? HOUSE_MOVE[houseKind(i % N, (i / N) | 0, G.towns[o.t])].cost : 0;
    return (G.road[i] ? COST.tram : COST.tramGrass) + house + (G.terrain[i] === 2 && !G.road[i] ? COST.trees : 0) + (G.rail[i] ? COST.crossing : 0);
  }
  if (kind === 'riv') {
    const o = occ[i];
    if (o && o.k === 's') { const st = stById(o.id); if (st && st.net === 'tram') return G.vehicles.some(v => v.orders.includes(st.id)) ? -1 : COST.rivStation; }
    if (o && o.k === 'd') { const d = depById(o.id); if (d && d.net === 'tram') return G.vehicles.some(v => v.inDepot === d.id || v.goDepot === d.id) ? -1 : COST.rivDepot; }
    if (!o && tramHas(i)) return COST.rivTrack; // the rails go first, the road under them stays
  }
  if (kind === 'road' && occ[i] && occ[i].k === 'd') { const d = depById(occ[i].id); if (d && d.net === 'tram') return -1; }
  return tramBuildCost(kind, i);
};
const tramApplyBuild = applyBuild;
applyBuild = function (kind, i) {
  const x = i % N, y = (i / N) | 0, o = occ[i];
  if (kind === 'tram') {
    const r = tramApplyBuild(kind, i); // moves a house out of the way
    if (G.terrain[i] === 2) G.terrain[i] = 0;
    addTram(i); redrawAround(x, y); return r;
  }
  if (kind === 'riv') {
    if (o && o.k === 's') { const st = stById(o.id); if (st && st.net === 'tram') { G.stations = G.stations.filter(s => s.id !== st.id); occ[i] = null; if (selSt === st.id) selSt = null; redrawAround(x, y); return false; } }
    if (o && o.k === 'd') { const d = depById(o.id); if (d && d.net === 'tram') { G.depots = G.depots.filter(q => q.id !== d.id); occ[i] = null; redrawAround(x, y); return false; } }
    if (!o && tramHas(i)) { dropTram(i); redrawAround(x, y); return false; }
  }
  return tramApplyBuild(kind, i);
};
const tramPreview = previewCost;
previewCost = function (kind, tiles) { return tramPreview(kind, tiles); };

// trams find their way on the tram track only
const tramBfs = bfs;
bfs = function (s, t, net) {
  if (net !== 'tram') return tramBfs(s, t, net);
  const arr = tramArr(), prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N);
  let h = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (h < tl) {
    const c = q[h++]; if (c === t) break;
    const x = c % N, y = (c / N) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (prev[n] < 0 && arr[n]) { prev[n] = c; q[tl++] = n; } }
  }
  if (!(t >= 0 && t < N * N) || prev[t] < 0) return null; // a stop that is not on the map: no way
  const path = []; for (let c = t; c !== s; c = prev[c]) path.push(c);
  return path.reverse();
};
// where the tram track crosses a railway, the tram waits for the train like a car does
const tramClosed = closedCrossings;
closedCrossings = function () {
  const out = tramClosed(); if (!G.tram || !G.tram.length) return out;
  for (const u of G.vehicles) if (u.type === 'tag') for (const t of trainTiles(u)) for (const n of crossStands(u) ? [t] : [t, ...[0, 1, 2, 3].map(d => stepT(t, d))]) if (n >= 0 && G.rail[n] && tramHas(n)) out.add(n);
  return out;
};

// ---------- drawing the track: rails in the street, or gravel and sleepers on grass ----------
function drawTramGround(x, y, X, Y) {
  const i = idx(x, y), street = !!G.road[i], arr = tramArr(), cx = X + 16, cy = Y + 16;
  const draw = () => {
    if (!street) {
      sx.fillStyle = '#9a9488'; sx.fillRect(-6, -16, 12, 16);
      sx.fillStyle = '#6a5040'; for (let k = -15; k < 0; k += 3) sx.fillRect(-5.5, k, 11, 1.2);
    }
    for (const t of [-2.56, 2.56]) {
      if (street) { sx.fillStyle = '#48494e'; sx.fillRect(t - 2.1, -16, 4.2, 16); } // the rails sit in a darker strip of the road
      for (const r of [-1.2, 1.2]) { sx.fillStyle = street ? '#b4b8bc' : '#c8c8c8'; sx.fillRect(t + r - 0.4, -16, 0.8, 16); }
    }
  };
  // the middle of the tile, then an arm out to every tram neighbour
  sx.save(); sx.translate(cx, cy);
  if (!street) { sx.fillStyle = '#9a9488'; sx.fillRect(-6, -6, 12, 12); }
  sx.restore();
  const any = arms(x, y, arr, draw);
  if (!any) { // a lone tile (a depot with no track yet): a straight bit along the street
    const hz = tramHoriz(x, y);
    for (const d of hz ? [1, 3] : [0, 2]) { sx.save(); sx.translate(cx, cy); sx.rotate(d * Math.PI / 2); sx.scale(1, 0.999); draw(); sx.restore(); }
  }
}
// the overhead wire over both tracks, and a pole with an arm on every other tile
function drawTramWire(x, y) {
  const Z = 7.5, cx = x + 0.5, cy = y + 0.5, dirs = [0, 1, 2, 3].filter(d => tramAt(x + DIRS[d][0], y + DIRS[d][1]));
  if (!dirs.length) return;
  ctx.strokeStyle = '#262626'; ctx.lineWidth = 0.5; ctx.beginPath();
  for (const d of dirs) {
    const [dx, dy] = DIRS[d], px = -dy, py = dx;
    for (const s of [-0.08, 0.08]) { const a = iso(cx + px * s, cy + py * s, Z), b = iso(cx + dx * 0.5 + px * s, cy + dy * 0.5 + py * s, Z); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  }
  ctx.stroke();
  const straight = dirs.length === 2 && (dirs[0] + 2) % 4 === dirs[1];
  if (!straight || (x + y) % 2) return;
  const [dx, dy] = DIRS[dirs[0]], px = -dy, py = dx, bx = cx + px * 0.36, by = cy + py * 0.36;
  const b0 = iso(bx, by, 0), b1 = iso(bx, by, Z + 2), w = iso(cx - px * 0.08, cy - py * 0.08, Z + 0.6);
  ctx.strokeStyle = '#4a4a4a'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
  ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(w.x, w.y); ctx.stroke();
}

// ---------- 🚊 stops and the tram depot ----------
function buildTramStop(x, y) {
  const i = idx(x, y);
  if (stationAt(x, y)) { openStation(stationAt(x, y)); return; }
  if (!tramHas(i)) return toast('🚊 Build the stop on tram track – lay 🚋 Tram track first');
  if (occ[i] || G.rail[i]) return toast('Cannot build here');
  if (G.money < COST.tstop) return toast('Not enough money! Need ' + fmt(COST.tstop));
  spend(COST.tstop);
  const st = { id: G.nextId++, name: stationName(x, y, 'road'), x, y, net: 'tram', cargo: {}, houses: 0, inds: [], towns: [], lastVisit: -999, want: new Set() };
  G.stations.push(st); occ[i] = { k: 's', id: st.id }; catchment(st);
  redrawAround(x, y); fx(x, y, '-' + fmt(COST.tstop), '#ff9a8a');
  openStation(st); askStationName(st); if (typeof maybeVillage === 'function') maybeVillage(st);
}
function buildTramDepot(x, y) {
  const i = idx(x, y), here = occ[i] && occ[i].k === 'd' ? depById(occ[i].id) : null;
  if (here) { openDepot(here); return; }
  if (G.terrain[i] === 1 || occ[i] || G.rail[i]) return toast('Cannot build here');
  const cost = COST.tramdep + (G.terrain[i] === 2 ? COST.trees : 0);
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  spend(cost); if (G.terrain[i] === 2) G.terrain[i] = 0;
  addTram(i);
  const t = nearestTown(x, y, 14), base = (t ? t.name : 'Country') + ' Tram Depot';
  const dep = { id: G.nextId++, x, y, net: 'tram', name: base + (G.depots.some(d => d.name === base) ? ' ' + (G.depots.length + 1) : '') };
  G.depots.push(dep); occ[i] = { k: 'd', id: dep.id };
  redrawAround(x, y); fx(x, y, '-' + fmt(cost), '#ff9a8a');
  openDepot(dep);
}
buildTramStop = undoable(buildTramStop);
buildTramDepot = undoable(buildTramDepot);

function tramStopSprite(hz) {
  return sprite('tst' + (hz ? 1 : 0), TW + 8, 90, 90 - TH / 2 - 4, g => {
    const [x0, y0, x1, y1] = hz ? [-0.3, 0.27, 0.3, 0.42] : [0.27, -0.3, 0.42, 0.3]; // a low platform beside the track
    block(g, x0, y0, x1, y1, 0, 1.5, '#c8c4b8', '#d8d4c8');
    const [s0, s1, s2, s3] = hz ? [-0.14, 0.33, 0.14, 0.4] : [0.33, -0.14, 0.4, 0.14];
    shadow(g, s0, s1, s2, s3, 0.08);
    block(g, s0, s1, s2, s3, 1.5, 8, '#8fb8d8');
    block(g, s0 - 0.03, s1 - 0.03, s2 + 0.03, s3 + 0.03, 9.5, 1.5, '#a8302a');
    const [px, py] = hz ? [0.22, 0.36] : [0.36, 0.22];
    block(g, px, py, px + 0.025, py + 0.025, 1.5, 13, '#5a5a5a');
    block(g, px - 0.05, py - 0.02, px + 0.075, py + 0.045, 14.5, 6, '#e0a020');
    const [tx, ty] = P(px + 0.01, py + 0.045, 17.5); g.fillStyle = '#2a2a2a'; g.fillRect(tx - 2, ty - 1.5, 4, 2.5);
  });
}
function tramDepotSprite(hz) {
  return sprite('trdep' + (hz ? 1 : 0), TW + 12, 110, 110 - TH / 2 - 4, g => {
    const [x0, y0, x1, y1] = hz ? [-0.44, -0.38, 0.44, 0.38] : [-0.38, -0.44, 0.38, 0.44];
    shadow(g, x0, y0, x1, y1, 0.22);
    block(g, x0, y0, x1, y1, 0, 15, '#a85a42', '#7a4a3a');
    roof(g, x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, 15, 7, '#4a5e6e', '#a85a42', hz);
    if (hz) { for (const s of [-0.12, 0.12]) poly(g, [P(x1, s - 0.1, 0), P(x1, s + 0.1, 0), P(x1, s + 0.1, 11), P(x1, s - 0.1, 11)], '#2a2e34'); winY(g, x0, x1, y1, 5, 12, 5, 1, () => '#f4e49a'); }
    else { for (const s of [-0.12, 0.12]) poly(g, [P(s - 0.1, y1, 0), P(s + 0.1, y1, 0), P(s + 0.1, y1, 11), P(s - 0.1, y1, 11)], '#2a2e34'); winX(g, y0, y1, x1, 5, 12, 5, 1, () => '#f4e49a'); }
    const [sx0, sy0] = hz ? [x1, 0] : [0, y1]; const [tx, ty] = P(sx0, sy0, 13.5);
    g.fillStyle = '#e0a020'; g.fillRect(tx - 7, ty - 3, 14, 5); g.fillStyle = '#2a2a2a'; g.fillRect(tx - 5, ty - 2, 10, 3); g.fillStyle = '#bfe4ff'; for (const k of [-4, -1, 2]) g.fillRect(tx + k, ty - 1.5, 2, 1.5);
  });
}
const tramStationSprites = stationSprites;
stationSprites = function (st, tx = st.x, ty = st.y) {
  if (st.net !== 'tram') return tramStationSprites(st, tx, ty);
  return [{ d: depth(tx + 0.5, ty + 0.5) + 0.05, s: tramStopSprite(tramHoriz(st.x, st.y) !== (ROT % 2 === 1)) }];
};

// ---------- the trams on the map: one box per part, the parts follow the track round corners ----------
function tramHist(v) {
  const h = v._h || (v._h = []), last = h[h.length - 1];
  if (!last || Math.hypot(last[0] - v.px, last[1] - v.py) > 0.6) { h.length = 0; h.push([v.px, v.py]); return; }
  if (Math.hypot(last[0] - v.px, last[1] - v.py) >= 0.03) { h.push([v.px, v.py]); if (h.length > 40) h.shift(); }
}
function drawTramPart(v, m, k, n, cx, cy, a, L) {
  const M = TRAM_MODELS[m], col = M.col, W = 0.18, glass = '#9cc2de', dglass = '#2e4256', cream = '#eeeee4', front = k === 0, back = k === n - 1;
  const wins = (z0, z1, c, step = 0.07) => { for (let q = -L / 2 + 0.04; q < L / 2 - 0.05; q += step) sideQuad(cx, cy, a, W, q, q + 0.045, z0, z1, c); };
  if (m === 'clipper') {
    isoBox(cx, cy, a, L, W, 1, 8, col, '#4a4a4a', front ? glass : col); sideQuad(cx, cy, a, W, -L / 2 + 0.05, L / 2 - 0.05, 5, 8, cream); wins(5.5, 7.6, glass);
    isoBox(cx, cy, a, L * 0.55, W * 0.5, 9, 1.4, '#5a3a2a', '#7a4a3a');
  } else if (m === 'boulevard') {
    isoBox(cx, cy, a, L, W, 1, 4.5, col, null, col); isoBox(cx, cy, a, L, W, 5.5, 4, cream, '#f2f2ea', glass); wins(6, 8.8, glass);
  } else if (m === 'twinset') {
    isoBox(cx, cy, a, L, W, 1, 9, col, '#e8e8e0', front ? glass : col); sideQuad(cx, cy, a, W, -L / 2, L / 2, 5, 8.4, cream); wins(5.4, 8, glass);
  } else {
    const body = m === 'glide' ? '#e8ecee' : col;
    isoBox(cx, cy, a, L, W, 1, 9.5, body, '#d8dcdc', front || back ? dglass : body); sideQuad(cx, cy, a, W, -L / 2 + 0.02, L / 2 - 0.02, 3.5, 9, dglass);
    for (let q = -L / 2 + 0.09; q < L / 2 - 0.04; q += 0.09) sideQuad(cx, cy, a, W, q, q + 0.008, 3.5, 9, body);
    if (m === 'glide') { sideQuad(cx, cy, a, W, -L / 2, L / 2, 1.5, 3, col); if (k % 2) isoBox(cx, cy, a, L * 0.6, 0.1, 10.5, 1.5, '#9aa0a4', '#b8bcc0'); }
    if (m === 'hydrotram') { sideQuad(cx, cy, a, W, -L / 2, L / 2, 2.2, 3, '#2ad0b8'); if (k % 2) h2Tanks(cx, cy, a, 10.5, L * 0.8); }
  }
  for (const q of [-L * 0.3, L * 0.3]) wheel(cx, cy, a, W, q, 1.6, null);
  // the pantograph on the second part (the first on a one-part tram); the old Clipper has a trolley pole
  if (k === Math.min(1, n - 1) && !M.h2) {
    if (m === 'clipper') { const p0 = iso(...off(cx, cy, a, -0.06), 10), p1 = iso(...off(cx, cy, a, 0.14), 15); ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
    else pantograph(cx, cy, a, 10.5);
  }
}
const tramPushVehicle = pushVehicle;
pushVehicle = function (v, D) {
  if (v.type !== 'sparv') return tramPushVehicle(v, D);
  const m = tramOf(v), parts = tramParts(v), n = parts.length, off0 = busLaneOffset(v);
  let s = 0;
  for (let k = 0; k < n; k++) {
    const mid = s + parts[k] / 2, p0 = trailerPt(v, mid - 0.04), p1 = trailerPt(v, mid + 0.04), pc = trailerPt(v, mid);
    const a = k === 0 && mid < 0.05 ? v.dir : Math.atan2(p0[1] - p1[1], p0[0] - p1[0]), r = [-Math.sin(a), Math.cos(a)];
    const cx = pc[0] + r[0] * off0, cy = pc[1] + r[1] * off0, L = parts[k] / VEH_SCALE;
    D.push({ d: depth(cx, cy), fn: () => pitDraw(cx, cy, () => { const c0 = iso(cx, cy); ctx.save(); ctx.translate(c0.x, c0.y); ctx.scale(VEH_SCALE, VEH_SCALE); ctx.translate(-c0.x, -c0.y); drawTramPart(v, m, k, n, cx, cy, a, L); ctx.restore(); }, a) });
    s += parts[k] + TRAM_GAP;
  }
  if (v.id === selVeh) D.push({ d: depth(v.px, v.py) + 0.5, fn: () => { const p = iso(v.px, v.py); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.ellipse(p.x, p.y, 14, 7, 0, 0, Math.PI * 2); ctx.stroke(); } });
  if (v.broken > G.day && v.oldBreak && v.state !== 'depot') D.push({ d: depth(v.px, v.py) + 0.6, fn: () => drawSmoke(v.px + Math.cos(v.dir) * 0.06, v.py + Math.sin(v.dir) * 0.06, 6) });
};
const tramUpdate = updateVehicle;
updateVehicle = function (v, dt) { tramUpdate(v, dt); if (v.type === 'sparv' && v.state !== 'depot') tramHist(v); };

// ---------- the tram picture (side view, like the bus pictures) ----------
const tramPicCache = {};
function tramPicUrl(m) {
  m = TRAM_MODELS[m] ? m : 'boulevard'; if (tramPicCache[m]) return tramPicCache[m];
  const M = TRAM_MODELS[m], secs = { clipper: [56], boulevard: [72], twinset: [50, 50], lowliner: [34, 44, 34], glide: [30, 30, 30, 30, 30], hydrotram: [30, 30, 30, 30, 30] }[m];
  const Ln = secs.reduce((a, b) => a + b, 0) + (secs.length - 1) * 2, Wd = Ln + 16, H = 56, y = 50;
  const cv = document.createElement('canvas'); cv.width = Wd; cv.height = H; const g = cv.getContext('2d');
  const R = (x, yy, w, h, c) => { g.fillStyle = c; g.fillRect(x, yy, w, h); };
  const col = M.col, lt = shade(col, 1.25), dk = shade(col, 0.6), glass = '#9cc2de', hi = '#d8ecf8', dglass = '#2e4256', cream = '#eeeee4';
  R(0, y, Wd, 2, '#7a7a7a'); R(0, y, Wd, 1, '#b8b8b8');
  const wire = !M.h2; if (wire) R(0, 4, Wd, 1, '#2a2a2a');
  const winRow = (x0, x1, yy, h, c, step = 6, w = 4) => { for (let x = x0; x + w <= x1; x += step) { R(x, yy, w, h, c); if (c === glass) R(x, yy, w, 1, hi); } };
  const bogie = x => { R(x - 6, y - 4, 12, 3, '#2a2a2a'); R(x - 5, y - 3, 3, 3, '#141414'); R(x + 2, y - 3, 3, 3, '#141414'); };
  let x = 8;
  if (m === 'clipper') {
    const L = 56;
    R(x + 8, y - 26, L - 16, 21, col); R(x + 8, y - 26, L - 16, 1, lt); R(x + 9, y - 23, L - 18, 8, cream); winRow(x + 10, x + L - 10, y - 22, 6, glass, 6, 4);
    R(x, y - 13, 8, 8, col); R(x + L - 8, y - 13, 8, 8, col); R(x + 1, y - 25, 1, 12, '#4a4a4a'); R(x + L - 2, y - 25, 1, 12, '#4a4a4a');
    R(x, y - 27, L, 2, '#4a4a4a'); R(x + 12, y - 30, L - 24, 3, dk); winRow(x + 14, x + L - 14, y - 29, 1, '#f0dc8a', 5, 2);
    R(x + L - 4, y - 11, 2, 2, '#fff2a0'); R(x + 10, y - 7, L - 20, 2, '#2a2a2a');
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 18, y - 30); g.lineTo(x + 40, 5); g.stroke();
    for (const q of [x + 16, x + L - 16]) { R(q - 4, y - 7, 8, 7, '#141414'); R(q - 1, y - 5, 2, 2, '#9a9a9a'); }
  } else if (m === 'boulevard') {
    const L = 72;
    R(x + 3, y - 28, L - 6, 23, cream); R(x + 1, y - 26, L - 2, 19, cream); R(x, y - 22, L, 12, cream);
    R(x, y - 14, L, 9, col); R(x + 1, y - 7, L - 2, 2, col); R(x, y - 14, L, 1, lt); R(x + 4, y - 17, L - 8, 1, col);
    winRow(x + 6, x + L - 8, y - 25, 7, glass, 7, 5); R(x + L - 5, y - 25, 4, 9, glass); R(x + 1, y - 25, 3, 9, glass);
    R(x + 6, y - 29, L - 12, 1, '#8a8a8a'); R(x + L - 3, y - 11, 2, 2, '#fff2a0');
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 30, y - 29); g.lineTo(x + 36, 5); g.moveTo(x + 42, y - 29); g.lineTo(x + 36, 5); g.stroke(); R(x + 32, 4, 8, 2, '#2a2a2a');
    bogie(x + 14); bogie(x + L - 14);
  } else {
    const low = m !== 'twinset', top = low ? y - 30 : y - 29, bot = low ? y - 3 : y - 5;
    secs.forEach((L, k) => {
      const first = k === 0, last = k === secs.length - 1;
      if (m === 'twinset') {
        R(x, top, L, bot - top, col); R(x, top, L, 1, lt); R(x, top - 2, L, 2, '#e8e8e0'); R(x + 1, top + 4, L - 2, 9, cream); winRow(x + 3, x + L - 3, top + 5, 7, glass, 7, 5);
        R(x, bot - 6, L, 1, dk); if (last) { R(x + L - 4, top + 4, 4, 10, glass); R(x + L - 3, bot - 4, 2, 2, '#fff2a0'); }
        bogie(x + L / 2);
      } else {
        const body = m === 'glide' ? '#e8ecee' : col, nose = (last || first) ? (m === 'glide' ? 8 : 4) : 0;
        R(x, top, L, bot - top, body); R(x, top, L, 1, lt); R(x, top - 2, L, 2, '#d8dcdc');
        R(x + 1, top + 4, L - 2, (bot - top) - 9, dglass); R(x + 1, top + 4, L - 2, 1, '#5a7a90');
        for (let q = x + 8; q < x + L - 4; q += 10) R(q, top + 4, 1, (bot - top) - 9, body);
        if (m === 'glide') { R(x, bot - 4, L, 2, col); R(x, top + 2, L, 1, col); }
        if (m === 'hydrotram') R(x, bot - 3, L, 1, '#2ad0b8');
        if (m === 'hydrotram' && (last || k === 2)) { const hx = last ? x + L - 9 : x + L / 2 - 3, hy = top + 7; R(hx, hy, 1, 5, '#ffffff'); R(hx + 3, hy, 1, 5, '#ffffff'); R(hx + 1, hy + 2, 2, 1, '#ffffff'); R(hx + 5, hy + 4, 2, 1, '#2ad0b8'); } // H2 in the window
        if (last && nose) { for (let s = 0; s < nose; s++) R(x + L + s, top + 2 + s * 2, 1, (bot - top) - 2 - s * 2, body); R(x + L, top + 4, 2, 10, dglass); R(x + L + nose - 2, bot - 4, 2, 2, '#fff2a0'); }
        if (first && nose) for (let s = 0; s < nose; s++) R(x - 1 - s, top + 2 + s * 2, 1, (bot - top) - 2 - s * 2, body);
        if (k % 2 === 0 || secs.length === 5) bogie(x + L / 2); else R(x + 2, bot, L - 4, 1, '#2a2a2a');
        if (m === 'hydrotram' && (k === 1 || k === 3)) { for (let q = 0; q < 2; q++) { R(x + 4 + q * 12, top - 6, 10, 4, '#e8e8e0'); R(x + 4 + q * 12, top - 6, 10, 1, '#ffffff'); } R(x + 2, top - 4, 2, 2, '#2ad0b8'); }
        if (m === 'glide' && (k === 1 || k === 3)) R(x + 6, top - 5, L - 12, 3, '#9aa0a4');
      }
      if (!last) R(x + L, top + 3, 2, bot - top - 4, '#1e1e1e');
      x += L + 2;
    });
    if (wire) { const px = 8 + secs[0] + (secs.length > 1 ? 2 + secs[1] / 2 : -secs[0] / 2); g.strokeStyle = '#2a2a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 6, top - 2); g.lineTo(px, 8); g.lineTo(px + 6, top - 2); g.moveTo(px - 6, top - 2); g.lineTo(px, (top + 8) / 2); g.lineTo(px + 6, top - 2); g.stroke(); R(px - 5, 5, 10, 2, '#2a2a2a'); }
  }
  return (tramPicCache[m] = { u: cv.toDataURL(), w: Wd });
}
const tramPic = m => { const p = tramPicUrl(m); return '<div class="trainpic"><img src="' + p.u + '" alt="" style="width:100%;max-width:' + Math.min(p.w * 3, 520) + 'px"></div>'; };
const tramIcon = m => TRAM_MODELS[m].h2 ? '💧' : TRAM_MODELS[m].electric ? '🔋' : '🚋';

// ---------- buying trams at the tram depot ----------
const tramOpenDepot = openDepot;
openDepot = function (dep) {
  if (!dep || dep.net !== 'tram') return tramOpenDepot(dep);
  const b = { tram: newestTram(curYear()) };
  openPanel(() => {
    if (!depById(dep.id)) return null;
    if (!tramOk(b.tram)) b.tram = newestTram(curYear());
    const M = TRAM_MODELS[b.tram], price = tramPrice(b.tram), stops = G.stations.filter(s => s.net === 'tram').length;
    return {
      html: `<h3>🏚️ ${esc(dep.name)}</h3>
      <div class="row muted">Buy a tram here. It runs on the 🚋 tram track between your 🚊 tram stops. In a street it waits in the queue behind cars; on its own grass track it drives past them. ${repairNote(dep)}</div>
      <div class="row"><b>Tram</b> <span class="muted">(${curYear()})</span>:</div>${pickArrows('m', tramsNow(), b.tram, m => tramIcon(m) + ' ' + TRAM_MODELS[m].n)}
      <div class="row muted">${M.note[0].toUpperCase() + M.note.slice(1)}. Built ${M.from}${M.to < 9999 ? '–' + M.to : ' and on'}</div>
      ${tramPic(b.tram)}${vehInfo('tram', b.tram)}
      <div class="row">Capacity: <b>${M.seats}</b> passengers · Speed: <b>${M.kmh} km/h</b></div>
      <div class="row">Price: <b>${fmt(price)}</b> · Running cost: ${fmt(tramRun(b.tram))}/yr</div>
      ${stops < 2 ? '<div class="row neg">You need at least two tram stops 🚊 first.</div>' : ''}
      <button class="big" data-a="ok" ${G.money < price || stops < 2 ? 'disabled style="opacity:.5"' : ''}>Choose the stops →</button>`,
      h: {
        m: v => { b.tram = v; },
        ok: () => {
          if (G.money < price) return toast('Not enough money!');
          closePanel(); pick = { depot: dep, type: 'sparv', cargo: 'pass', tram: b.tram, a: null };
          $('#banner span').innerHTML = '🚋 Tap the first tram stop for the new tram'; $('#banner').style.display = 'flex';
        },
      },
    };
  }, true);
};

// ---------- the build tools ----------
MENU_TREE.road.push({ g: 'trams', i: '🚋', n: 'Trams', items: [['tram', '🚋', 'Track'], ['tstop', '🚊', 'Stop'], ['tramdep', '🏚️', 'Depot']] });
SUBMENUS.road.push(['tram', '🚋', 'Tram track'], ['tstop', '🚊', 'Tram stop'], ['tramdep', '🏚️', 'Tram depot']);
const tramOnTap = onTap;
onTap = function (sxp, syp) {
  if (!pick && !moveQueue.length && (tool === 'tstop' || tool === 'tramdep')) {
    const t = s2t(sxp, syp); if (!inb(t.x, t.y)) return;
    return tool === 'tstop' ? buildTramStop(t.x, t.y) : buildTramDepot(t.x, t.y);
  }
  return tramOnTap(sxp, syp);
};
const tramSelectTool = selectTool;
selectTool = function (t) {
  tramSelectTool(t);
  if (tool === 'tram') toast(`🚋 Drag to lay tram track: in a street ${fmt(COST.tram)}/tile (cars still drive there), on grass ${fmt(COST.tramGrass)}/tile (only for trams). The wire comes with it.`, 4200);
  else if (tool === 'tstop') toast(`🚊 Tap a tile of tram track for a stop (${fmt(COST.tstop)})`, 3000);
  else if (tool === 'tramdep') toast(`🏚️ Tap a tile next to the tram track for a depot (${fmt(COST.tramdep)}), then lay track to it`, 3500);
};

// ---------- undo puts the tram track back too ----------
const tramTakeSnap = takeUndoSnap;
takeUndoSnap = function () { const s = tramTakeSnap(); s.tram = (G.tram || []).slice(); return s; };
const tramDoUndo = doUndo;
doUndo = function () {
  const s = undoSnap, ok = s && G && s.game === G && !undoBlocked(s);
  tramDoUndo();
  if (ok) { G.tram = s.tram || []; redrawAll(); }
};
$('#undoBtn').onclick = doUndo;
