'use strict';
// ===================== Cars: town traffic =====================
// Private cars drive around on the roads of every town – the more people live there, the more cars.
// They are only for show: they are not saved, earn nothing and never block buses or trucks.
// They queue behind buses, trucks, trams and each other, give way at crossings and turn in a soft bend.
// They keep to the right-hand lane, stay near their own town, wait at closed level crossings and keep
// out of depots, tunnels and bus centrals.

const CAR_PER_PEOPLE = 100, CAR_MAX_TOWN = 35, CAR_SPEED = 1.05; // a little slower than a bus on a free road
const CAR_SIDE = 0.08; // how far to the right of the middle of the road they drive
const CAR_COLS = ['#c8352a', '#2a5fa8', '#e8e4d8', '#2f2f33', '#3a7a3a', '#d8a02a', '#7a3a8a', '#9aa4ae', '#5ab0c8', '#a0522d'];
let cars = [], carsG = null, carClock = 0;

// Can a car drive on tile i? Roads, but not depots, tunnel portals, bus centrals or goods yards.
function carRoad(i) {
  if (i < 0 || !G.road[i]) return false;
  const o = occ[i]; if (!o) return true;
  if (o.k === 'd' || o.k === 't') return false;
  if (o.k === 's') { const st = stById(o.id); return !!st && st.kind !== 'central' && st.kind !== 'goods'; }
  return true;
}
// The road tiles that belong to a town: those within reach of its houses.
function townRoads(t) {
  if (t._roadsAt === (G.day | 0) && t._roads && t._roadSet instanceof Set) return t._roads; // after loading a save the set is gone (saved as {})
  let r = 3; for (const i of t.houses) r = Math.max(r, Math.abs(i % N - t.x) + Math.abs(((i / N) | 0) - t.y));
  r += 2; const out = [];
  for (let y = t.y - r; y <= t.y + r; y++) for (let x = t.x - r; x <= t.x + r; x++) if (inb(x, y) && Math.abs(x - t.x) + Math.abs(y - t.y) <= r && carRoad(idx(x, y))) out.push(idx(x, y));
  t._roads = out; t._roadSet = new Set(out); t._roadsAt = G.day | 0; t._r = r;
  return out;
}
const carNext = (i) => DIRS.map((d, k) => { const x = i % N + d[0], y = ((i / N) | 0) + d[1]; return inb(x, y) && carRoad(idx(x, y)) ? idx(x, y) : -1; });
// Pick where to go from tile b, having come from a: never back unless it is a dead end, and stay in town.
function carPick(c, a, b) {
  const t = G.towns[c.t], opts = carNext(b).filter(n => n >= 0);
  if (!opts.length) return -1;
  let fwd = opts.filter(n => n !== a); if (!fwd.length) fwd = opts;
  const home = t && t._roadSet instanceof Set ? fwd.filter(n => t._roadSet.has(n)) : fwd;
  const pool = home.length ? home : fwd;
  return pool[(Math.random() * pool.length) | 0];
}
function spawnCar(t) {
  const roads = townRoads(t); if (!roads.length) return;
  for (let k = 0; k < 6; k++) {
    const a = roads[(Math.random() * roads.length) | 0], nx = carNext(a).filter(n => n >= 0);
    if (!nx.length) continue;
    const b = nx[(Math.random() * nx.length) | 0], c = carKind({ t: G.towns.indexOf(t), a, b, f: 0.1 + Math.random() * 0.6, sp: CAR_SPEED * (0.85 + Math.random() * 0.2) });
    c.p = carPick(c, b, a); if (c.p < 0) c.p = b; // where it came from
    const P = carAt(c); if (carNear(P[0], P[1], 0.3)) continue; // not on top of another car or a bus
    cars.push(c);
    return;
  }
}
// Every half day: each town gets the number of cars its size calls for.
function carCensus() {
  G.towns.forEach((t, ti) => {
    if (typeof townOwned === 'function' && !townOwned(t)) return; // no traffic on land you have not bought
    const want = Math.min(CAR_MAX_TOWN, Math.round(townPop(t) / CAR_PER_PEOPLE));
    const mine = cars.filter(c => c.t === ti);
    if (mine.length < want) for (let k = 0; k < Math.min(3, want - mine.length); k++) spawnCar(t);
    else if (mine.length > want) { const drop = mine[0]; cars.splice(cars.indexOf(drop), 1); }
  });
}
// ---------- where a car is ----------
// It drives through one tile at a time (c.a), in from c.p and out to c.b: straight on, or in a soft bend.
function carTurn(c) {
  const ax = c.a % N, ay = (c.a / N) | 0, x1 = ax - c.p % N, y1 = ay - ((c.p / N) | 0), x2 = c.b % N - ax, y2 = ((c.b / N) | 0) - ay;
  return { x: ax + 0.5, y: ay + 0.5, x1, y1, x2, y2, t: x1 * y2 - y1 * x2, back: x1 === -x2 && y1 === -y2 }; // t > 0: right, < 0: left, 0: straight on or back
}
function carAt(c) {
  const T = carTurn(c), s = CAR_SIDE, f = Math.max(0, Math.min(1, c.f)), g = 1 - f;
  const ex = T.x - T.x1 * 0.5 - T.y1 * s, ey = T.y - T.y1 * 0.5 + T.x1 * s, ox = T.x + T.x2 * 0.5 - T.y2 * s, oy = T.y + T.y2 * 0.5 + T.x2 * s; // in and out, in the right-hand lane
  if (!T.t && !T.back) return [ex + (ox - ex) * f, ey + (oy - ey) * f, T.x1, T.y1];
  if (T.back) { // the end of the road: round and back
    const k = 0.75, ax = ex + T.x1 * k, ay = ey + T.y1 * k, bx = ox + T.x1 * k, by = oy + T.y1 * k, q = [g * g * g, 3 * g * g * f, 3 * g * f * f, f * f * f];
    return [q[0] * ex + q[1] * ax + q[2] * bx + q[3] * ox, q[0] * ey + q[1] * ay + q[2] * by + q[3] * oy,
      g * g * (ax - ex) + 2 * g * f * (bx - ax) + f * f * (ox - bx), g * g * (ay - ey) + 2 * g * f * (by - ay) + f * f * (oy - by)];
  }
  const mx = T.x - T.y1 * s - T.y2 * s, my = T.y + T.x1 * s + T.x2 * s; // where the two lanes meet
  return [g * g * ex + 2 * g * f * mx + f * f * ox, g * g * ey + 2 * g * f * my + f * f * oy, g * (mx - ex) + f * (ox - mx), g * (my - ey) + f * (oy - my)];
}
const carBend = T => T.back ? 1.2 : T.t > 0 ? 0.72 : T.t < 0 ? 0.87 : 1; // how long the way through the tile is

