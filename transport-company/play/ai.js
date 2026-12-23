'use strict';
// ===================== 🏢 A rival company =====================
// The first two maps of the island are yours alone. Before the third map is opened the game asks if you want a
// rival; the answer holds for that map and every map opened after it. A rival is a computer-run transport
// company on that map. It has its own money and colour, and builds truck routes between industries: a road,
// a goods yard at each end, a truck depot and trucks. It pays the same prices as you and does not cheat.
// Where you both pick up from the same industry, the cargo is shared by service: the company that comes
// more often with newer vehicles gets the bigger part. Only your own routes count for opening new maps.
// You cannot pull down what the rival owns, and it cannot pull down yours. A rival doing badly can be bought.

const RIVAL_NAMES = ['Tallholm Frakt', 'Kestrel Haulage', 'Bramblewick Transport', 'Saltvik Linjen', 'Quillstone Freight', 'Mossgrove Logistics', 'Pebbleford Carriers'];
const RIVAL_COLS = ['#d0362a', '#8a3ab0', '#e07a14', '#14968a', '#c02a7a', '#5a7a1a', '#2a5ab0'];
const RIVAL_LEVELS = {
  easy:   { n: 'Easy',   money: 120000, every: 120, max: 4,  trucks: 4 },
  normal: { n: 'Normal', money: 250000, every: 75,  max: 7,  trucks: 6 },
  hard:   { n: 'Hard',   money: 450000, every: 45,  max: 12, trucks: 8 },
};
const RIVAL_FROM = 3; // the third map opened is the first that may have a rival

const isRival = o => !!(o && o.own);
const mine = arr => arr.filter(o => !o.own);
function rivalCol() { return G && G.rival ? G.rival.col : '#d0362a'; }
// There can be more than one rival on the island (G.rivals). Everything a rival owns carries its id in .own
// ('ai' for the first one, as in older saves). G.rival is the rival being worked on (or the first one still going).
const allRivals = () => G ? G.rivals || (G.rival ? [G.rival] : []) : [];
const activeRivals = () => allRivals().filter(R => !R.gone);
const rivalOf = o => (o && allRivals().find(R => R.id === o.own)) || G.rival || { name: 'a rival', col: '#d0362a' };
function withRival(R, fn) { const keep = G.rival; G.rival = R; try { return fn(); } finally { G.rival = keep && !keep.gone ? keep : activeRivals()[0] || keep; } }

// ---------- money: what the rival earns and spends is kept apart from yours ----------
function asRival(fn) {
  const R = G.rival; if (!R) return fn();
  const m = G.money, inc = G.incomeYear, cost = G.costYear, f0 = fxs.length;
  G.money = R.money;
  try { return fn(); } finally {
    R.money = G.money; R.income += G.incomeYear - inc; R.cost += G.costYear - cost;
    G.money = m; G.incomeYear = inc; G.costYear = cost;
    for (let k = f0; k < fxs.length; k++) fxs[k].col = R.col; // its takings float up in its colour
  }
}
const updateVehicleAI = updateVehicle;
updateVehicle = function (v, dt) { return v.own ? withRival(rivalOf(v), () => asRival(() => updateVehicleAI(v, dt))) : updateVehicleAI(v, dt); };

