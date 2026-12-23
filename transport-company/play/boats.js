'use strict';
// ===================== 🚢 More boats, ⛏️ canals, and ships you see at sea =====================
// Boats for freight (barges, tugs with barges, bulk carriers) and for people (ferries, car ferries, hydrofoils,
// cruise ships, sightseeing boats, electric ferries). Harbours now take passengers too. Dig ⛏️ canals from the
// sea inland and build a harbour by the canal. On the big island the ships really sail: you see them go along
// the water from harbour to harbour, round the coast and through the canals.

// ---------- the boats ----------
Object.assign(LINE_MODELS.ship, {
  barge:     { n: 'Canal Barge',      from: 1930, to: 9999, cap: 120, step: 1.5,  price: 0.35, run: 0.4,  only: 'freight' },
  ferry:     { n: 'Passenger Ferry',  from: 1930, to: 1975, cap: 150, step: 1.1,  price: 0.6,  run: 0.7,  only: 'pass' },
  sightsee:  { n: 'Sightseeing Boat', from: 1950, to: 9999, cap: 40,  step: 0.8,  price: 0.25, run: 0.3,  only: 'pass', pay: 1.3 },
  tug:       { n: 'Tug & Barges',     from: 1950, to: 9999, cap: 400, step: 1.3,  price: 0.8,  run: 0.8,  only: 'freight' },
  bulk:      { n: 'Bulk Carrier',     from: 1960, to: 9999, cap: 650, step: 1,    price: 1.5,  run: 1.1,  only: 'freight' },
  carferry:  { n: 'Car Ferry',        from: 1960, to: 9999, cap: 220, step: 1,    price: 1.2,  run: 1 },
  cruise:    { n: 'Cruise Ship',      from: 1960, to: 9999, cap: 800, step: 1.2,  price: 3,    run: 2.2,  only: 'pass', pay: 1.6 },
  hydrofoil: { n: 'Hydrofoil',        from: 1975, to: 9999, cap: 90,  step: 0.45, price: 1.3,  run: 1.3,  only: 'pass' },
  eferry:    { n: 'Electric Ferry',   from: 2015, to: 9999, cap: 200, step: 0.9,  price: 1.6,  run: 0.35, only: 'pass' },
});
for (const k of ['steamer', 'motor', 'container', 'green']) LINE_MODELS.ship[k].only = 'freight';
// ⚓ a freight harbour and 🛳️ a ferry terminal for people: freight boats sail between harbours, people boats between terminals
IND.hamn.acc = FREIGHT.filter(c => c !== 'pass');
IND.hamnpass = { n: 'Ferry Terminal', i: '🛳️', prod: null, acc: ['pass'], hub: 'ship', col: '#8c8a80' };
PAD.hamnpass = '#a8a498'; COST.hamnpass = 30000; HUB_SZ.hamnpass = 2;
SUBMENUS.ports.splice(1, 0, ['hamnpass', '🛳️', 'Ferry terminal']);
SUBMENUS.ports.find(e => e[0] === 'hamn')[2] = 'Freight harbour';
IND.hamn.n = 'Freight Harbour';
function ferryTerminalSprite() {
  return sprite('ihamnpass', 2 * TW + 30, 210, 210 - TH - 10, g => {
    block(g, -0.98, -0.98, 0.98, 0.98, 0, 2, '#a8a498', '#c8c4b8'); // the quay
    for (const [u, v] of [[-0.9, 0.9], [0.9, 0.9], [0.9, -0.9]]) block(g, u - 0.03, v - 0.03, u + 0.03, v + 0.03, 2, 3, '#333');
    shadow(g, -0.85, -0.85, 0.2, -0.05, 0.3);
    block(g, -0.85, -0.85, 0.2, -0.05, 2, 13, '#e8e4d8', '#9ab8d0'); // a light terminal hall with a glass roof
    winY(g, -0.85, 0.2, -0.05, 3, 11, 6, 1, () => '#9cc2de'); winX(g, -0.85, -0.05, 0.2, 3, 11, 5, 1, () => '#9cc2de');
    block(g, -0.45, -0.45, -0.15, -0.15, 15, 5, '#2a6aa8', '#3a7ab8'); // the sign tower
    block(g, 0.35, -0.2, 0.95, 0.05, 2, 6, '#c8c4b8'); block(g, 0.35, -0.2, 0.95, 0.05, 8, 1, '#2a6aa8'); // the covered walkway to the boats
    for (const u of [0.45, 0.65, 0.85]) block(g, u, -0.17, u + 0.02, -0.15, 2, 6, '#5a5a5a');
    for (const [u, v, c] of [[-0.6, 0.4, '#c0392b'], [-0.3, 0.55, '#2a6aa8'], [0.0, 0.4, '#e0a020']]) block(g, u, v, u + 0.12, v + 0.06, 2, 2, c, shade(c, 1.2)); // cars waiting
  });
}
let hubNow = null; // the harbour whose page is open
const shipCargos = m => { const M = LINE_MODELS.ship[m] || {}; const people = hubNow ? hubNow.type === 'hamnpass' : null; if (people === true) return M.only === 'freight' ? [] : ['pass']; if (people === false) return M.only === 'pass' ? [] : FREIGHT.filter(c => c !== 'pass'); return M.only === 'pass' ? ['pass'] : M.only === 'freight' ? FREIGHT.filter(c => c !== 'pass') : ['pass'].concat(FREIGHT.filter(c => c !== 'pass')); };
// what each boat looks like: hull, deck, length, how many decks of cabins, funnel and what it carries on deck
const SHIP_LOOK = {
  steamer:   { hull: '#2a2a2a', deck: '#8a3a2a', L: 0.95, decks: 1, fun: '#1a1a1a', smoke: 1, load: 'box' },
  motor:     { hull: '#2e3440', deck: '#8a3a2a', L: 0.95, decks: 1, fun: '#c0392b', load: 'box' },
  container: { hull: '#2a4a8a', deck: '#5a5e64', L: 1.1, decks: 1, fun: '#c0392b', load: 'cont' },
  green:     { hull: '#e8e8e0', deck: '#2ad0b8', L: 1.1, decks: 1, fun: '#2ad0b8', load: 'cont' },
  barge:     { hull: '#5a3e22', deck: '#6a5040', L: 0.7, decks: 0, low: 1, load: 'heap' },
  tug:       { hull: '#3a3e44', deck: '#4a4e54', L: 1.1, decks: 0, low: 1, load: 'heap', tug: 1 },
  bulk:      { hull: '#7a2a24', deck: '#5a5a5e', L: 1.25, decks: 1, fun: '#e0a020', load: 'hatch' },
  ferry:     { hull: '#2a5a9a', deck: '#e8e8e0', L: 0.9, decks: 2, fun: '#e0a020' },
  carferry:  { hull: '#2a4a8a', deck: '#e8e8e0', L: 1.05, decks: 2, fun: '#c0392b', load: 'cars' },
  cruise:    { hull: '#f2f2ee', deck: '#ffffff', L: 1.35, decks: 3, fun: '#2a68c0' },
  hydrofoil: { hull: '#f0f0ec', deck: '#2a68c0', L: 0.6, decks: 1, foil: 1 },
  sightsee:  { hull: '#2a6a9a', deck: '#9cc2de', L: 0.5, decks: 1, glass: 1 },
  eferry:    { hull: '#f0f0ec', deck: '#2ad0b8', L: 0.95, decks: 2, fun: '#2ad0b8' },
};
function drawShip(L, x, y, dir, broke) {
  const mk = lineModelKey(L), S = SHIP_LOOK[mk] || SHIP_LOOK.motor, f = [Math.cos(dir), Math.sin(dir)], at = k => [x + f[0] * k, y + f[1] * k];
  ISO_ROUND = true;
  try {
    const hh = S.low ? 2.5 : 4;
    isoBox(x, y, dir, S.L, 0.3, 0, hh, S.hull, S.deck);
    if (S.tug) { const t = at(S.L / 2 + 0.12); isoBox(t[0], t[1], dir, 0.22, 0.22, 0, 4, '#c0392b', '#e05a40'); isoBox(t[0], t[1], dir, 0.1, 0.12, 4, 4, '#f0ece0', '#ffffff', '#9cc2de'); }
    if (S.foil) { isoBox(x, y, dir, S.L * 0.8, 0.36, 0, 1, '#5a5e64'); }
    // cabins: one deck on top of the other, at the back (or all along for people boats)
    const people = S.decks >= 2 || S.glass;
    for (let k = 0; k < S.decks; k++) {
      const len = people ? S.L * (0.75 - k * 0.12) : 0.22, c = people ? at(-0.02 * k) : at(-S.L * 0.32);
      isoBox(c[0], c[1], dir, len, 0.24, hh + k * 3.5, 3.5, k % 2 ? '#e8e8e0' : '#f6f4ee', S.glass ? '#9cc2de' : '#ffffff', '#9cc2de');
      if (people) { for (let q = -len / 2 + 0.05; q < len / 2 - 0.05; q += 0.07) sideQuad(c[0], c[1], dir, 0.24, q, q + 0.04, hh + k * 3.5 + 1.2, hh + k * 3.5 + 2.6, '#3a5a7a'); }
    }
    if (S.fun) { const c = at(people ? -S.L * 0.15 : -S.L * 0.32), z = hh + S.decks * 3.5; isoBox(c[0], c[1], dir, 0.07, 0.07, z, 4, S.fun, shade(S.fun, 1.2)); }
    if (S.load === 'cont') for (let q = 0; q < 3; q++) { const c = at(0.05 + q * 0.13); isoBox(c[0], c[1], dir, 0.11, 0.24, hh, 4, ['#c8402a', '#3a8a5a', '#e0a020'][q]); }
    else if (S.load === 'box') { const c = at(0.15); isoBox(c[0], c[1], dir, 0.35, 0.22, hh, 3, CARGO[L.cargo] ? CARGO[L.cargo].c : '#8a6a4a'); }
    else if (S.load === 'heap') { const c = at(S.tug ? -0.05 : 0.05); isoBox(c[0], c[1], dir, S.L * 0.6, 0.22, hh, 1.5, CARGO[L.cargo] ? CARGO[L.cargo].c : '#6a5040'); }
    else if (S.load === 'hatch') for (let q = 0; q < 3; q++) { const c = at(0.05 + q * 0.16); isoBox(c[0], c[1], dir, 0.12, 0.22, hh, 1, '#3a3a3e', '#5a5a5e'); }
    else if (S.load === 'cars') for (let q = 0; q < 3; q++) { const c = at(0.12 + q * 0.09); isoBox(c[0], c[1], dir, 0.07, 0.12, hh + 7, 1.5, ['#c8402a', '#2a6a9a', '#e0a020'][q]); }
  } finally { ISO_ROUND = false; }
  if ((broke || S.smoke) && typeof drawSmoke === 'function') { const c = at(-S.L * 0.32); drawSmoke(c[0], c[1], 12); }
}

