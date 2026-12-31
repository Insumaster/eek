'use strict';
// ===================== 🧲 Maglev =====================
// From 2010: a fast passenger train that floats on magnets over a concrete guideway of its own. The guideway
// stands on pillars, so it goes over roads, track, water and trees (not through buildings). Maglev stations
// are 3 tiles long on a straight bit of guideway. Tap a maglev station to buy an Arrowhead train to another
// maglev station; it shuttles between the two. Trains on the same guideway do not block each other.
COST.mag = 2000; COST.mstation = 30000;
const MAG_FROM = 2010, MAG_Z = 20, MAG_GAP = 0.46;
const MAG_TRAIN = { n: 'Arrowhead', i: '🚝', price: 400000, run: 24000, cap: 300, kmh: 430, wait: 1.5 };
const magData = () => G.mag || (G.mag = { way: [], st: [], tr: [], loops: [] });
const magOpen = () => curYear() >= MAG_FROM;
let magCache = null, magArr = null, magLen = -1;
function magSet() { const a = magData().way; if (magCache && a === magArr && a.length === magLen) return magCache; magCache = new Set(a); magArr = a; magLen = a.length; return magCache; }
const magHas = i => magSet().has(i);
const magStById = id => magData().st.find(s => s.id === id);
const magTrById = id => magData().tr.find(t => t.id === id);
const magMid = s => s.tiles[1];
const magServed = s => magData().tr.some(t => (t.orders || [t.a, t.b]).includes(s.id));

// ---------- the way through the guideway ----------
function magPath(s, t) {
  const set = magSet(); if (!set.has(s) || !set.has(t)) return null;
  const prev = new Map([[s, s]]), q = [s];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (c === t) break;
    const x = c % N, y = (c / N) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (set.has(n) && !prev.has(n)) { prev.set(n, c); q.push(n); } }
  }
  if (!prev.has(t)) return null;
  const path = []; for (let c = t; c !== s; c = prev.get(c)) path.push(c); path.push(s);
  return path.reverse().map(i => [i % N + 0.5, ((i / N) | 0) + 0.5]);
}
// a point d tiles along a path of tile centres (before the start it carries on straight back)
function magPoint(pts, d) {
  if (pts.length < 2) return { x: pts[0][0], y: pts[0][1], a: 0 };
  if (d <= 0) { const a = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]); return { x: pts[0][0] + Math.cos(a) * d, y: pts[0][1] + Math.sin(a) * d, a }; }
  for (let k = 1; k < pts.length; k++) {
    const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]), a = Math.atan2(pts[k][1] - pts[k - 1][1], pts[k][0] - pts[k - 1][0]);
    if (d <= l || k === pts.length - 1) { const f = Math.min(d, l) / l; return { x: pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, y: pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f, a }; }
    d -= l;
  }
}
const magLen2 = pts => { let s = 0; for (let k = 1; k < pts.length; k++) s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return s; };

// ---------- building the guideway (a drag tool, like road) ----------
const magBuildCost = buildCost;
buildCost = function (kind, i) {
  if (kind === 'maglev') {
    if (!magOpen()) return -1;
    if (magHas(i)) return 0;
    const o = occ[i]; if (o && o.k !== 'm') return -1; // not through houses, industries, stations, depots or tunnel ends
    return COST.mag;
  }
  if (kind === 'riv') {
    const o = occ[i];
    if (o && o.k === 'm') { const s = magStById(o.id); return s && magServed(s) ? -1 : COST.rivStation; }
    const L = magLoopAt(i); if (L) return magData().tr.some(t => t.loop === L.id || t.nextLoop === L.id) ? -1 : COST.rivTrack * 3;
    if (magHas(i)) return COST.rivTrack * 3;
  }
  return magBuildCost(kind, i);
};
const magApplyBuild = applyBuild;
applyBuild = function (kind, i) {
  if (kind === 'maglev') { if (!magHas(i)) magData().way = magData().way.concat([i]); return false; }
  if (kind === 'riv') {
    const o = occ[i];
    if (o && o.k === 'm') { const M = magData(), s = magStById(o.id); M.st = M.st.filter(q => q.id !== o.id); if (s) for (const t of s.tiles) occ[t] = null; return false; }
    const L = magLoopAt(i); if (L) { magData().loops = magLoops().filter(q => q !== L); return false; } // a passing place goes before the guideway under it
    if (magHas(i)) { magData().way = magData().way.filter(t => t !== i); return false; } // the guideway goes first, what is under it stays
  }
  return magApplyBuild(kind, i);
};
const magRemovals = removals;
removals = function (kind, tiles) { return kind === 'maglev' ? { list: [], houses: 0 } : magRemovals(kind, tiles); };