// ---------- cargo is shared by service where both companies pick up ----------
// How good a station's service is (0..1): how lately a vehicle came, and how new the vehicles are.
function stRating(s) {
  const since = G.day - (orElse(s.lastVisit, -999)), visit = Math.max(0, Math.min(1, 1 - since / 30));
  const vs = G.vehicles.filter(v => v.orders.includes(s.id));
  const age = vs.length ? vs.reduce((a, v) => a + Math.min(1, ageOf(v) / 10), 0) / vs.length : 1;
  return Math.max(0.05, 0.2 + 0.55 * visit + 0.25 * (1 - age));
}
const distributeAI = distribute;
distribute = function (ind, c, amt) {
  const sts = G.stations.filter(s => s.inds.includes(ind.id) && s.want.has(c));
  if (!sts.some(s => s.own) || sts.every(s => s.own)) return distributeAI(ind, c, amt);
  ind.mProd += amt; ind.mTrans += amt;
  const w = sts.map(stRating), sum = w.reduce((a, b) => a + b, 0);
  sts.forEach((s, k) => addCargo(s, c, amt * w[k] / sum));
};
// What share each company gets of a cargo at an industry, for the panels.
function shareAt(ind, c) {
  const sts = G.stations.filter(s => s.inds.includes(ind.id) && s.want.has(c));
  let me = 0, it = 0; for (const s of sts) { const r = stRating(s); if (s.own) it += r; else me += r; }
  return me + it ? { me: me / (me + it), it: it / (me + it) } : null;
}

// ---------- what the rival owns cannot be pulled down ----------
let aiSetOf = null, aiSetN = -1, aiSet = null;
const aiRoadSet = () => { const a = G.aiRoad || (G.aiRoad = []); if (aiSetOf !== a || aiSetN !== a.length) { aiSet = new Set(a); aiSetOf = a; aiSetN = a.length; } return aiSet; };
const buildCostAI = buildCost;
buildCost = function (kind, i) {
  if (kind === 'riv' && G.rival) {
    const o = occ[i];
    if (o && o.k === 's' && isRival(stById(o.id))) return -1;
    if (o && o.k === 'd' && isRival(depById(o.id))) return -1;
    if (aiRoadSet().has(i)) return -1;
  }
  return buildCostAI(kind, i);
};

// ---------- the rival's own things look and behave as theirs ----------
const openStationAI = openStation, openVehicleAI = openVehicle, openDepotAI = openDepot;
openStation = function (st) { return st && st.own ? openRivalThing(st, 'station') : openStationAI(st); };
openVehicle = function (v) { return v && v.own ? openRivalThing(v, 'vehicle') : openVehicleAI(v); };
openDepot = function (d) { return d && d.own ? openRivalThing(d, 'depot') : openDepotAI(d); };
function openRivalThing(o, what) {
  const R = rivalOf(o);
  openPanel(() => {
    const list = obj => Object.keys(obj || {}).filter(c => obj[c] >= 1).map(c => `${CARGO[c].i} ${Math.floor(obj[c])}`).join(' · ') || '<span class="muted">nothing</span>';
    const route = what === 'vehicle' ? o.orders.map(id => { const s = stById(id); return s ? esc(s.name) : '?'; }).join(' ⇄ ') : '';
    return {
      html: `<h3><span style="color:${R ? R.col : '#d0362a'}">■</span> ${esc(o.name)}</h3>
      <div class="row">Belongs to <b style="color:${R ? R.col : '#d0362a'}">${esc(R ? R.name : 'a rival')}</b> – you cannot use or pull it down.</div>
      ${what === 'station' ? `<div class="row"><b>Waiting:</b> ${list(o.cargo)}</div><div class="row muted">Service: ${Math.round(stRating(o) * 100)}% – the better the service, the more of the cargo it gets.</div>` : ''}
      ${what === 'vehicle' ? `<div class="row">${CARGO[o.cargo].i} ${CARGO[o.cargo].n} · ${route}</div><div class="row muted">Load ${o.load}/${capOf(o)}</div>` : ''}
      <div class="row grid"><button class="chip" data-a="co">🏢 Companies</button></div>`,
      h: { co: () => openCompanies() },
    };
  }, true);
}
const onTapAI = onTap;
onTap = function (sxp, syp) {
  if (pick && G.rival) { const t = s2t(sxp, syp); if (inb(t.x, t.y)) { const st = stationAt(t.x, t.y); if (st && st.own) return toast(`That stop belongs to ${esc(rivalOf(st).name)} – use your own`); } }
  return onTapAI(sxp, syp);
};