// ---------- ⛏️ canals: dig a waterway inland ----------
COST.canal = 2000;
SUBMENUS.ports.push(['canal', '⛏️', 'Canal']);
const boatBuildCost = buildCost;
buildCost = function (kind, i) {
  if (kind === 'canal') { const o = occ[i]; if (G.terrain[i] === 1) return 0; if (o || G.road[i] || G.rail[i] || (typeof magHas === 'function' && magHas(i)) || (G.land && !owned(i))) return -1; return COST.canal + (G.terrain[i] === 2 ? COST.trees : 0); }
  return boatBuildCost(kind, i);
};
const boatApplyBuild = applyBuild;
applyBuild = function (kind, i) {
  if (kind === 'canal') { G.terrain[i] = 1; for (const d of G.inds) if (isHub(d)) delete d.dock; for (let k = 0; k < 9; k++) redrawAround(i % N + (k % 3) - 1, ((i / N) | 0) + ((k / 3) | 0) - 1); waterCache.clear(); return false; }
  return boatApplyBuild(kind, i);
};
const boatSelectTool = selectTool;
selectTool = function (t) { boatSelectTool(t); if (tool === 'canal') toast(`⛏️ Drag to dig a canal (${fmt(COST.canal)}/tile) from the sea inland. Build a ⚓ harbour beside it – roads and track cross it on a 🌉 bridge`, 4000); };