// ---------- 🔁 passing places: 3 tiles of straight guideway with a second track beside it ----------
function magLoopTap(x, y) {
  if (!magOpen()) return toast('🧲 The maglev comes in ' + MAG_FROM);
  const i = idx(x, y), old = magLoopAt(i);
  if (old) return toast('🔁 A passing place: a train waits on the side track here while another one goes by');
  if (!magHas(i)) return toast('Tap a straight bit of 🧲 guideway – the passing place goes on it');
  let tiles = null;
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const a = idx(x - dx, y - dy), b = idx(x + dx, y + dy); if (inb(x - dx, y - dy) && inb(x + dx, y + dy) && magHas(a) && magHas(b)) { tiles = [a, i, b]; break; } }
  if (!tiles) return toast('A passing place needs 3 tiles of straight guideway in a row');
  if (tiles.some(t => (occ[t] && occ[t].k === 'm') || magLoopAt(t))) return toast('Not on a maglev station or another passing place');
  if (G.money < COST.mloop) return toast('Not enough money! Need ' + fmt(COST.mloop));
  spend(COST.mloop);
  magLoops().push({ id: G.nextId++, x, y, tiles });
  fx(x, y, '-' + fmt(COST.mloop), '#ff9a8a');
  toast('🔁 Passing place built – now 2 trains can run on this maglev line', 3500);
}
// ---------- maglev stations ----------
function magStationTap(x, y) {
  if (!magOpen()) return toast('🧲 The maglev comes in ' + MAG_FROM);
  const i = idx(x, y); if (!magHas(i)) return toast('Tap a straight bit of 🧲 guideway – the station goes on it');
  let tiles = null;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const a = idx(x - dx, y - dy), b = idx(x + dx, y + dy);
    if (inb(x - dx, y - dy) && inb(x + dx, y + dy) && magHas(a) && magHas(b)) { tiles = [a, i, b]; break; }
  }
  if (!tiles) return toast('A maglev station needs 3 tiles of straight guideway in a row');
  if (tiles.some(t => occ[t] || G.road[t] || G.rail[t] || G.terrain[t] === 1)) return toast('The ground under a maglev station must be free – no water, roads, track or buildings');
  if (G.money < COST.mstation) return toast('Not enough money! Need ' + fmt(COST.mstation));
  spend(COST.mstation);
  const t = nearestTown(x, y, 14), n = magData().st.length + 1;
  const st = { id: G.nextId++, name: (t ? t.name : 'Country') + ' Maglev' + (n > 1 && magData().st.some(s => s.name === (t ? t.name : 'Country') + ' Maglev') ? ' ' + n : ''), x, y, tiles, net: 'maglev', kind: 'central', cargo: { pass: 0 }, built: G.day };
  for (const q of tiles) { occ[q] = { k: 'm', id: st.id }; if (G.terrain[q] === 2) G.terrain[q] = 0; redrawAround(q % N, (q / N) | 0); }
  magData().st.push(st); catchment(st);
  fx(x, y, '-' + fmt(COST.mstation), '#ff9a8a');
  toast('🚝 ' + st.name + ' is built. Tap it to buy a train to another maglev station');
}
const magRebuildOcc = rebuildOcc;
rebuildOcc = function () { magRebuildOcc(); if (G.mag) for (const s of G.mag.st) for (const t of s.tiles) occ[t] = { k: 'm', id: s.id }; };
const magRecalc = recalcCatchments;
recalcCatchments = function () { magRecalc(); if (G.mag) for (const s of G.mag.st) catchment(s); };