// ---------- what is on the road ----------
// Everything that drives there, by tile: { x, y, dx, dy, h: half its length, c: the car (none for your vehicles) }.
let carMap = new Map();
function carPut(o) { const i = idx(Math.floor(o.x), Math.floor(o.y)), l = carMap.get(i); if (l) l.push(o); else carMap.set(i, [o]); }
// Only what can be seen counts: cars and vehicles off the screen are not looked at (old phones need the time).
const carSeen = (c, now) => now - (c.seen || 0) < 2000;
function carScan() {
  carMap = new Map(); const now = performance.now(); if (!cars.some(c => carSeen(c, now))) { for (const c of cars) c.o = null; return; }
  const tb = screenTiles(cam.x, cam.y, cam.x + vw / cam.z, cam.y + vh / cam.z);
  for (const v of G.vehicles) {
    if (v.type === 'tag' || v.state === 'depot' || v.px < tb.x0 - 3 || v.px > tb.x1 + 3 || v.py < tb.y0 - 3 || v.py > tb.y1 + 3) continue;
    const off = v._off == null ? CAR_SIDE : v._off, put = (x, y, a, h) => carPut({ x: x - Math.sin(a) * off, y: y + Math.cos(a) * off, dx: Math.cos(a), dy: Math.sin(a), h });
    if (v.type === 'sparv') {
      let s = 0; for (const L of tramParts(v)) { const m = s + L / 2, p = trailerPt(v, m), q = trailerPt(v, m + 0.05); put(p[0], p[1], s ? Math.atan2(p[1] - q[1], p[0] - q[0]) : v.dir, L / 2); s += L + TRAM_GAP; }
    } else {
      put(v.px, v.py, v.dir, 0.14);
      if (v.type === 'langtradare') { const p = trailerPt(v, 0.21); put(p[0], p[1], Math.atan2(v.py - p[1], v.px - p[0]), 0.13); }
    }
  }
  for (const c of cars) { if (!carSeen(c, now)) { c.o = null; continue; } const P = carAt(c), l = Math.hypot(P[2], P[3]) || 1; c.o = { x: P[0], y: P[1], dx: P[2] / l, dy: P[3] / l, h: (CAR_KINDS[c.k] || CAR_KINDS.sedan).len * VEH_SCALE / 2, c }; if (!c.gone) carPut(c.o); }
}
const carNear = (x, y, r) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const o of carMap.get(idx(Math.floor(x) + a, Math.floor(y) + b)) || []) if (Math.hypot(o.x - x, o.y - y) < r) return true; return false; };
const carCross = i => { let n = 0; for (const k of carNext(i)) if (k >= 0) n++; return n > 2; };
// How far the car can go on (in tiles), and whether one of your vehicles is right on top of it.
function carFree(c) {
  const m = c.o; let free = 9, hit = false; const seen = [c.a, c.b, c.p];
  for (const i of seen) for (const o of carMap.get(i) || []) {
    if (o === m) continue;
    const x = o.x - m.x, y = o.y - m.y, dot = o.dx * m.dx + o.dy * m.dy, side = Math.abs(x * -m.dy + y * m.dx); let on = x * m.dx + y * m.dy;
    if (dot > 0.35) { // the same way as us: queue behind it
      if (side > 0.11 + (1 - dot) * 0.12) continue;
      if (!o.c && Math.abs(on) < o.h + m.h * 0.5) hit = true;
      if (on > 0 || (on === 0 && o.c && cars.indexOf(o.c) < cars.indexOf(c))) free = Math.min(free, on - o.h - m.h - 0.05);
    } else if (dot > -0.5) { // across: stop before it
      if (!o.c && Math.hypot(x, y) < o.h) hit = true;
      if (on > 0 && on < 0.6 && side < o.h + 0.05) free = Math.min(free, on - m.h - 0.09);
    }
  }
  // a crossing: wait outside until nobody else is in the way there
  if (c.f > 0.5 && carCross(c.b)) {
    const bx = c.b % N + 0.5, by = ((c.b / N) | 0) + 0.5; let busy = false;
    for (const i of [c.b, ...carNext(c.b)]) {
      if (i < 0 || i === c.a) continue;
      for (const o of carMap.get(i) || []) {
        const dot = o.dx * m.dx + o.dy * m.dy; if (Math.abs(dot) > 0.8) continue; // with us or towards us in its own lane
        const x = bx - o.x, y = by - o.y;
        if (i === c.b ? x * o.dx + y * o.dy > -0.25 : !o.c && x * o.dx + y * o.dy > 0 && Math.hypot(x, y) < 0.9) { busy = true; break; }
      }
      if (busy) break;
    }
    if (busy) free = Math.min(free, 1 - c.f - m.h - 0.02);
  }
  return hit ? -9 : free;
}
function updateCars(dt) {
  if (carsG !== G) { cars = []; carsG = G; carClock = 0; carMap = new Map(); }
  carScan();
  carClock -= dt; if (carClock <= 0) { carClock = 0.5; carCensus(); }
  const closed = G._closed instanceof Set ? G._closed : null, now = performance.now();
  for (let k = cars.length - 1; k >= 0; k--) {
    const c = cars[k];
    if (c.gone && (c.gone -= dt * 3) <= 0) { cars.splice(k, 1); continue; } // faded away
    if (!carRoad(c.a) || !carRoad(c.b)) { cars.splice(k, 1); continue; } // the road was demolished
    const T = c.o ? carTurn(c) : null, len = T ? carBend(T) : 1; let step = c.sp * (!T ? 1 : T.back ? 0.5 : T.t ? 0.7 : 1) * dt;
    if (c.f > 0.6 && closed && closed.has(c.b) && !closed.has(c.a)) { c.stop = 0; continue; } // wait at the barrier
    if (c.o && !c.gone) { // only cars on the screen need to look out
      const free = carFree(c);
      if (free === -9) { c.gone = 1; continue; } // one of your vehicles came from behind or across: out of its way
      if (free < step) { step = Math.max(0, free); c.stop = (c.stop || 0) + dt; if (c.stop > 4) c.gone = 1; } else c.stop = 0; // stood still for long: it turns off
    }
    c.f += step / len;
    while (c.f >= 1) {
      const rest = (c.f - 1) * len, n = carPick(c, c.a, c.b); if (n < 0) { cars.splice(k, 1); break; }
      c.p = c.a; c.a = c.b; c.b = n; c.f = rest / (T ? carBend(carTurn(c)) : 1);
    }
    if (c.o && !c.gone) { const P = carAt(c), l = Math.hypot(P[2], P[3]) || 1, i = idx(Math.floor(c.o.x), Math.floor(c.o.y)); c.o.x = P[0]; c.o.y = P[1]; c.o.dx = P[2] / l; c.o.dy = P[3] / l; if (idx(Math.floor(P[0]), Math.floor(P[1])) !== i) carPut(c.o); } // the next car sees where it is now
  }
}
const tickCars = tick;
tick = function (dt) { tickCars(dt); updateCars(dt); };