// ---------- ships on the water: the way from harbour to harbour ----------
const waterCache = new Map();
function waterWay(a, b) { // tiles of water from the dock of harbour a to the dock of harbour b, or null
  const pa = hubDock(a), pb = hubDock(b); if (!pa || !pb) return null;
  const s = idx(Math.floor(pa[0]), Math.floor(pa[1])), t = idx(Math.floor(pb[0]), Math.floor(pb[1])), key = s + '>' + t;
  if (waterCache.has(key)) return waterCache.get(key);
  const prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N); let h = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (h < tl) { const c = q[h++]; if (c === t) break; const x = c % N, y = (c / N) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (prev[n] < 0 && G.terrain[n] === 1) { prev[n] = c; q[tl++] = n; } } }
  let out = null;
  if (prev[t] >= 0) { out = []; for (let c = t; c !== s; c = prev[c]) out.push(c); out.push(s); out.reverse(); }
  waterCache.set(key, out); return out;
}
let shipWay = L => { const a = hubOf(L.at === 'a' ? L.a : L.b), b = hubOf(L.at === 'a' ? L.b : L.a); return a && b ? waterWay(a, b) : null; };
// a sea trip is paid and timed by how far the ship really sails
const boatLineSteps = lineSteps;
const SHIP_MIN = 48; // paid for every tile it sails, at least this many
function shipSteps(L) { if (L.kind === 'ship' && !G.world && G.land) { const w = shipWay(L); if (w) return Math.max(SHIP_MIN, w.length) / SEA_TILES; } return null; }
// buying: there must be water all the way, and the boat must be able to carry what was picked
const boatBuyLine = buyLine;
buyLine = function (from, toRef, kind, cargo, model) {
  if (kind === 'ship') {
    const to = hubOf(toRef), m = LINE_MODELS.ship[model] ? model : lineModelsNow('ship').pop();
    if (!shipCargos(m).includes(cargo)) return toast(`${LINE_MODELS.ship[m].n} cannot carry ${CARGO[cargo].n.toLowerCase()}`);
    if (!G.world && G.land && to && !waterWay(from, to)) return toast('⚠️ There is no water all the way between these harbours – dig a ⛏️ canal', 4000);
  }
  return boatBuyLine(from, toRef, kind, cargo, model);
};
// passengers come to a harbour from the houses round it, as at an airport (only when a boat takes people there)
const boatHubsTick = hubsTick;
hubsTick = function (dt) {
  boatHubsTick(dt);
  for (const d of G.inds) {
    if (d.type !== 'hamnpass') continue;
    if (d.popDay == null || G.day - d.popDay > 30) { let pop = 0; for (let y = d.y - 6; y < d.y + 8; y++) for (let x = d.x - 6; x < d.x + 8; x++) { if (!inb(x, y)) continue; const o = occ[idx(x, y)]; if (o && o.k === 'h') pop += tilePop(G.towns[o.t], idx(x, y)); } d.pop = pop; d.popDay = G.day; }
    d.out = d.out || {}; d.out.pass = Math.min(800, (d.out.pass || 0) + d.pop / 24 * 0.12 * dt);
  }
};
// a sailing ship on the map: along its way, as far as the trip has gone
function pushSailing(D, vis) {
  if (G.world || !G.land) return;
  for (const L of lines()) {
    if (L.kind !== 'ship' || L.state !== 'go') continue;
    const w = shipWay(L); if (!w || w.length < 2) continue;
    const tot = L.tot || lineDays(L), f = Math.max(0, Math.min(1, 1 - L.t / tot));
    let pos = f * (w.length - 1);
    if (typeof wayAt === 'function') { const c = wayAt(w, shipBig(L)), s = f * c[c.length - 1]; let j = 0; while (j < c.length - 2 && c[j + 1] < s) j++; pos = j + (c[j + 1] > c[j] ? (s - c[j]) / (c[j + 1] - c[j]) : 0); } // slow in a two-way canal
    const k = Math.min(w.length - 2, Math.floor(pos)), r = Math.min(1, pos - k);
    const a = w[k], b = w[k + 1], ax = a % N + 0.5, ay = ((a / N) | 0) + 0.5, bx = b % N + 0.5, by = ((b / N) | 0) + 0.5;
    const x = ax + (bx - ax) * r, y = ay + (by - ay) * r, dir = Math.atan2(by - ay, bx - ax);
    if (!vis(iso(x, y))) continue;
    let dd = depth(x, y) + 0.3; // under a bridge: drawn before the deck, so the bridge covers it
    if (G.bridges && G.bridges.length) { const tx = Math.floor(x), ty = Math.floor(y); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inb(tx + a, ty + b) && bridgeAt(idx(tx + a, ty + b))) dd = Math.min(dd, depth(tx + a + 0.5, ty + b + 0.5) - 0.45); }
    D.push({ d: dd, fn: () => { const p = iso(x - Math.cos(dir) * 0.5, y - Math.sin(dir) * 0.5); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y); ctx.lineTo(p.x + 4, p.y); ctx.stroke(); drawShip(L, x, y, dir, L.broken > G.day); } });
  }
}
const boatPushLines = pushLines;
pushLines = function (D, vis) { boatPushLines(D, vis); try { pushSailing(D, vis); } catch (e) { gameError(e, 'drawing a ship'); } };
// remember how long the trip is when the ship leaves (so it moves smoothly)
const boatLinesTick = linesTick;
linesTick = function (dt) { const was = new Map(lines().map(L => [L, L.state])); boatLinesTick(dt); for (const L of lines()) if (L.state === 'go' && was.get(L) !== 'go') L.tot = L.t; };