// ---------- a road the rival can build: A* from one tile to another ----------
function rivalRoad(from, to, maxCost = 1e9) {
  const NN = N * N, g = new Float64Array(NN).fill(Infinity), prev = new Int32Array(NN).fill(-1), done = new Uint8Array(NN);
  const tx = to % N, ty = (to / N) | 0, hh = i => (Math.abs(i % N - tx) + Math.abs(((i / N) | 0) - ty));
  // a small binary heap of [priority, tile]
  const H = [], push = e => { H.push(e); let k = H.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === k) break; [H[m], H[k]] = [H[k], H[m]]; k = m; } } return top; };
  push([hh(from), from]); g[from] = 0; let n = 0;
  const step = i => {
    if (i === to) return 1;
    if (G.road[i]) { const o = occ[i]; return o && o.k === 'h' ? -1 : 1; } // follow roads that are there
    const o = occ[i]; if (o) return -1;
    const c = buildCostAI('road', i); if (c < 0) return -1;
    return 3 + (G.terrain[i] === 2 ? 0.5 : 0) + (G.rail[i] ? 4 : 0);
  };
  while (H.length && n++ < 40000) {
    const [, c] = pop();
    if (done[c]) continue; done[c] = 1;
    if (c === to) break;
    const x = c % N, y = (c / N) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const i = idx(nx, ny);
      if (done[i]) continue; const s = step(i); if (s < 0) continue;
      const ng = g[c] + s; if (ng < g[i] && ng < maxCost) { g[i] = ng; prev[i] = c; push([ng + hh(i), i]); }
    }
  }
  if (prev[to] < 0 && to !== from) return null;
  const path = []; for (let c = to; c !== from; c = prev[c]) path.push(c); path.push(from);
  return path.reverse();
}
const roadCostOf = path => path.reduce((a, i) => a + (G.road[i] ? 0 : Math.max(0, buildCostAI('road', i))), 0);