// ---------- trains ----------
// A maglev line is one piece of guideway with everything joined to it. Only one train can run on a line – the
// trains cannot pass each other on the single guideway. Build a 🔁 passing place (3 tiles with two tracks) and
// a second train can run: one waits on the side track there while the other goes by. Never more than 2 trains
// on one line. A train runs its stops in order (2 or more stations) and then starts again from the first.
COST.mloop = 8000;
const MAG_MAX = 2;
const magLoops = () => magData().loops || (magData().loops = []);
const magLoopAt = i => magLoops().find(L => L.tiles.includes(i)) || null;
const magLoopById = id => magLoops().find(L => L.id === id);
// all guideway tiles joined to tile i
function magLine(i) {
  const set = magSet(), out = new Set(); if (!set.has(i)) return out;
  const q = [i]; out.add(i);
  while (q.length) { const c = q.pop(), x = c % N, y = (c / N) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (set.has(n) && !out.has(n)) { out.add(n); q.push(n); } } }
  return out;
}
const trOrders = tr => tr.orders || (tr.orders = [tr.a, tr.b]); // old saves had two stations, a and b
const trTile = tr => { const s = magStById(tr.at), L = tr.loop && magLoopById(tr.loop); return L ? L.tiles[1] : s ? magMid(s) : null; };
function magTrainsOnLine(line, except) { return magData().tr.filter(t => t !== except && (() => { const i = orElse(trTile(t), t.seg && t.seg[0]); return i != null && line.has(i); })()); }
function magLineRoom(st) {
  const line = magLine(magMid(st)), loops = magLoops().filter(L => line.has(L.tiles[1])).length;
  return { line, loops, max: loops ? MAG_MAX : 1, used: magTrainsOnLine(line).length };
}
function buyMaglev(stops) {
  if (stops.length < 2) return toast('Pick at least two stations');
  if (G.money < MAG_TRAIN.price) return toast('Not enough money! Need ' + fmt(MAG_TRAIN.price));
  for (let k = 0; k < stops.length; k++) { const a = stops[k], b = stops[(k + 1) % stops.length]; if (!magPath(magMid(a), magMid(b))) return toast('⚠️ There is no guideway between ' + a.name + ' and ' + b.name + ' yet – build one!', 4000); }
  const R = magLineRoom(stops[0]);
  if (R.used >= R.max) return toast(R.loops ? `🚝 This line already has ${MAG_MAX} trains – that is the most one maglev line can take` : '🚝 Only one train fits on this line – build a 🔁 passing place (two tracks) on it so a second train can wait there while the other goes by', 5000);
  spend(MAG_TRAIN.price);
  const M = magData(), a = stops[0]; G.vcount = G.vcount || {}; G.vcount.maglev = (G.vcount.maglev || 0) + 1;
  const tr = { id: G.nextId++, name: MAG_TRAIN.n + ' ' + G.vcount.maglev, orders: stops.map(s => s.id), ord: 1 % stops.length, a: stops[0].id, b: stops[1].id, at: a.id, state: 'load', timer: MAG_TRAIN.wait,
    pts: [[a.tiles[0] % N + 0.5, ((a.tiles[0] / N) | 0) + 0.5], [magMid(a) % N + 0.5, ((magMid(a) / N) | 0) + 0.5]], s: 1,
    load: 0, loadFrom: null, loadDay: 0, profitThis: 0, profitLast: 0, profitAll: 0, value: MAG_TRAIN.price, built: G.day, status: '' };
  M.tr.push(tr);
  fx(a.x, a.y, '-' + fmt(MAG_TRAIN.price), '#ff9a8a'); toast('🚝 ' + tr.name + ' runs ' + stops.map(s => s.name).join(' → ') + '!', 3500);
  if (typeof checkBadges === 'function') checkBadges();
  return tr;
}
// The tiles another train holds: the whole stretch it is driving, or the station it stands at (a train on the
// side track of a passing place is out of the way).
function magHeld(tr) {
  if (tr.state === 'move' && tr.seg) return new Set(tr.seg);
  if (tr.loop) return new Set();
  const s = magStById(tr.at); return new Set(s ? s.tiles : []);
}
// Plan the next stretch: to the next station, or to a passing place on the way if the line ahead is taken.
function magPlan(tr) {
  const from = trTile(tr), to = magStById(trOrders(tr)[tr.ord]);
  if (from == null || !to) return { why: '⚠️ Its station is gone' };
  const path = magPath(from, magMid(to)); if (!path) return { why: '⚠️ No guideway to ' + to.name };
  const tiles = path.map(([x, y]) => idx(Math.floor(x), Math.floor(y)));
  const others = magData().tr.filter(t => t !== tr), held = new Set(); for (const o of others) for (const t of magHeld(o)) held.add(t);
  // stop points on the way: passing places (not the one it stands at)
  const stops = []; tiles.forEach((t, k) => { const L = magLoopAt(t); if (L && t === L.tiles[1] && L.id !== tr.loop) stops.push({ k, L }); });
  const free = n => tiles.slice(1, n + 1).every(t => !held.has(t));
  if (free(tiles.length - 1)) return { path, tiles, end: tiles.length - 1 };
  // the way to the station is taken: go as far as the last free passing place, and wait there
  for (let j = stops.length - 1; j >= 0; j--) if (free(stops[j].k)) return { path: path.slice(0, stops[j].k + 1), tiles: tiles.slice(0, stops[j].k + 1), end: stops[j].k, loop: stops[j].L };
  const by = others.find(o => tiles.slice(1).some(t => magHeld(o).has(t)));
  return { wait: '⏳ Waiting for ' + (by ? by.name : 'the other train') + ' to go by' };
}
function magDepart(tr, P, reverse) {
  tr.pts = P.path; tr.len = magLen2(P.path); tr.seg = P.tiles; tr.nextLoop = P.loop ? P.loop.id : null;
  tr.s = reverse ? Math.min(tr.len, MAG_GAP * 2 + 0.1) : 0; tr.state = 'move'; tr.status = ''; tr.loop = null;
}
function magTick(dt) {
  const M = G.mag; if (!M) return;
  for (const s of M.st) if (s.houses > 0 && magServed(s)) addCargo(s, 'pass', (s.pop || 0) / 24 * 0.3 * dt);
  for (const tr of M.tr) {
    trOrders(tr); if (tr.ord == null) tr.ord = Math.max(0, tr.orders.indexOf(tr.to)); // an old save: it was heading for tr.to
    const c = MAG_TRAIN.run / 360 * dt; G.money -= c; G.costYear += c; tr.profitThis -= c; yrData().run += c;
    if (tr.state === 'load' || tr.state === 'wait') {
      if (tr.state === 'load') {
        const st = magStById(tr.at); if (!st) { tr.status = '⚠️ Its station is gone'; continue; }
        const take = Math.min(MAG_TRAIN.cap - tr.load, Math.floor(st.cargo.pass || 0));
        if (take > 0) { if (!tr.load) { tr.loadFrom = st.id; tr.loadDay = G.day; } st.cargo.pass -= take; tr.load += take; }
        tr.timer -= dt; if (tr.timer > 0) continue;
      }
      const P = magPlan(tr);
      if (P.why || P.wait) { tr.status = P.why || P.wait; tr.timer = 0.5; continue; }
      // at a station the train turns round if its way goes back the way it came
      const back = tr.state === 'load' && tr.pts && tr.pts.length > 1 && P.path.length > 1 && (() => { const a = tr.pts[tr.pts.length - 1], b = tr.pts[tr.pts.length - 2], n = P.path[1]; return Math.hypot(n[0] - b[0], n[1] - b[1]) < Math.hypot(n[0] - a[0], n[1] - a[1]); })();
      magDepart(tr, P, tr.state === 'load' && (back || !tr.len));
    } else {
      tr.s += MAG_TRAIN.kmh / 40 * dt;
      if (tr.s < tr.len) continue;
      tr.s = tr.len; tr.seg = null;
      if (tr.nextLoop) { tr.loop = tr.nextLoop; tr.nextLoop = null; tr.state = 'wait'; tr.at = null; tr.status = '🔁 Waiting at the passing place'; continue; }
      const st = magStById(trOrders(tr)[tr.ord]);
      if (st && tr.load > 0) {
        const from = magStById(tr.loadFrom), dist = from ? Math.abs(from.x - st.x) + Math.abs(from.y - st.y) : 5;
        const days = G.day - tr.loadDay, exp = dist / 4 + 4, tf = Math.max(0.25, Math.min(1, 1 - (days - exp) / 120));
        const pay = tr.load * dist * CARGO.pass.rate * tf;
        G.money += pay; G.incomeYear += pay; tr.profitThis += pay; levyFare('metro', pay); const Y = yrData(); Y.del.pass = (Y.del.pass || 0) + tr.load;
        fx(st.x, st.y, '+' + fmt(pay)); tr.load = 0; tr.loadFrom = null;
      }
      tr.at = st ? st.id : tr.at; tr.ord = (tr.ord + 1) % tr.orders.length; tr.state = 'load'; tr.timer = MAG_TRAIN.wait;
    }
  }
}
const magTickBase = tick;
tick = function (dt) {
  const y0 = Math.floor(G.day / 360); magTickBase(dt); try { magTick(dt); } catch (e) { gameError(e, 'maglev'); }
  if (G.mag && Math.floor(G.day / 360) !== y0) for (const tr of G.mag.tr) { tr.profitAll += tr.profitThis; tr.profitLast = tr.profitThis; tr.profitThis = 0; }
};