// ---------- canal lanes: ↔ two-way canals for small boats, ➡️ one-way canals for every boat ----------
// A two-way canal has room for two small boats side by side, so they can meet – a big ship fills it and crawls through slowly. A one-way
// canal is one lane, wide enough for any ship, but every boat goes the same way. Tap a canal with the canal tool
// to change it: two-way → one way → the other way → two-way.
const SMALL_BOATS = new Set(['barge', 'sightsee', 'ferry', 'hydrofoil', 'eferry']);
const isSmallBoat = m => SMALL_BOATS.has(m);
const canals = () => G.canal || (G.canal = {});
SUBMENUS.ports.push(['canal1', '➡️', 'One-way']);
SUBMENUS.ports.find(e => e[0] === 'canal')[2] = 'Canal ↔';
const canalBuildCost2 = buildCost;
buildCost = function (kind, i) { return canalBuildCost2(kind === 'canal1' ? 'canal' : kind, i); };
const canalApply2 = applyBuild;
applyBuild = function (kind, i) { return canalApply2(kind === 'canal1' ? 'canal' : kind, i); };
const canalCommit = commitBuild;
commitBuild = function (kind, tiles, confirmed) {
  if (kind !== 'canal' && kind !== 'canal1') return canalCommit(kind, tiles, confirmed);
  const C = canals();
  if (tiles.length === 1 && C[tiles[0]] != null) { // a tap on a canal: change how it runs
    const i = tiles[0], x = i % N, y = (i / N) | 0, alongX = (inb(x - 1, y) && G.terrain[idx(x - 1, y)] === 1) || (inb(x + 1, y) && G.terrain[idx(x + 1, y)] === 1);
    const a = alongX ? 1 : 2, m = C[i];
    C[i] = m === 'two' ? a : m === a ? oppD(a) : 'two';
    waterCache.clear(); redrawAround(x, y);
    return toast(C[i] === 'two' ? '↔️ Two-way canal – small boats can meet here; big ships get through, but very slowly' : '➡️ One-way canal – every boat, all going the same way', 2500);
  }
  const before = new Set(tiles.filter(i => G.terrain[i] === 1));
  const r = canalCommit('canal', tiles, confirmed);
  tiles.forEach((i, k) => {
    if (G.terrain[i] !== 1 || before.has(i)) return; // only the tiles dug now
    if (kind === 'canal') C[i] = 'two';
    else { const n = tiles[k + 1], p = tiles[k - 1]; C[i] = n != null ? dirBetween(i, n) : p != null ? dirBetween(p, i) : 1; }
    redrawAround(i % N, (i / N) | 0);
  });
  waterCache.clear();
  return r;
};
const canalSelect = selectTool;
selectTool = function (t) { canalSelect(t); if (tool === 'canal1') toast(`➡️ Drag a one-way canal (${fmt(COST.canal)}/tile) – boats only go the way you drag. Every ship fits. Tap a canal to change it`, 4000); else if (tool === 'canal') toast(`↔️ Drag a two-way canal (${fmt(COST.canal)}/tile) – small boats can meet; big ships get through but very slowly. Tap a canal to change it`, 4000); };
// may a boat go from tile c into tile n (heading d)?
// a canal dug by a lake or the sea (water on at least 3 sides, some of it natural) is open water: no lanes
function canalMode(i) {
  const C = G.canal, m = C && C[i]; if (m == null) return null;
  const x = i % N, y = (i / N) | 0; let w = 0, nat = 0;
  for (const [a, b] of DIRS) { if (!inb(x + a, y + b)) continue; const j = idx(x + a, y + b); if (G.terrain[j] === 1) { w++; if (C[j] == null) nat++; } }
  return w >= 3 && nat > 0 ? null : m;
}
function canalOk(c, n, d, big) {
  const C = G.canal; if (!C) return true;
  const mc = canalMode(c), mn = canalMode(n);
  if (typeof mn === 'number' && mn !== d) return false;
  if (typeof mc === 'number' && mc !== d) return false;
  return true;
}
// the way through the water now keeps to the canal rules (a ship's size matters)
waterWay = function (a, b, big) {
  const pa = hubDock(a), pb = hubDock(b); if (!pa || !pb) return null;
  const s = idx(Math.floor(pa[0]), Math.floor(pa[1])), t = idx(Math.floor(pb[0]), Math.floor(pb[1])), key = s + '>' + t + (big ? 'B' : 'S');
  if (waterCache.has(key)) return waterCache.get(key);
  const prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N); let h = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (h < tl) { const c = q[h++]; if (c === t) break; const x = c % N, y = (c / N) | 0; for (let d = 0; d < 4; d++) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (prev[n] < 0 && G.terrain[n] === 1 && canalOk(c, n, d, big)) { prev[n] = c; q[tl++] = n; } } }
  let out = null;
  if (prev[t] >= 0) { out = []; for (let c = t; c !== s; c = prev[c]) out.push(c); out.push(s); out.reverse(); }
  waterCache.set(key, out); return out;
};
shipWay = L => { const a = hubOf(L.at === 'a' ? L.a : L.b), b = hubOf(L.at === 'a' ? L.b : L.a); return a && b ? waterWay(a, b, !isSmallBoat(lineModelKey(L))) : null; };
// a big ship may go through a ↔ two-way canal, but only very slowly (it fills the canal): each such tile counts 4
const SLOW_CANAL = 4, slowTile = (i, big) => big && canalMode(i) === 'two';
const wayCum = new WeakMap();
function wayAt(w, big) { // how far along the way each tile is, slow canal tiles counting more
  let c = wayCum.get(w); if (c && c.big === big) return c;
  c = [0]; c.big = big; for (let k = 1; k < w.length; k++) c.push(c[k - 1] + (slowTile(w[k - 1], big) || slowTile(w[k], big) ? SLOW_CANAL : 1));
  wayCum.set(w, c); return c;
}
const wayLen = (w, big) => wayAt(w, big)[w.length - 1] + 1;
const shipBig = L => typeof isSmallBoat === 'function' && !isSmallBoat(lineModelKey(L));
const canalBuy = buyLine;
buyLine = function (from, toRef, kind, cargo, model) {
  if (kind === 'ship' && !G.world && G.land) {
    const to = hubOf(toRef), m = LINE_MODELS.ship[model] ? model : lineModelsNow('ship').pop(), big = !isSmallBoat(m);
    if (to && (!waterWay(from, to, big) || !waterWay(to, from, big))) return toast('⚠️ There is no water there and back – dig a ⛏️ canal', 5000);
  }
  return canalBuy(from, toRef, kind, cargo, model);
};
// how a canal runs, painted on the water: a dashed middle line (two-way) or arrows (one way)
const canalDraw = drawTileRaw;
drawTileRaw = function (x, y) {
  canalDraw(x, y);
  const C = G && G.canal; if (!C || !inb(x, y)) return; const i = idx(x, y), m = canalMode(i); if (m == null || G.terrain[i] !== 1) return;
  const X = x * TS + 16, Y = y * TS + 16;
  sx.save(); sx.setTransform(...isoMat()); sx.translate(X, Y);
  sx.fillStyle = 'rgba(255,255,255,.55)';
  const nb = d => inb(x + DIRS[d][0], y + DIRS[d][1]) ? idx(x + DIRS[d][0], y + DIRS[d][1]) : -1;
  const arrow = (d, o) => { sx.save(); sx.rotate((d - 1) * Math.PI / 2); sx.beginPath(); sx.moveTo(o - 3, -4); sx.lineTo(o + 2, 0); sx.lineTo(o - 3, 4); sx.lineTo(o - 1, 0); sx.closePath(); sx.fill(); sx.restore(); };
  if (m === 'two') { // a dashed line from the middle to every side the canal goes on – it bends round corners
    let ds = [0, 1, 2, 3].filter(d => { const j = nb(d); return j >= 0 && C[j] != null && G.terrain[j] === 1; });
    if (!ds.length) ds = [0, 1, 2, 3].filter(d => { const j = nb(d); return j >= 0 && G.terrain[j] === 1; });
    if (ds.length === 1) ds.push(oppD(ds[0]));
    for (const d of ds) { sx.save(); sx.rotate((d - 1) * Math.PI / 2); for (const k of [2, 10]) sx.fillRect(k, -0.6, 4, 1.2); sx.restore(); }
  } else { // one way: at a corner one arrow comes in and one turns off to the side
    const into = [0, 1, 2, 3].find(d => { const j = nb(d); return j >= 0 && canalMode(j) === oppD(d); });
    if (into != null && oppD(into) !== m) { arrow(oppD(into), -7); arrow(m, 6); }
    else { arrow(m, -7); arrow(m, 5); }
  }
  sx.restore();
};