// ---------- choosing a route ----------
const freeSpot = i => G.terrain[i] !== 1 && !occ[i] && !G.rail[i];
// The tiles where a goods yard would reach this industry, the ones nearest to `toward` first.
function yardSpots(d, toward) {
  const z = indSz(d), out = [];
  for (let y = d.y - 3; y < d.y + z + 3; y++) for (let x = d.x - 3; x < d.x + z + 3; x++) if (inb(x, y) && freeSpot(idx(x, y))) out.push(idx(x, y));
  out.sort((a, b) => Math.hypot(a % N - toward[0], ((a / N) | 0) - toward[1]) - Math.hypot(b % N - toward[0], ((b / N) | 0) - toward[1]));
  return out.slice(0, 4);
}
let RIVAL_REACH = 46; // how long a truck route may be; longer only when nothing nearer can be built (see rivalTurn)
const truckCargos = () => VT.lastbil.cargos;
function routeIdeas() {
  const R = G.rival, out = [], cg = truckCargos();
  for (const d of G.inds) {
    const D = IND[d.type]; if (!D.prod || D.hub) continue;
    const made = D.acc.length ? d.lProd : d.rate; if (made < 15) continue;
    for (const c of prodsOf(D)) {
      if (!cg.includes(c) || R.routes.some(r => r.src === d.id && r.cargo === c)) continue;
      for (const e of G.inds) {
        const E = IND[e.type]; if (e === d || E.hub || !E.acc.includes(c)) continue;
        const dist = Math.abs(e.x - d.x) + Math.abs(e.y - d.y); if (dist < 10 || dist > RIVAL_REACH) continue;
        const theirs = G.stations.some(s => !s.own && s.inds.includes(d.id) && s.want.has(c));
        const score = made * CARGO[c].rate * dist / (3000 + dist * 400) * (theirs ? 0.55 : 1) * (0.8 + Math.random() * 0.4);
        out.push({ d, e, c, dist, score });
      }
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}
// Work out where everything goes for one idea, and what it costs. null if it cannot be built.
function planRoute(idea) {
  const { d, e } = idea, zd = indSz(d) / 2, ze = indSz(e) / 2;
  const As = yardSpots(d, [e.x + ze, e.y + ze]), Bs = yardSpots(e, [d.x + zd, d.y + zd]);
  for (const [ka, kb] of [[0, 0], [1, 1], [0, 1], [1, 0]]) {
    const a = As[ka], b = Bs[kb]; if (a == null || b == null || a === b) continue;
    const path = rivalRoad(a, b); if (!path || path.length > idea.dist * 2.2 + 12) continue;
    // the depot: a free tile right next to the road, near the first yard
    let dep = -1;
    for (const p of path.slice(0, 8)) { for (const [dx, dy] of DIRS) { const x = p % N + dx, y = ((p / N) | 0) + dy; if (!inb(x, y)) continue; const i = idx(x, y); if (i !== a && i !== b && !path.includes(i) && freeSpot(i) && !G.road[i]) { dep = i; break; } } if (dep >= 0) break; }
    if (dep < 0) continue;
    const inner = path.slice(1, -1);
    const cost = roadCostOf(inner) + 2 * COST.gyard + COST.tdepot + 2 * VT.lastbil.price + [a, b, dep].filter(i => G.terrain[i] === 2).length * COST.trees;
    return Object.assign({ a, b, dep, path: inner, cost }, idea);
  }
  return null;
}

// ---------- building ----------
function rivalLay(path) {
  const R = G.rival, own = G.aiRoad || (G.aiRoad = []);
  for (const i of path) {
    if (G.road[i]) continue;
    const c = buildCostAI('road', i); if (c < 0 || occ[i]) return false;
    spend(c); applyBuild('road', i); own.push(i); (R.road || (R.road = [])).push(i);
  }
  void R; return true;
}
function rivalYard(i, d) {
  const R = G.rival, x = i % N, y = (i / N) | 0;
  spend(COST.gyard + (G.terrain[i] === 2 ? COST.trees : 0));
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  G.road[i] = 1;
  let name = d.name + ' Yard'; if (G.stations.some(s => s.name === name)) name += ' ' + (G.stations.length + 1);
  const st = { id: G.nextId++, name, x, y, net: 'road', kind: 'goods', own: 'ai', cargo: {}, houses: 0, inds: [], towns: [], lastVisit: G.day, want: new Set() };
  st.own = R.id || 'ai';
  G.stations.push(st); occ[i] = { k: 's', id: st.id }; catchment(st); redrawAround(x, y);
  return st;
}
function rivalDepot(i) {
  const R = G.rival, x = i % N, y = (i / N) | 0;
  spend(COST.tdepot + (G.terrain[i] === 2 ? COST.trees : 0));
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  G.road[i] = 1;
  const dep = { id: G.nextId++, x, y, net: 'road', kind: 'truck', own: R.id || 'ai', name: R.name + ' Depot ' + (G.depots.filter(q => q.own).length + 1) };
  G.depots.push(dep); occ[i] = { k: 'd', id: dep.id }; redrawAround(x, y);
  return dep;
}
function rivalTruck(dep, a, b, c, first) {
  const R = G.rival, T = VT.lastbil; if (G.money < T.price) return null;
  spend(T.price); R.trucks = (R.trucks || 0) + 1;
  const v = { id: G.nextId++, name: R.name + ' Truck ' + R.trucks, type: 'lastbil', model: null, cargo: c, wagons: 0, own: R.id || 'ai',
    orders: [a.id, b.id], ord: first ? 0 : 1, px: dep.x + 0.5, py: dep.y + 0.5, dir: 0, state: 'moving', timer: 0, at: null,
    load: 0, loadFrom: null, loadDay: 0, profitThis: 0, profitLast: 0, status: '', value: T.price, full: false, path: null, trail: [], wait: 0, fresh: false, built: G.day };
  G.vehicles.push(v); recalcWants();
  return v;
}
function buildRivalRoute(p) {
  const R = G.rival;
  return asRival(() => {
    if (G.money < p.cost) return false;
    if (!rivalLay(p.path)) return false;
    const A = rivalYard(p.a, p.d), B = rivalYard(p.b, p.e), dep = rivalDepot(p.dep);
    rivalTruck(dep, A, B, p.c, true); rivalTruck(dep, A, B, p.c, false);
    R.routes.push({ src: p.d.id, dst: p.e.id, cargo: p.c, a: A.id, b: B.id, dep: dep.id, built: G.day });
    fx(A.x, A.y, '🏢', R.col);
    toast(`🏢 <b style="color:${R.col}">${esc(R.name)}</b> opens a truck route: ${CARGO[p.c].i} ${esc(p.d.name)} → ${esc(p.e.name)}`, 4500);
    return true;
  });
}
// Keep the routes going: more trucks where cargo piles up, new roads where one was cut, repairs when due.
function tendRoutes() {
  const R = G.rival, L = RIVAL_LEVELS[R.level] || RIVAL_LEVELS.normal;
  asRival(() => {
    for (const r of R.routes) {
      const A = stById(r.a), B = stById(r.b), dep = depById(r.dep); if (!A || !B || !dep) continue;
      if (!bfs(idx(A.x, A.y), idx(B.x, B.y), 'road')) { const p = rivalRoad(idx(A.x, A.y), idx(B.x, B.y)); if (p && G.money > roadCostOf(p) + 5000) rivalLay(p.slice(1, -1)); }
      const n = G.vehicles.filter(v => v.own && v.orders[0] === A.id).length;
      if ((A.cargo[r.cargo] || 0) > VT.lastbil.cap * 3 && n < L.trucks && G.day - (r.added || r.built) > 90 && G.money > VT.lastbil.price + 25000) { rivalTruck(dep, A, B, r.cargo, n % 2 === 0); r.added = G.day; }
    }
    for (const v of G.vehicles) if (v.own && isWorn(v)) { const c = repairCost(v); if (G.money > c) { spend(c); v.lastFix = G.day; v.profitThis -= c; } }
  });
}
function rivalTurn() {
  const R = G.rival; if (!R || R.gone) return;
  const L = RIVAL_LEVELS[R.level] || RIVAL_LEVELS.normal;
  tendRoutes();
  if (G.day < R.next) return;
  R.next = G.day + L.every * (0.7 + Math.random() * 0.6);
  if (R.routes.length >= L.max || R.money < 40000) return;
  // short routes first; if none can be built on its land, longer ones – or it would sit there and never build
  for (const reach of [46, 110]) {
    let ideas; RIVAL_REACH = reach; try { ideas = routeIdeas(); } finally { RIVAL_REACH = 46; }
    for (const idea of ideas.slice(0, 4)) {
      const p = planRoute(idea); if (!p) continue;
      if (p.cost > R.money - 10000) continue;
      if (buildRivalRoute(p)) return;
    }
  }
}
const tickAI = tick;
tick = function (dt) {
  const m0 = Math.floor(G.day / 30), y0 = Math.floor(G.day / 360);
  tickAI(dt);
  const m1 = Math.floor(G.day / 30) !== m0, y1 = Math.floor(G.day / 360) !== y0; if (!m1 && !y1) return;
  for (const R of activeRivals()) withRival(R, () => { // every rival still going takes its turn
    if (m1) rivalTurn();
    if (y1) { R.profitLast = R.income - R.cost; R.income = 0; R.cost = 0; }
  });
};

// ---------- a new rival on a map ----------
function newRival() {
  const W = G.world, L = RIVAL_LEVELS[W.rivalLevel] || RIVAL_LEVELS.normal, k = W.rivalN = (W.rivalN || 0) + 1;
  G.rival = { name: RIVAL_NAMES[(k - 1) % RIVAL_NAMES.length], col: RIVAL_COLS[(k - 1) % RIVAL_COLS.length], level: W.rivalLevel || 'normal',
    money: L.money, income: 0, cost: 0, profitLast: 0, routes: [], trucks: 0, next: G.day + 15, since: G.day };
  G.aiRoad = G.aiRoad || [];
  toast(`🏢 <b style="color:${G.rival.col}">${esc(G.rival.name)}</b> has started up on this map and is after the same cargo as you!`, 5000);
}
// Before the third map: ask once if rivals should come. The answer holds for every new map after it.
function askRival(go) {
  const W = G.world; let lvl = 'normal';
  openPanel(() => ({
    html: `<h3>🏢 A rival company?</h3>
    <div class="row">From this map on, a <b>rival transport company</b> can start up on every new map you open. It builds its own truck routes between the industries and competes with you for the cargo.</div>
    <div class="row muted">Where you both pick up at the same industry, the company with the better service (pickups more often, newer trucks) gets more of it. Only your own routes count for opening new maps.</div>
    <div class="row grid">${Object.keys(RIVAL_LEVELS).map(k => `<button class="chip ${lvl === k ? 'on' : ''}" data-a="lvl" data-v="${k}">${RIVAL_LEVELS[k].n}<br><small>${fmt(RIVAL_LEVELS[k].money)} to start</small></button>`).join('')}</div>
    <button class="big" data-a="yes">🏢 Yes, bring on a rival</button>
    <div class="row grid"><button class="chip" data-a="no">No rivals – the island is mine</button></div>
    <div class="row muted">Your choice holds for this map and every map you open after it. The two maps you have stay as they are.</div>`,
    h: {
      lvl: v => { lvl = v; },
      yes: () => { W.rivalOn = true; W.rivalLevel = lvl; closePanel(); go(); },
      no: () => { W.rivalOn = false; closePanel(); go(); },
    },
  }), true);
}
const switchMapAI = switchMap;
switchMap = function (k) {
  const W = worldInit(), fresh = !W.maps[k] && k !== W.active, nOpen = W.open.filter(Boolean).length;
  if (fresh && nOpen >= RIVAL_FROM && W.rivalOn == null) return askRival(() => switchMap(k));
  const r = switchMapAI(k);
  if (fresh && W.rivalOn && nOpen >= RIVAL_FROM && !G.rival) newRival();
  return r;
};

// ---------- 🏢 the companies, side by side, and buying the rival ----------
function rivalWorth(R) {
  let w = Math.max(0, R.money); const its = o => o.own && o.own === (R.id || 'ai');
  for (const v of G.vehicles) if (its(v)) w += sellValue(v);
  w += G.stations.filter(its).length * COST.gyard * 0.5 + G.depots.filter(its).length * COST.tdepot * 0.5 + (R.road || G.aiRoad || []).length * COST.road * 0.5;
  return Math.round(w / 1000) * 1000;
}
const rivalWeak = R => R.money < 30000 || (G.day - R.since > 360 && R.profitLast < 0);
const buyPrice = R => Math.max(50000, rivalWorth(R) * (rivalWeak(R) ? 1 : 2));
function servedBy(own) {
  let n = 0;
  for (const d of G.inds) { const D = IND[d.type]; if (D.hub) continue; if (G.stations.some(st => !!st.own === own && st.inds.includes(d.id) && G.vehicles.some(v => !!v.own === own && v.orders.includes(st.id) && (prodsOf(D).includes(v.cargo) || D.acc.includes(v.cargo))))) n++; }
  return n;
}
function openCompanies() {
  let sure = false;
  openPanel(() => {
    const R = G.rival; if (!R) return null;
    const me = mine(G.vehicles), it = G.vehicles.filter(v => v.own), all = G.inds.filter(d => !IND[d.type].hub).length;
    const shared = [];
    for (const r of R.routes) { const d = G.inds[r.src]; if (!d) continue; const s = shareAt(d, r.cargo); if (s && s.me > 0) shared.push(`${CARGO[r.cargo].i} ${esc(d.name)}: you ${Math.round(s.me * 100)}% · ${esc(R.name)} ${Math.round(s.it * 100)}%`); }
    const price = buyPrice(R);
    return {
      html: `<h3>🏢 Companies on the ${MAP_NAMES[G.world.active]}</h3>
      <div class="row"><b>${esc(G.company)}</b> (you): ${me.length} vehicles · ${servedBy(false)}/${all} industries served</div>
      <div class="row"><b style="color:${R.col}">■ ${esc(R.name)}</b> <span class="muted">(${RIVAL_LEVELS[R.level].n})</span>: ${R.gone ? 'bought by you' : `${it.length} trucks · ${R.routes.length} routes · ${servedBy(true)}/${all} industries served`}</div>
      ${R.gone ? '' : `<div class="row">Their cash: <b>${fmt(R.money)}</b> · profit last year: <b class="${R.profitLast >= 0 ? 'pos' : 'neg'}">${fmt(R.profitLast)}</b> · this year: <b>${fmt(R.income - R.cost)}</b></div>
      <div class="row"><b>Shared cargo:</b> ${shared.length ? shared.join('<br>') : '<span class="muted">you do not pick up at the same industries yet</span>'}</div>
      <div class="row muted">The better service gets more of a shared cargo: come often, with newer vehicles.</div>
      <div class="row">${rivalWeak(R) ? `${esc(R.name)} is doing badly – you can buy it out cheaply.` : `${esc(R.name)} is doing well – buying it out costs twice what it is worth.`}</div>
      <button class="big" data-a="buy" ${G.money >= price ? '' : 'disabled style="opacity:.5"'}>${sure ? '⚠️ Sure? Tap again' : '💼 Buy out ' + esc(R.name)} – ${fmt(price)}</button>
      <div class="row muted">You get its trucks, yards, depots and roads, and its cash.</div>`}`,
      h: { buy: () => { if (G.money < price) return; if (!sure) { sure = true; setTimeout(() => { sure = false; }, 4000); return; } buyRival(price); } },
    };
  }, true);
}
function buyRival(price) {
  const R = G.rival;
  spend(price); G.money += Math.max(0, R.money);
  const id = R.id || 'ai', its = o => o.own === id;
  for (const v of G.vehicles) if (its(v)) { delete v.own; v.name = v.name.replace(R.name + ' ', ''); }
  for (const s of G.stations) if (its(s)) delete s.own;
  for (const d of G.depots) if (its(d)) delete d.own;
  const gone = new Set(R.road || G.aiRoad || []); G.aiRoad = (G.aiRoad || []).filter(i => !gone.has(i)); aiSetOf = null;
  R.gone = true; R.money = 0; recalcWants();
  toast(`💼 You bought ${esc(R.name)}! Its trucks, trains and stations are yours now`, 4500);
}

// ---------- the rest of the game only counts what is yours ----------
const industryStatsAI = industryStats;
industryStats = function (m) {
  if (!m.rival) return industryStatsAI(m);
  return industryStatsAI(Object.assign({}, m, { stations: m.stations.filter(s => !s.own), vehicles: m.vehicles.filter(v => !v.own) }));
};
const mapRateAI = mapRate;
mapRate = vs => mapRateAI(vs.filter(v => !v.own));
const afterLoadAI = afterLoad;
afterLoad = function () {
  aiSetOf = null;
  // older saves had one rival: it gets the id 'ai' (what its things carry) and its land and roads
  if (G.rival && !G.rivals) G.rivals = [G.rival];
  if (G.rivals) {
    G.rivals.forEach((R, k) => { if (!R.id) R.id = k ? 'ai' + (k + 1) : 'ai'; });
    const R0 = G.rivals[0]; if (G.rivals.length === 1) { if (!R0.plots && G.land && G.land.rival) R0.plots = G.land.rival; if (!R0.road) R0.road = (G.aiRoad || []).slice(); }
    G.rival = (G.rival && G.rivals.find(R => R.id === G.rival.id)) || activeRivals()[0] || G.rivals[G.rivals.length - 1];
  }
  return afterLoadAI();
};
