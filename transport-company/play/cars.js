'use strict';
// ===================== Cars: town traffic =====================
// Private cars drive around on the roads of every town – the more people live there, the more cars.
// They are only for show: they are not saved, earn nothing and never block buses or trucks.
// They keep to the right-hand lane, stay near their own town, wait at closed level crossings and keep
// out of depots, tunnels and bus centrals.

const CAR_PER_PEOPLE = 100, CAR_MAX_TOWN = 35, CAR_SPEED = 1.7;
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
    const b = nx[(Math.random() * nx.length) | 0];
    cars.push({ t: G.towns.indexOf(t), a, b, f: Math.random(), col: CAR_COLS[(Math.random() * CAR_COLS.length) | 0], sp: CAR_SPEED * (0.85 + Math.random() * 0.3), van: Math.random() < 0.18 });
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
function updateCars(dt) {
  if (carsG !== G) { cars = []; carsG = G; carClock = 0; }
  carClock -= dt; if (carClock <= 0) { carClock = 0.5; carCensus(); }
  const closed = G._closed instanceof Set ? G._closed : null;
  for (let k = cars.length - 1; k >= 0; k--) {
    const c = cars[k];
    if (!carRoad(c.a) || !carRoad(c.b)) { cars.splice(k, 1); continue; } // the road was demolished
    if (c.f > 0.55 && closed && closed.has(c.b) && !closed.has(c.a)) continue; // wait at the barrier
    c.f += c.sp * dt;
    while (c.f >= 1) {
      const n = carPick(c, c.a, c.b); if (n < 0) { cars.splice(k, 1); break; }
      c.a = c.b; c.b = n; c.f -= 1;
    }
  }
}
const tickCars = tick;
tick = function (dt) { tickCars(dt); updateCars(dt); };

// ---------- drawing ----------
function pushCars(D, vis) {
  if (carsG !== G) return;
  for (const c of cars) {
    // zooming out thins the traffic: each car fades away at its own zoom, from 1 down to 0.55 (your own vehicles always show)
    if (c.z == null) c.z = 0.55 + Math.random() * 0.37;
    const al = Math.min(1, (cam.z - c.z) / 0.08); if (al <= 0) continue;
    const ax = c.a % N + 0.5, ay = ((c.a / N) | 0) + 0.5, bx = c.b % N + 0.5, by = ((c.b / N) | 0) + 0.5;
    const dx = bx - ax, dy = by - ay, dir = Math.atan2(dy, dx);
    const px = ax + dx * c.f - dy * 0.08, py = ay + dy * c.f + dx * 0.08; // right-hand lane
    if (!vis(iso(px, py))) continue;
    D.push({ d: depth(px, py), fn: () => pitDraw(px, py, () => { const g = ctx.globalAlpha; ctx.globalAlpha = g * al; drawCar(px, py, dir, c); ctx.globalAlpha = g; }) });
  }
}
function drawCar(px, py, dir, c) {
  const p0 = iso(px, py); ctx.save(); ctx.translate(p0.x, p0.y); ctx.scale(VEH_SCALE, VEH_SCALE); ctx.translate(-p0.x, -p0.y);
  const f = [Math.cos(dir), Math.sin(dir)], fv = rotVec(f[0], f[1]);
  if (c.van) {
    const box = [px - f[0] * 0.04, py - f[1] * 0.04], cab = [px + f[0] * 0.12, py + f[1] * 0.12];
    const b = () => isoBox(box[0], box[1], dir, 0.22, 0.15, 1, 7, '#e8e4d8'), k = () => isoBox(cab[0], cab[1], dir, 0.1, 0.15, 1, 6, c.col, null, '#9cc2de');
    if (fv[0] + fv[1] > 0) { b(); k(); } else { k(); b(); }
  } else {
    isoBox(px, py, dir, 0.3, 0.15, 1, 3.6, c.col);                       // the body
    isoBox(px - f[0] * 0.02, py - f[1] * 0.02, dir, 0.15, 0.13, 4.6, 3, '#bfd8e8', shade(c.col, 1.15), '#9cc2de'); // the cabin with windows
  }
  ctx.restore();
}