// the boats on offer at a harbour: only those that can carry what it handles
const termHubOpen = openHub;
openHub = function (d) { hubNow = d; return termHubOpen(d); };
const termModelsNow = lineModelsNow;
lineModelsNow = function (kind) { const all = termModelsNow(kind); if (kind !== 'ship' || !hubNow || !isHub(hubNow)) return all; return all.filter(m => shipCargos(m).length); };

// ---------- 💥 Demolish takes a canal away again: the tile is filled in and becomes grass ----------
const isCanalTile = i => !!(G.canal && G.canal[i] != null && G.terrain[i] === 1 && !occ[i] && !G.road[i] && !G.rail[i] && !(G.bridges && G.bridges.length && bridgeAt(i)));
const canalRivCost = buildCost;
buildCost = function (kind, i) { return kind === 'riv' && isCanalTile(i) ? Math.round(COST.canal / 2) : canalRivCost(kind, i); };
const canalRivApply = applyBuild;
applyBuild = function (kind, i) {
  if (kind !== 'riv' || !isCanalTile(i)) return canalRivApply(kind, i);
  G.terrain[i] = 0; delete G.canal[i]; waterCache.clear(); redrawAround(i % N, (i / N) | 0);
  return false;
};

// ---------- 🏝️ Fill in: water becomes land again ----------
// A canal you dug can be filled in anywhere. Lakes, rivers and the sea only right by the shore: one tile out from
// the land that was there from the start – further out it is too deep.
COST.fill = 4000;
SUBMENUS.ports.push(['fill', '🏝️', 'Fill in']);
const filled = () => G.filled || (G.filled = {});
const waterFree = i => G.terrain[i] === 1 && !occ[i] && !G.road[i] && !G.rail[i] && !(G.bridges && G.bridges.length && bridgeAt(i)) && (!G.land || owned(i));
const isDug = i => !!(G.canal && G.canal[i] != null);
function shoreTile(i) { // natural water next to land that was not filled in
  const x = i % N, y = (i / N) | 0;
  return DIRS.some(([a, b]) => { if (!inb(x + a, y + b)) return false; const n = idx(x + a, y + b); return G.terrain[n] !== 1 && !filled()[n]; });
}
const fillCost = buildCost;
buildCost = function (kind, i) {
  if (kind !== 'fill') return fillCost(kind, i);
  if (G.terrain[i] !== 1) return 0;
  if (!waterFree(i)) return -1;
  if (isDug(i)) return Math.round(COST.canal / 2);
  return shoreTile(i) ? COST.fill : -1;
};
const fillApply = applyBuild;
applyBuild = function (kind, i) {
  if (kind !== 'fill') return fillApply(kind, i);
  if (!isDug(i)) filled()[i] = 1;
  G.terrain[i] = 0; if (G.canal) delete G.canal[i];
  for (const d of G.inds) if (isHub(d)) delete d.dock;
  waterCache.clear(); if (typeof climGreenMap !== 'undefined') climGreenMap = null;
  for (let k = 0; k < 9; k++) redrawAround(i % N + (k % 3) - 1, ((i / N) | 0) + ((k / 3) | 0) - 1);
  return false;
};
const fillCommit = commitBuild;
commitBuild = function (kind, tiles, confirmed) {
  if (kind !== 'fill') return fillCommit(kind, tiles, confirmed);
  const deep = tiles.filter(i => G.terrain[i] === 1 && waterFree(i) && !isDug(i) && !shoreTile(i)).length;
  const ok = tiles.filter(i => buildCost('fill', i) > 0);
  if (deep) toast(`🌊 Too deep to fill in here – lakes, rivers and the sea can only be filled one tile out from the shore. Canals you dug can be filled anywhere.`, 5000);
  if (!ok.length) { if (!deep) toast('Drag over a canal, or over water right by the shore, to fill it in'); return; }
  return fillCommit(kind, ok, true);
};
const fillSelect = selectTool;
selectTool = function (t) { fillSelect(t); if (tool === 'fill') toast(`🏝️ Drag to fill in water: a canal anywhere (${fmt(Math.round(COST.canal / 2))}/tile), lakes and the sea one tile out from the shore (${fmt(COST.fill)}/tile)`, 4500); };