// ---------- drawing ----------
const MAG_COL = { beam: '#b8b4a8', beamTop: '#d4d0c4', pillar: '#8a867c', pillarTop: '#a8a498' };
function drawMagTile(x, y) {
  const cx = x + 0.5, cy = y + 0.5;
  isoBox(cx, cy, 0, 0.09, 0.09, 0, MAG_Z, MAG_COL.pillar, MAG_COL.pillarTop);
  isoBox(cx, cy, 0, 0.2, 0.2, MAG_Z, 3, MAG_COL.beam, MAG_COL.beamTop);
  DIRS.forEach(([dx, dy]) => { if (inb(x + dx, y + dy) && magHas(idx(x + dx, y + dy))) isoBox(cx + dx * 0.25, cy + dy * 0.25, Math.atan2(dy, dx), 0.52, 0.2, MAG_Z, 3, MAG_COL.beam, MAG_COL.beamTop); });
}
function drawMagStation(s) {
  const a = s.tiles[0], b = s.tiles[2], [mx, my] = [magMid(s) % N + 0.5, ((magMid(s) / N) | 0) + 0.5];
  const ang = Math.atan2(((b / N) | 0) - ((a / N) | 0), b % N - a % N), f = [Math.cos(ang), Math.sin(ang)], r = [-f[1], f[0]];
  for (const q of [-1.2, 0, 1.2]) for (const sd of [-0.3, 0.3]) isoBox(mx + f[0] * q + r[0] * sd, my + f[1] * q + r[1] * sd, ang, 0.12, 0.12, 0, MAG_Z - 2, MAG_COL.pillar, MAG_COL.pillarTop);
  isoBox(mx, my, ang, 2.9, 0.8, MAG_Z - 2, 2.5, '#c8c4b8', '#e2ded2');
  for (const q of [-1.3, 1.3]) for (const sd of [-0.33, 0.33]) isoBox(mx + f[0] * q + r[0] * sd, my + f[1] * q + r[1] * sd, ang, 0.05, 0.05, MAG_Z, 13, '#6a7278');
  const lx = mx + f[0] * 1.15 + r[0] * 0.55, ly = my + f[1] * 1.15 + r[1] * 0.55; isoBox(lx, ly, ang, 0.24, 0.22, 0, MAG_Z + 15, '#5a7a90', '#8ab0c8'); // the lift tower
}
function drawMagRoof(s) { // a glass roof, see-through so the trains under it show
  const a = s.tiles[0], b = s.tiles[2], mx = magMid(s) % N + 0.5, my = ((magMid(s) / N) | 0) + 0.5, ang = Math.atan2(((b / N) | 0) - ((a / N) | 0), b % N - a % N);
  ctx.save(); ctx.globalAlpha = 0.55; isoBox(mx, my, ang, 2.8, 0.86, MAG_Z + 13, 1.5, '#4a5a6a', '#8ab0c8'); ctx.restore();
}
function drawMagCar(cx, cy, a, nose) { ISO_ROUND = true; try { drawMagCar0(cx, cy, a, nose); } finally { ISO_ROUND = false; } }
function drawMagCar0(cx, cy, a, nose) {
  const z = MAG_Z + 4.5;
  isoBox(cx, cy, a, 0.4, 0.12, z - 1, 1.5, '#4a4e54');
  isoBox(cx, cy, a, 0.42, 0.14, z, 6, '#c8ccd2', '#e2e5e8');
  sideQuad(cx, cy, a, 0.14, -0.19, 0.19, z + 3.2, z + 4.6, '#1a1a1a');
  sideQuad(cx, cy, a, 0.14, -0.21, 0.21, z + 1.4, z + 1.9, '#f2c14e');
  if (nose) { // a flat duckbill nose with a black window
    const [x1, y1] = off(cx, cy, a, nose * 0.26), [x2, y2] = off(cx, cy, a, nose * 0.33), an = nose > 0 ? a : a + Math.PI; // both ends alike, lamps facing out
    isoBox(x1, y1, an, 0.1, 0.14, z, 3.5, '#c8ccd2', '#1a1a1a'); isoBox(x2, y2, an, 0.06, 0.13, z, 1.6, '#c8ccd2', '#d8dce0', '#fff2a0');
  }
}
const MAG_CARS = 3;
function magCarSpots(tr) {
  const out = [];
  const side = tr.loop ? 0.34 : 0;
  for (let k = 0; k < MAG_CARS; k++) { const p = magPoint(tr.pts, tr.s - k * MAG_GAP - 0.2), ox = -Math.sin(p.a) * side, oy = Math.cos(p.a) * side; out.push({ x: p.x + ox, y: p.y + oy, a: p.a, nose: k === 0 ? 1 : k === MAG_CARS - 1 ? -1 : 0 }); }
  return out;
}
function drawMagLoop(L) {
  const a = L.tiles[0], b = L.tiles[2], mx = magMid(L) % N + 0.5, my = ((magMid(L) / N) | 0) + 0.5;
  const ang = Math.atan2(((b / N) | 0) - ((a / N) | 0), b % N - a % N), f = [Math.cos(ang), Math.sin(ang)], r = [-f[1], f[0]];
  for (const q of [-1, 0, 1]) isoBox(mx + f[0] * q + r[0] * 0.34, my + f[1] * q + r[1] * 0.34, ang, 0.09, 0.09, 0, MAG_Z, MAG_COL.pillar, MAG_COL.pillarTop);
  isoBox(mx + r[0] * 0.34, my + r[1] * 0.34, ang, 2.2, 0.2, MAG_Z, 3, MAG_COL.beam, MAG_COL.beamTop); // the side track
  for (const sg of [-1, 1]) isoBox(mx + f[0] * sg * 1.25 + r[0] * 0.17, my + f[1] * sg * 1.25 + r[1] * 0.17, ang - sg * 0.6, 0.45, 0.18, MAG_Z, 3, MAG_COL.beam, MAG_COL.beamTop); // where it joins
}
function pushMaglev(D, vis) {
  const M = G.mag; if (!M) return;
  for (const L of magLoops()) { const m = magMid(L), p = iso(m % N + 0.5, ((m / N) | 0) + 0.5); if (vis(p)) D.push({ d: depth(m % N + 0.5, ((m / N) | 0) + 0.5) + 0.62, fn: () => drawMagLoop(L) }); }
  for (const i of M.way) { const x = i % N, y = (i / N) | 0, p = iso(x + 0.5, y + 0.5); if (vis(p)) D.push({ d: depth(x + 0.5, y + 0.5) + 0.6, fn: () => drawMagTile(x, y) }); }
  for (const s of M.st) { const m = magMid(s), p = iso(m % N + 0.5, ((m / N) | 0) + 0.5); if (vis(p)) D.push({ d: depth(m % N + 0.5, ((m / N) | 0) + 0.5) + 0.65, fn: () => drawMagStation(s) }); D.push({ d: depth(m % N + 0.5, ((m / N) | 0) + 0.5) + 1.6, fn: () => drawMagRoof(s) }); }
  for (const tr of M.tr) for (const c of magCarSpots(tr)) { const p = iso(c.x, c.y); if (vis(p)) D.push({ d: depth(c.x, c.y) + 0.7, fn: () => drawMagCar(c.x, c.y, c.a, c.nose) }); }
}
const magPushSignals = pushSignals;
pushSignals = function (D, vis) { magPushSignals(D, vis); try { pushMaglev(D, vis); } catch (e) { gameError(e, 'drawing the maglev'); } };