// ---------- the kinds of car ----------
// from, to: the years you see them; n: how common; len: how long. Made up, no real makes.
const CAR_KINDS = {
  sedan:   { from: 1955, to: 9999, n: 5, len: 0.3 },
  oldie:   { from: 1900, to: 1968, n: 9, len: 0.28 },
  bubble:  { from: 1948, to: 1985, n: 4, len: 0.23 },
  finned:  { from: 1953, to: 1975, n: 3, len: 0.35 },
  estate:  { from: 1955, to: 9999, n: 3, len: 0.32 },
  hatch:   { from: 1970, to: 9999, n: 5, len: 0.25 },
  sports:  { from: 1955, to: 9999, n: 1, len: 0.29 },
  open:    { from: 1930, to: 9999, n: 1, len: 0.28 },
  suv:     { from: 1990, to: 9999, n: 5, len: 0.3 },
  pickup:  { from: 1930, to: 9999, n: 2, len: 0.32 },
  van:     { from: 1950, to: 9999, n: 2, len: 0.32 },
  post:    { from: 1930, to: 9999, n: 1, len: 0.28 },
  taxi:    { from: 1930, to: 9999, n: 2, len: 0.3 },
  minibus: { from: 1955, to: 9999, n: 1, len: 0.34 },
  camper:  { from: 1965, to: 9999, n: 1, len: 0.36 },
};
function carKind(c) {
  const y = curYear(), L = Object.keys(CAR_KINDS).filter(k => y >= CAR_KINDS[k].from && y <= CAR_KINDS[k].to); let r = Math.random() * L.reduce((a, k) => a + CAR_KINDS[k].n, 0);
  c.k = L.find(k => (r -= CAR_KINDS[k].n) <= 0) || 'sedan';
  c.col = c.k === 'taxi' ? '#f0c020' : c.k === 'post' ? '#c8352a' : c.k === 'camper' ? '#e8e4d8' : CAR_COLS[(Math.random() * CAR_COLS.length) | 0];
  return c;
}