// ---------- the train from the side (both ends alike) ----------
let magPicCache = null;
function magPicUrl() {
  if (magPicCache) return magPicCache;
  const W = 150, H = 24, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const body = '#c8ccd2', y = 20;
  r(0, y, W, 2, '#b8b4a8'); r(0, y, W, 1, '#d4d0c4'); // the guideway
  const car = x => { r(x, y - 11, 30, 9, body); r(x, y - 11, 30, 1, '#e2e5e8'); r(x, y - 8, 30, 2, '#1a1a1a'); for (let q = x + 3; q < x + 28; q += 4) r(q, y - 8, 2, 1, '#3a4a5a'); r(x, y - 4, 30, 1, '#f2c14e'); r(x, y - 2, 30, 1, '#4a4e54'); };
  const nose = (x, dir) => { // dir 1: pointing right, -1: pointing left; x is where the nose joins the car
    const p = (dx, yy, w, h, c) => r(dir > 0 ? x + dx : x - dx - w, yy, w, h, c);
    p(0, y - 11, 6, 9, body); p(6, y - 9, 5, 7, body); p(11, y - 6, 6, 4, body); p(1, y - 10, 7, 2, '#1a1a1a'); p(0, y - 4, 17, 1, '#f2c14e'); p(16, y - 3, 1, 1, '#fff2a0'); p(0, y - 2, 17, 1, '#4a4e54');
  };
  const x0 = 24; for (let k = 0; k < 3; k++) { car(x0 + k * 32); if (k) r(x0 + k * 32 - 2, y - 8, 2, 4, '#2a2a2a'); }
  nose(x0, -1); nose(x0 + 94, 1);
  return (magPicCache = { u: cv.toDataURL(), w: W });
}
const magPic = () => { const p = magPicUrl(); return '<div class="trainpic"><img src="' + p.u + '" alt="" style="width:100%;max-width:' + p.w * 3 + 'px"></div>'; };

// ---------- panels ----------
function openMagStation(s) {
  let route = [s.id];
  openPanel(() => {
    const st = magStById(s.id); if (!st) return null;
    const M = magData(), others = M.st.filter(q => q.id !== st.id), mine = M.tr.filter(t => trOrders(t).includes(st.id)), R = magLineRoom(st);
    route = route.filter(id => magStById(id));
    const can = route.length >= 2 && G.money >= MAG_TRAIN.price && R.used < R.max;
    return {
      html: `<h3>🚝 ${esc(st.name)}</h3>
      <div class="row muted">A maglev station high up on the guideway, with a lift down to the town. ${st.houses ? (st.pop || 0).toLocaleString('en') + ' people live near it.' : 'No houses near it yet.'}</div>
      <div class="row"><b>Waiting:</b> 🧍 ${Math.floor(st.cargo.pass || 0)} passengers${magServed(st) ? '' : ' <span class="muted">(they come when a train stops here)</span>'}</div>
      ${mine.length ? `<div class="row"><b>Trains:</b></div>` + mine.map(t => `<div class="row">🚝 ${esc(t.name)} <span class="muted">· ${fmt(Math.round(t.profitThis))} this year</span> <button class="chip" data-a="tr" data-v="${t.id}">Open</button></div>`).join('') : ''}
      <div class="row muted">🧲 This line: ${R.used} of ${R.max} train${R.max === 1 ? '' : 's'}. ${R.loops ? '' : 'Only one train fits until you build a 🔁 passing place on the line.'}</div>
      ${magPic()}${vehInfo('maglev')}
      <div class="row"><b>Buy an ${MAG_TRAIN.n}</b> <span class="muted">(${MAG_TRAIN.cap} seats, ${MAG_TRAIN.kmh} km/h, ${fmt(MAG_TRAIN.price)}, ${fmt(MAG_TRAIN.run)}/yr)</span></div>
      ${others.length ? `<div class="row"><b>Route:</b> ${route.map(id => esc(magStById(id).name)).join(' → ')}${route.length > 1 ? ' → back to the start' : ''}</div>
      <div class="row muted">Tap the stations in the order the train should stop:</div>
      <div class="row grid">${others.map(q => `<button class="chip" data-a="add" data-v="${q.id}">＋ ${esc(q.name)}</button>`).join('')}</div>
      <div class="row grid">${route.length > 1 ? '<button class="chip" data-a="undo">↩️ Remove the last</button>' : ''}<button class="chip on" data-a="buy" ${can ? '' : 'disabled style="opacity:.5"'}>🚝 Buy – ${fmt(MAG_TRAIN.price)}</button></div>
      ${R.used >= R.max ? `<div class="row neg">${R.loops ? 'This line has the most trains it can take (2).' : 'One train already runs on this line – build a 🔁 passing place for a second one.'}</div>` : ''}`
      : '<div class="row neg">Build a second maglev station first, and a guideway between them.</div>'}`,
      h: {
        add: v => { if (route[route.length - 1] !== +v) route.push(+v); },
        undo: () => { if (route.length > 1) route.pop(); },
        buy: () => { const tr = buyMaglev(route.map(id => magStById(id))); if (tr) { route = [s.id]; openMagTrain(tr); } },
        tr: v => { const t = magTrById(+v); if (t) openMagTrain(t); },
      },
    };
  }, true);
}
function openMagTrain(t) {
  openPanel(() => {
    const tr = magTrById(t.id); if (!tr) return null;
    const a = magStById(tr.a), b = magStById(tr.b), sell = Math.round(tr.value * Math.max(0.2, 0.6 - (G.day - tr.built) / 360 * 0.05));
    return {
      html: `<h3>🚝 ${esc(tr.name)}</h3>
      ${magPic()}${vehInfo('maglev')}
      <div class="row"><b>Route:</b> ${trOrders(tr).map(id => esc((magStById(id) || {}).name || '?')).join(' → ')}${trOrders(tr).length > 2 ? ' → back to the start' : ''}</div>
      <div class="row"><b>Load:</b> 🧍 ${tr.load} / ${MAG_TRAIN.cap} passengers</div>
      <div class="row"><b>Status:</b> ${tr.status || (tr.state === 'load' ? 'Loading at ' + esc((magStById(tr.at) || {}).name || '?') : 'Heading to ' + esc((magStById(trOrders(tr)[tr.ord]) || {}).name || '?'))}</div>
      <div class="row">Profit this year: <b>${fmt(Math.round(tr.profitThis))}</b> · last year: ${fmt(Math.round(tr.profitLast))} · in total: ${fmt(Math.round(tr.profitAll + tr.profitThis))}</div>
      <div class="row"><button class="chip ${tr._sure ? 'on' : ''}" data-a="sell">${tr._sure ? '⚠️ Sure? Tap to sell' : '💲 Sell (' + fmt(sell) + ')'}</button></div>`,
      h: { sell: () => { if (!tr._sure) { tr._sure = true; setTimeout(() => { tr._sure = false; }, 4000); return; }
        G.money += sell; const M = magData(); M.tr = M.tr.filter(q => q.id !== tr.id); closePanel(); toast(tr.name + ' sold for ' + fmt(sell)); } },
    };
  }, true);
}