// ---------- drawing ----------
function pushCars(D, vis) {
  if (carsG !== G) return;
  const now = performance.now();
  for (const c of cars) {
    // zooming out thins the traffic: each car fades away at its own zoom, from 1 down to 0.55 (your own vehicles always show)
    if (c.z == null) c.z = 0.55 + Math.random() * 0.37;
    const al = Math.min(1, (cam.z - c.z) / 0.08) * (c.gone ? Math.max(0, Math.min(1, c.gone)) : 1); if (al <= 0) continue;
    const P = carAt(c), px = P[0], py = P[1], dir = Math.atan2(P[3], P[2]);
    if (!vis(iso(px, py))) continue;
    c.seen = now;
    D.push({ d: depth(px, py), fn: () => pitDraw(px, py, () => { const g = ctx.globalAlpha; ctx.globalAlpha = g * al; drawCar(px, py, dir, c); ctx.globalAlpha = g; }) });
  }
}
function drawCar(px, py, dir, c) {
  const p0 = iso(px, py); ctx.save(); ctx.translate(p0.x, p0.y); ctx.scale(VEH_SCALE, VEH_SCALE); ctx.translate(-p0.x, -p0.y);
  const f = [Math.cos(dir), Math.sin(dir)], fv = rotVec(f[0], f[1]);
  const K = CAR_KINDS[c.k] ? c.k : 'sedan', col = c.col, lt = shade(col, 1.15), glass = '#9cc2de', pane = '#bfd8e8', at = k => [px + f[0] * k, py + f[1] * k], front = fv[0] + fv[1] > 0;
  const box = (k, L, W, z, h, cc, top, fr) => () => { const q = at(k); isoBox(q[0], q[1], dir, L, W, z, h, cc, top, fr); };
  const order = (...p) => (front ? p : p.reverse()).forEach(q => q()); // from the back to the front as it is seen
  if (K === 'van') order(box(-0.04, 0.22, 0.15, 1, 7, '#e8e4d8'), box(0.12, 0.1, 0.15, 1, 6, col, null, glass));
  else if (K === 'post') order(box(-0.04, 0.19, 0.14, 1, 7.5, col, '#e8c030'), box(0.1, 0.09, 0.14, 1, 5, col, lt, glass));
  else if (K === 'camper') order(box(-0.05, 0.26, 0.16, 1, 8.5, '#f0ece0', '#ffffff'), box(0.13, 0.1, 0.15, 1, 5.5, '#d8d4c8', '#e8a060', glass));
  else if (K === 'minibus') { box(0, 0.34, 0.15, 1, 3.6, col)(); box(-0.01, 0.32, 0.145, 4.6, 2.8, pane, '#f0ece0', glass)(); }
  else if (K === 'pickup') { box(0, 0.32, 0.15, 1, 3, col, '#4a4a4a')(); order(box(-0.15, 0.02, 0.15, 4, 1, col), box(0.02, 0.1, 0.14, 4, 3.4, pane, lt, glass), box(0.115, 0.09, 0.15, 4, 0.8, col, lt)); }
  else if (K === 'oldie') { box(0, 0.28, 0.16, 1, 1.8, '#2a2a2c')(); order(box(-0.04, 0.17, 0.13, 2.8, 5.2, col, '#2a2a2c', glass), box(0.095, 0.1, 0.09, 2.8, 2.8, col, lt, '#d8d8d8')); }
  else if (K === 'bubble') { box(0, 0.23, 0.14, 1, 3, col)(); box(-0.01, 0.17, 0.125, 4, 1.4, col, lt)(); box(-0.01, 0.12, 0.11, 5.4, 2, pane, lt, glass)(); }
  else if (K === 'finned') { box(0, 0.35, 0.16, 1, 3.2, col, lt)(); order(() => { for (const w of [-0.065, 0.065]) { const q = at(-0.13); isoBox(q[0] - f[1] * w, q[1] + f[0] * w, dir, 0.08, 0.02, 4.2, 1.3, '#f0ece0'); } }, box(-0.01, 0.15, 0.13, 4.2, 2.6, pane, '#f0ece0', glass)); }
  else if (K === 'estate') { box(0, 0.32, 0.15, 1, 3.4, col)(); box(-0.045, 0.22, 0.13, 4.4, 2.9, pane, lt, glass)(); box(-0.06, 0.13, 0.09, 7.3, 0.8, '#5a4632', '#8a6a4a')(); }
  else if (K === 'hatch') { box(0, 0.25, 0.145, 1, 3.6, col)(); box(-0.035, 0.17, 0.13, 4.6, 3, pane, lt, glass)(); }
  else if (K === 'sports') { box(0, 0.29, 0.15, 1, 2.6, col, lt)(); box(-0.03, 0.12, 0.12, 3.6, 2, '#2e4256', col, glass)(); }
  else if (K === 'open') { box(0, 0.28, 0.145, 1, 3, col, lt)(); order(box(-0.035, 0.12, 0.1, 4, 0.7, '#6a4030', '#a8704a'), box(0.04, 0.02, 0.12, 4, 2, glass)); }
  else if (K === 'suv') { box(0, 0.3, 0.16, 1.6, 4.2, col)(); box(-0.03, 0.21, 0.145, 5.8, 3, '#4a6478', lt, glass)(); }
  else { // sedan and taxi
    box(0, 0.3, 0.15, 1, 3.6, col)(); box(-0.02, 0.15, 0.13, 4.6, 3, pane, lt, glass)();
    if (K === 'taxi') box(-0.02, 0.04, 0.07, 7.6, 1.4, '#ffffff')();
  }
  ctx.restore();
}