// ---------- tools and taps ----------
const magOnTap = onTap;
onTap = function (sxp, syp) {
  const t = s2t(sxp, syp);
  if (inb(t.x, t.y) && !pick && !moveQueue.length) {
    if (tool === 'mstation') return magStationTap(t.x, t.y);
    if (tool === 'mloop') return magLoopTap(t.x, t.y);
    if (tool === 'info' && G.mag) {
      const w = s2w(sxp, syp); let best = null, bd = 16 / Math.min(1, cam.z);
      for (const tr of G.mag.tr) for (const c of magCarSpots(tr)) { const q = iso(c.x, c.y, MAG_Z + 7), d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = tr; } }
      if (best) return openMagTrain(best);
      const o = occ[idx(t.x, t.y)]; if (o && o.k === 'm') return openMagStation(magStById(o.id));
    }
  }
  return magOnTap(sxp, syp);
};
const magSelectTool = selectTool;
selectTool = function (t) {
  magSelectTool(t);
  if (tool === 'maglev') toast(magOpen() ? `🧲 Drag to build maglev guideway (${fmt(COST.mag)}/tile). It stands on pillars over roads, track and water` : '🧲 The maglev comes in ' + MAG_FROM);
  if (tool === 'mloop') toast(magOpen() ? `🔁 Tap a straight bit of guideway for a passing place (${fmt(COST.mloop)}) – then a second train can run on the line` : '🧲 The maglev comes in ' + MAG_FROM, 3500);
  if (tool === 'mstation') toast(magOpen() ? `🚝 Tap a straight bit of guideway to build a maglev station (${fmt(COST.mstation)})` : '🧲 The maglev comes in ' + MAG_FROM);
};
