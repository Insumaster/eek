'use strict';
// ===================== Pixel Transport Company =====================
const N = 384, TS = 32, TW = 64, TH = 32, OX = N * TW / 2;
const GAME_NAME = "Pixel Transport Company", VERSION = "beta 0.47", BUILD = "2026-12-31", STUDIO = "PIXEL GAMES by EEK";
const TOWNS_PER_MAP = 10; // a 128 x 128 map
const bigList = l => l.concat(typeof regionExtra === 'function' ? regionExtra() : []); // 20 industries per map: the 15 of the region and 5 more
const BLOCKER = new WeakMap(); // road vehicle -> the one it waits behind; kept out of G, because two that wait for each other cannot be saved as JSON
const SAVE_KEY = 'ptc_slot_', META_KEY = 'ptc_meta_', SAVE_VERSION = 1, SLOTS = 3;
let SLOT = 1;
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const $ = s => document.querySelector(s);
const fmt = n => (n < 0 ? '-€' : '€') + Math.abs(Math.round(n)).toLocaleString('en-US');
// Short money for the top bar: in full up to a million, then €1.02M
const fmtShort = n => Math.abs(n) < 1e6 ? fmt(n) : (n < 0 ? '-€' : '€') + (Math.floor(Math.abs(n) / 1e4) / 100).toFixed(2) + 'M';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const R = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));
const idx = (x, y) => y * N + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SPEEDS = [0, 1, 3, 8];
const GAME_PACE = 0.6; // game days per real second at 1× – everything moves calmer (a year is about 10 minutes)
const SPEED_ICON = ['⏸', '▶', '⏩', '⏭']; // the speed button shows one of these

const CARGO = {
  pass:     { n: 'Passengers', i: '🧍', rate: 1.0, c: '#e8d04a' },
  kol:      { n: 'Coal',         i: '⚫', rate: 2.0, c: '#2b2b2b' },
  timmer:   { n: 'Timber',      i: '🪵', rate: 2.0, c: '#8b5a2b' },
  spannmal: { n: 'Grain',    i: '🌾', rate: 2.0, c: '#e0b84a' },
  varor:    { n: 'Goods',       i: '📦', rate: 2.6, c: '#c0603a' },
};
const IND = {
  kolgruva:  { n: 'Coal Mine',         i: '⛏️', prod: 'kol',      acc: [],           col: '#5a5550' },
  kraftverk: { n: 'Power Station',        i: '⚡', prod: null,       acc: ['kol'],      col: '#6f6a86' },
  skog:      { n: 'Forest',        i: '🌲', prod: 'timmer',   acc: [],           col: '#2e5a2c' },
  sagverk:   { n: 'Sawmill',          i: '🔨', prod: 'varor',    acc: ['timmer'],   col: '#9a6a36' },
  gard:      { n: 'Farm',             i: '🌾', prod: 'spannmal', acc: [],           col: '#a89a3e' },
  kvarn:     { n: 'Food Factory', i: '🍞', prod: 'varor',    acc: ['spannmal'], col: '#9a4a48' },
};
const VT = {
  buss:    { n: 'Bus',    i: '🚌', net: 'road', cap: 30, speed: 1.6, price: 15000, run: 2000, cargos: ['pass'], col: '#e0a020' },
  lastbil: { n: 'Truck', i: '🚚', net: 'road', cap: 20, speed: 1.4, price: 18000, run: 2500, cargos: ['kol', 'timmer', 'spannmal', 'varor'], col: '#3070c0' },
  // a road train: a truck with a box and a trailer behind it – more than twice the load, a little slower
  langtradare: { n: 'Road Train', i: '🚛', net: 'road', cap: 45, speed: 1.25, price: 42000, run: 5200, cargos: ['kol', 'timmer', 'spannmal', 'varor'], col: '#c8402a' },
  tag:     { n: 'Train',     i: '🚂', net: 'rail', cap: 40, speed: 2.6, price: 50000, wagonPrice: 7000, run: 7000, wagonRun: 800, cargos: ['pass', 'kol', 'timmer', 'spannmal', 'varor'], col: '#c03030' },
};
const COST = { fstation: 5000, depot: 8000, rdepot: 6000, rivDepot: 1000, road: 250, rail: 500, crossing: 200, trees: 50, rstation: 4000, gyard: 5000, tdepot: 7000, tstation: 6000, rivTrack: 100, rivHouse: 500, rivStation: 1000 };

let G = null;          // game state
const baseYear = () => (G && G.startYear) || 1950; // the year the game started: 1930 or 1950
let occ = [];          // tile occupancy (rebuilt from G)
let seeThrough = false; // 👻 houses and trees drawn faint, so track and stations are easy to build in towns
let tool = 'info', speed = 1, pick = null, selSt = null, selVeh = null, follow = null;
// Trains, buses and trucks are drawn at half size so they fit the narrow track and roads.
const VEH_SCALE = 0.56, WAGON_GAP = 18 * VEH_SCALE, TENDER_GAP = 15 * VEH_SCALE;
let TRAIN_STYLE = 'express'; // look of the trains: express (the first train) | classic | diesel (saved for later)
let ROT = 0;            // view rotation 0..3 (90 degree steps), saved in G.rot
let moveQueue = [];     // houses waiting for the player to pick a new spot
const MOVE_RADIUS = 4;  // a moved house must stay this close to where it stood
const HOUSE_MOVE = { house: { cost: 2500, days: 15 }, flat: { cost: 6000, days: 30 }, tower: { cost: 12000, days: 45 } };
const fxs = [];

// ===================== utils =====================
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(scale) {
  const gs = Math.ceil(N / scale) + 2, g = [];
  for (let i = 0; i < gs * gs; i++) g.push(Math.random());
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / scale, fy = y / scale, ix = fx | 0, iy = fy | 0, u = s(fx - ix), v = s(fy - iy);
    const a = g[iy * gs + ix], b = g[iy * gs + ix + 1], c = g[(iy + 1) * gs + ix], d = g[(iy + 1) * gs + ix + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const stById = id => G.stations.find(s => s.id === id);
const depById = id => (G.depots || []).find(d => d.id === id);
const vById = id => G.vehicles.find(v => v.id === id);
const stationAt = (x, y) => { const o = occ[idx(x, y)]; return o && o.k === 's' ? stById(o.id) : null; };
const capOf = v => v.type === 'tag' ? trainCap(v) : v.type === 'buss' ? busCap(v) : v.type === 'sparv' ? tramCap(v) : VT[v.type].cap;
const runOf = v => (v.type === 'tag' ? trainRun(v) : roadRun(v)) * (isWorn(v) ? WORN_RUN : 1);
function spend(a) { G.money -= a; G.costYear += a; }
// This year's details for 💰 Finances → History (your company only, not the rival)
const yrData = () => G.yr || (G.yr = { run: 0, rep: 0, int: 0, maps: 0, del: {} });
// A message in a box. One that stays a while has a ✕. go: places it is about, each a ➜ button that takes you there ({ n: name, f: what to do }).
let toastH = 0;
function toastHide() { clearTimeout(toastH); $('#toast').classList.remove('show'); }
function toast(msg, ms = 2600, go = null) {
  const b = $('#toast'), x = ms >= 3500 || !!go; b.innerHTML = '<div class="tmsg">' + msg + '</div>'; b.classList.toggle('hasx', x);
  if (go) { const r = document.createElement('div'); r.className = 'tgo'; for (const g of go) { const q = document.createElement('button'); q.className = 'chip on'; q.textContent = '➜ ' + g.n; q.onclick = () => { toastHide(); g.f(); }; r.appendChild(q); } b.appendChild(r); }
  if (x) { const c = document.createElement('button'); c.className = 'tx'; c.textContent = '✕'; c.onclick = toastHide; b.appendChild(c); }
  b.classList.add('show'); clearTimeout(toastH); toastH = setTimeout(toastHide, go ? Math.max(ms, 10000) : ms);
}
// the map goes to a vehicle and its page opens
const vehGo = v => ({ n: v.name, f: () => { const w = vById(v.id); if (!w) return; openVehicle(w); glideAbovePanel(w.px, w.py); } });
const stGo = s => ({ n: s.name, f: () => { const w = stById(s.id); if (w) openStation(w); } });
const lineGo = L => ({ n: L.name, f: () => openLine(L) });
function fx(tx, ty, text, col = '#9fe07a') { fxs.push({ x: tx + 0.5, y: ty + 0.5, text: t(text), col, t: 0 }); }

// ===================== map generation =====================
const SYL1 = ['Ash', 'Oak', 'Elm', 'Stone', 'River', 'North', 'South', 'East', 'West', 'Green', 'Mill', 'Brook', 'Fair', 'Red', 'Kings', 'Wood', 'Iron', 'Bay', 'Lake', 'Hill', 'Clay', 'Pine', 'Cole', 'Wind'];
const SYL2 = ['ton', 'field', 'ford', 'bury', 'wood', 'ham', 'port', 'dale', 'ville', 'bridge', 'wick', 'stead', 'mouth', 'ley', 'by', 'gate', 'haven', 'worth'];
// Town names from France, England, Sweden and Italy.
const TOWN_NAMES = [
  'Rouen', 'Lyon', 'Nantes', 'Dijon', 'Reims', 'Tours', 'Amiens', 'Limoges', 'Nancy', 'Metz', 'Avignon', 'Annecy', 'Chartres', 'Calais', 'Brest', 'Orléans', 'Grenoble', 'Poitiers', 'Rennes', 'Arles', 'Nîmes', 'Colmar', 'Vichy', 'Cognac',
  'York', 'Bath', 'Chester', 'Leeds', 'Bristol', 'Durham', 'Norwich', 'Exeter', 'Oxford', 'Cambridge', 'Lincoln', 'Derby', 'Ipswich', 'Kendal', 'Whitby', 'Salisbury', 'Truro', 'Hereford', 'Carlisle', 'Dover', 'Bedford', 'Reading', 'Ely', 'Winchester',
  'Uppsala', 'Västerås', 'Örebro', 'Linköping', 'Norrköping', 'Jönköping', 'Gävle', 'Borås', 'Sundsvall', 'Umeå', 'Luleå', 'Kalmar', 'Visby', 'Falun', 'Karlstad', 'Växjö', 'Halmstad', 'Kiruna', 'Östersund', 'Ystad', 'Lund', 'Eskilstuna', 'Mora', 'Skövde',
  'Siena', 'Verona', 'Parma', 'Padova', 'Bergamo', 'Modena', 'Lucca', 'Pisa', 'Ravenna', 'Trieste', 'Perugia', 'Assisi', 'Como', 'Mantova', 'Ferrara', 'Udine', 'Lecce', 'Bari', 'Trento', 'Cremona', 'Pavia', 'Arezzo', 'Orvieto', 'Rimini',
];
function townName(used) {
  const free = TOWN_NAMES.filter(n => !used.has(n));
  if (free.length) { const n = free[RI(0, free.length - 1)]; used.add(n); return n; }
  for (let k = 0; k < 200; k++) { const n = SYL1[RI(0, SYL1.length - 1)] + SYL2[RI(0, SYL2.length - 1)]; if (!used.has(n)) { used.add(n); return n; } } return 'New Town';
}

function newGame(company) {
  G = {
    terrain: new Uint8Array(N * N), road: new Uint8Array(N * N), rail: new Uint8Array(N * N),
    towns: [], inds: [], stations: [], vehicles: [],
    company: company || 'Pixel Transport Co.', railV: 2, rot: 0, sites: [], depots: [], money: 200000, loan: 100000, day: 0, nextId: 1, vcount: {},
    incomeYear: 0, costYear: 0, lastIncome: 0, lastCost: 0,
  };
  occ = new Array(N * N).fill(null);
  const h1 = noise(16), h2 = noise(6), f1 = noise(8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = h1(x, y) * 0.7 + h2(x, y) * 0.3, i = idx(x, y);
    G.terrain[i] = h < 0.27 || (typeof seaAt === 'function' && seaAt(x, y, h2(x, y))) ? 1 : (f1(x, y) > 0.6 ? 2 : 0); // the sea round the island
  }
  // towns
  const used = new Set(typeof worldNames === 'function' ? worldNames() : []); // no two towns on the island share a name
  for (let tries = 0; tries < 3000 && G.towns.length < TOWNS_PER_MAP; tries++) {
    const x = RI(6, N - 7), y = RI(6, N - 7);
    if (G.terrain[idx(x, y)] === 1) continue;
    if (G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 14)) continue;
    let water = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (G.terrain[idx(x + dx, y + dy)] === 1) water++;
    if (water > 12) continue;
    const t = townData({ id: G.towns.length, name: townName(used), x, y, houses: [], lv: {}, civic: {} });
    G.towns.push(t); buildTown(t);
  }
  // industries
  const list = typeof regionInds === 'function' ? bigList(regionInds()) : ['kolgruva', 'kraftverk', 'skog', 'sagverk', 'gard', 'kvarn', 'kolgruva', 'skog', 'gard', 'kraftverk', 'kolgruva', 'skog', 'gard', 'sagverk', 'kvarn']; // each map of the island has its own mix
  for (const type of list) {
    for (let tries = 0; tries < 400; tries++) {
      const x = RI(2, N - 4), y = RI(2, N - 4);
      let ok = true;
      for (let dy = 0; dy < 2 && ok; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); if (G.terrain[i] === 1 || occ[i] || G.road[i]) { ok = false; break; } }
      if (!ok) continue;
      if (G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 8)) continue;
      if (G.inds.some(d => Math.hypot(d.x - x, d.y - y) < 5)) continue;
      const near = nearestTown(x, y);
      const ind = { id: G.inds.length, type, x, y, name: (near ? near.name + ' ' : '') + IND[type].n, rate: RI(60, 140), stock: 0, mProd: 0, mTrans: 0, mDel: 0, lProd: 0, lTrans: 0, lDel: 0 };
      G.inds.push(ind);
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); occ[i] = { k: 'i', id: ind.id }; G.terrain[i] = 0; }
      if (type === 'skog') for (const i of forestTiles(ind)) if (G.terrain[i] === 0 && !occ[i] && !G.road[i] && hash(i, 77) < 0.75) G.terrain[i] = 2; // a forest stands among trees
      break;
    }
  }
  afterLoad();
  const t0 = G.towns[0]; centerOn(t0.x, t0.y);
}
function nearestTown(x, y, max = 99) { let best = null, bd = max; for (const t of G.towns) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } } return best; }
// A road that stops right here may go on later, so no house is built straight in front of its end.
function inFrontOfRoadEnd(i) {
  const x = i % N, y = (i / N) | 0;
  for (const [a, b] of DIRS) {
    const rx = x + a, ry = y + b; if (!inb(rx, ry) || !G.road[idx(rx, ry)]) continue;
    const nb = DIRS.filter(([c, d]) => inb(rx + c, ry + d) && G.road[idx(rx + c, ry + d)]);
    if (nb.length === 1 && nb[0][0] === a && nb[0][1] === b) return true; // x,y - road end - road, all in one line
  }
  return false;
}
function canHouse(i) { return G.terrain[i] !== 1 && !occ[i] && !G.road[i] && !G.rail[i] && !(G.tram && G.tram.length && tramHas(i)) && !inFrontOfRoadEnd(i); }
function addHouse(t, i) { occ[i] = { k: 'h', t: t.id }; t.houses.push(i); if (G.terrain[i] === 2) G.terrain[i] = 0; }
function buildTown(t) {
  const r = RI(3, 5);
  const setRoad = (x, y) => { if (!inb(x, y)) return; const i = idx(x, y); if (G.terrain[i] === 1 || occ[i]) return; G.road[i] = 1; if (G.terrain[i] === 2) G.terrain[i] = 0; };
  for (let d = -r; d <= r; d++) { setRoad(t.x + d, t.y); setRoad(t.x, t.y + d); }
  if (r >= 4) { for (let d = -r + 1; d <= r - 1; d++) { setRoad(t.x + d, t.y - 3); setRoad(t.x + d, t.y + 3); } }
  for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
    const x = t.x + dx, y = t.y + dy; if (!inb(x, y)) continue; const i = idx(x, y);
    if (!canHouse(i)) continue;
    const adj = DIRS.some(([a, b]) => inb(x + a, y + b) && G.road[idx(x + a, y + b)]);
    if (adj && Math.random() < 0.8 - Math.hypot(dx, dy) * 0.05) { addHouse(t, i); t.lv[i] = RI(1, maxLevelAt(t, i)); }
  }
}
// ===================== state rebuild =====================
// How many tiles across an industry is (most are 2 x 2; airports are bigger).
const indSz = d => d.sz || 2;
function rebuildOcc() {
  occ = new Array(N * N).fill(null);
  for (const t of G.towns) for (const i of t.houses) occ[i] = { k: 'h', t: t.id };
  for (const d of G.inds) { const z = indSz(d); for (let dy = 0; dy < z; dy++) for (let dx = 0; dx < z; dx++) occ[idx(d.x + dx, d.y + dy)] = { k: 'i', id: d.id }; }
  for (const s of G.stations) for (const i of (s.tiles || [idx(s.x, s.y)])) occ[i] = { k: 's', id: s.id };
  for (const site of (G.sites || [])) occ[site.i] = { k: 'c', site };
  for (const d of (G.depots || [])) occ[idx(d.x, d.y)] = { k: 'd', id: d.id };
  for (const t of (G.tunnels || [])) for (const i of [t.a, t.b]) occ[i] = { k: 't', id: t.id };
}
function catchment(st) {
  const r = st.net === 'rail' || st.kind === 'central' ? 4 : 3; let houses = 0, pop = 0; const inds = new Set(), towns = new Set();
  const ts = st.tiles || [idx(st.x, st.y)], xs = ts.map(i => i % N), ys = ts.map(i => (i / N) | 0);
  for (let y = Math.min(...ys) - r; y <= Math.max(...ys) + r; y++) for (let x = Math.min(...xs) - r; x <= Math.max(...xs) + r; x++) {
    if (!inb(x, y)) continue; const o = occ[idx(x, y)];
    if (!o) continue; if (o.k === 'h') { houses++; pop += tilePop(G.towns[o.t], idx(x, y)); towns.add(o.t); } else if (o.k === 'i') inds.add(o.id);
  }
  st.houses = houses; st.pop = pop; st.inds = [...inds]; st.towns = [...towns];
}
function recalcCatchments() { for (const s of G.stations) catchment(s); }
function recalcWants() {
  for (const s of G.stations) s.want = new Set();
  for (const v of G.vehicles) for (const sid of v.orders) { const s = stById(sid); if (s) s.want.add(v.cargo); }
}
function afterLoad() { for (const t of G.towns) townData(t); for (const v of G.vehicles) if (v.type === 'tag' && v.state !== 'depot' && (!v.trail || v.trail.length < 3)) { v.trail = []; v.needTrail = true; } migrateRail(); migrateRailThings(); railDefaults(); G.sites = G.sites || []; G.depots = G.depots || []; for (const d of G.depots) d.net = d.net || 'rail'; ROT = G.rot || 0; moveQueue = []; secOf = null; for (const v of G.vehicles) v.resSec = null; rebuildOcc(); for (const d of G.inds) if (d.type === 'skog') forestMonth(d, false); updateCompass(); rebuildOcc(); recalcCatchments(); recalcWants(); for (const v of G.vehicles) if (v.needTrail) { delete v.needTrail; rebuildTrail(v); } redrawAll(); updateTop(); }
function accepts(st, c) {
  if (!stationFor(st, c)) return false;
  const ind = st.inds.some(id => IND[G.inds[id].type].acc.includes(c));
  if (c === 'pass') return st.houses >= 2 || ind; // an airport takes passengers too
  if (TOWN_TAKES[c] && st.houses >= TOWN_TAKES[c]) return true; // towns take goods, food, apples, newspapers and (big towns) steel
  return ind;
}
function supplies(st, c) {
  if (!stationFor(st, c)) return false;
  const hub = st.inds.some(id => { const D = IND[G.inds[id].type]; return D.hub && D.acc.includes(c); }); // ships and planes unload at harbours and airports
  if (c === 'pass') return st.houses > 0 || hub;
  return hub || st.inds.some(id => prodsOf(IND[G.inds[id].type]).includes(c));
}

// ===================== view rotation =====================
// Tile space (x, y) is turned into view space (u, v) before the isometric projection.
const rotPt = (x, y) => ROT === 0 ? [x, y] : ROT === 1 ? [N - y, x] : ROT === 2 ? [N - x, N - y] : [y, N - x];
const unrotPt = (u, v) => ROT === 0 ? [u, v] : ROT === 1 ? [v, N - u] : ROT === 2 ? [N - u, N - v] : [N - v, u];
function rotVecR(dx, dy, r) { for (let k = 0; k < r; k++) [dx, dy] = [-dy, dx]; return [dx, dy]; }
const rotVec = (dx, dy) => rotVecR(dx, dy, ROT);
const unrotVec = (dx, dy) => rotVecR(dx, dy, (4 - ROT) % 4);
const depth = (tx, ty) => { const [u, v] = rotPt(tx, ty); return u + v; };
// ground canvas matrix: tile space (TS units) -> rotation -> isometric
function isoMat() {
  const NT = N * TS, R = [[1, 0, 0, 1, 0, 0], [0, -1, 1, 0, NT, 0], [-1, 0, 0, -1, NT, NT], [0, 1, -1, 0, 0, NT]][ROT];
  const [r11, r12, r21, r22, t1, t2] = R, A = TW / 2 / TS, B = TH / 2 / TS, Cc = -TW / 2 / TS, Dd = TH / 2 / TS;
  return [A * r11 + Cc * r21, B * r11 + Dd * r21, A * r12 + Cc * r22, B * r12 + Dd * r22, A * t1 + Cc * t2 + OX - GOFF_X, B * t1 + Dd * t2 - GOFF_Y];
}

// ===================== ground layer (isometric) =====================
// The ground is drawn in chunks of 16 x 16 tiles. Only chunks near the screen have a picture; the others are
// dropped and drawn again when you come back. That keeps memory low on a phone even on a big map.
let sx = null, GOFF_X = 0, GOFF_Y = 0;   // the chunk being drawn and where its picture starts in the world
const CH = 16, NCH = N / CH, CH_KEEP = 28;
const chunks = new Map(); let chunkFrame = 0;
function chunkBox(cx, cy) {
  let mx = Infinity, my = Infinity;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = iso((cx + a) * CH, (cy + b) * CH); mx = Math.min(mx, p.x); my = Math.min(my, p.y); }
  return [Math.floor(mx) - 2, Math.floor(my) - 2];
}
function chunkOf(x, y) { return chunks.get(((y / CH) | 0) * NCH + ((x / CH) | 0)); }
function paintChunk(c) {
  if (c.rot !== ROT) { [c.ox, c.oy] = chunkBox(c.cx, c.cy); c.rot = ROT; }
  const g = c.ctx; sx = g; GOFF_X = c.ox; GOFF_Y = c.oy;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.canvas.width, c.canvas.height);
  g.setTransform(...isoMat()); g.fillStyle = '#4f8a2e'; g.fillRect(c.cx * CH * TS, c.cy * CH * TS, CH * TS, CH * TS); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = c.cy * CH; y < (c.cy + 1) * CH; y++) for (let x = c.cx * CH; x < (c.cx + 1) * CH; x++) { try { drawTileRaw(x, y); } catch (e) { try { g.restore(); } catch (x) { } gameError(e, 'tile ' + x + ',' + y); } }
  c.dirty = false;
}
function redrawAll() { secOf = null; for (const c of chunks.values()) c.dirty = true; }
function drawTile(x, y) {
  if (!inb(x, y)) return;
  secOf = null; // track may have changed: work out the track sections again when needed
  const c = chunkOf(x, y); if (!c) return;
  if (c.dirty || c.rot !== ROT) { c.dirty = true; return; }
  sx = c.ctx; GOFF_X = c.ox; GOFF_Y = c.oy; drawTileRaw(x, y);
}
// Put the ground chunks that are on screen in place (drawing any that have no picture yet).
function drawGround(x0, y0, x1, y1) {
  chunkFrame++;
  for (let cy = 0; cy < NCH; cy++) for (let cx = 0; cx < NCH; cx++) {
    const k = cy * NCH + cx; let c = chunks.get(k);
    const [ox, oy] = c && c.rot === ROT ? [c.ox, c.oy] : chunkBox(cx, cy);
    if (ox > x1 || oy > y1 || ox + CH * TW + 4 < x0 || oy + CH * TH + 4 < y0) continue;
    if (!c) { const cv2 = document.createElement('canvas'); cv2.width = CH * TW + 4; cv2.height = CH * TH + 4; c = { cx, cy, canvas: cv2, ctx: cv2.getContext('2d'), ox, oy, rot: ROT, dirty: true }; chunks.set(k, c); }
    if (c.dirty || c.rot !== ROT) paintChunk(c);
    c.used = chunkFrame; ctx.drawImage(c.canvas, c.ox, c.oy);
  }
  if (chunks.size > CH_KEEP) { const old = [...chunks.entries()].filter(([, c]) => c.used !== chunkFrame).sort((a, b) => a[1].used - b[1].used); for (let k = 0; k < chunks.size - CH_KEEP && k < old.length; k++) chunks.delete(old[k][0]); }
}
function redrawAround(x, y) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) drawTile(x + a, y + b); } // 3 x 3: town streets look at the houses on every side
function arms(x, y, arr, cb) {
  const cx = x * TS + TS / 2, cy = y * TS + TS / 2; let any = false;
  DIRS.forEach(([dx, dy], d) => {
    if (inb(x + dx, y + dy) && arr[idx(x + dx, y + dy)]) { any = true; sx.save(); sx.translate(cx, cy); sx.rotate(d * Math.PI / 2); cb(); sx.restore(); }
  });
  return any;
}
const PAD = { kolgruva: '#4a4238', kraftverk: '#8c8a80', skog: '#5f5236', sagverk: '#7c6a48', gard: null, kvarn: '#8f8c84' };
function drawTileRaw(x, y) {
  if (!inb(x, y)) return;
  const i = idx(x, y), X = x * TS, Y = y * TS, t = G.terrain[i], h = hash(x, y), o = occ[i];
  sx.save(); sx.setTransform(...isoMat()); sx.beginPath(); sx.rect(X - 0.6, Y - 0.6, TS + 1.2, TS + 1.2); sx.clip();
  if (t === 1) {
    sx.fillStyle = typeof waterCol === 'function' ? waterCol() : '#2f62a8'; sx.fillRect(X, Y, TS, TS);
    sx.strokeStyle = 'rgba(255,255,255,.2)'; sx.lineWidth = 1.2;
    sx.beginPath(); const wx = X + 4 + h * 16, wy = Y + 8 + hash(y, x) * 16; sx.moveTo(wx, wy); sx.quadraticCurveTo(wx + 4, wy - 3, wx + 8, wy); sx.stroke();
    DIRS.forEach(([a, b], d) => {
      if (!inb(x + a, y + b) || G.terrain[idx(x + a, y + b)] === 1) return;
      sx.fillStyle = typeof shoreCol === 'function' ? shoreCol() : 'rgba(90,140,200,.6)';
      if (d === 0) sx.fillRect(X, Y, TS, 6); else if (d === 1) sx.fillRect(X + TS - 6, Y, 6, TS); else if (d === 2) sx.fillRect(X, Y + TS - 6, TS, 6); else sx.fillRect(X, Y, 6, TS);
      sx.fillStyle = typeof beachCol === 'function' ? beachCol() : '#cdbb86';
      if (d === 0) sx.fillRect(X, Y, TS, 3); else if (d === 1) sx.fillRect(X + TS - 3, Y, 3, TS); else if (d === 2) sx.fillRect(X, Y + TS - 3, TS, 3); else sx.fillRect(X, Y, 3, TS);
    });
  } else {
    sx.fillStyle = (typeof groundCol === 'function' && groundCol(x, y, h, i)) || `hsl(${92 + h * 5},${46 + h * 4}%,${36.5 + hash(y, x) * 2}%)`; sx.fillRect(X, Y, TS, TS);
    for (let k = 0; k < 4; k++) if (hash(x * 5 + k, y) > 0.45) { sx.fillStyle = k % 2 ? 'rgba(20,50,10,.3)' : 'rgba(200,230,120,.15)'; sx.fillRect(X + hash(x, k * 9 + y) * 28, Y + hash(k * 3 + x, y) * 28, 2, 2); }
    if (h > 0.94) { sx.fillStyle = ['#f0e060', '#ffffff', '#e070a0'][(hash(y, x * 2) * 3) | 0]; for (let k = 0; k < 3; k++) sx.fillRect(X + 6 + k * 7, Y + 10 + hash(k, x) * 12, 2, 2); }
  }
  if (t === 2 && !o && !G.road[i] && !G.rail[i]) { sx.fillStyle = 'rgba(20,45,10,.38)'; sx.fillRect(X, Y, TS, TS); }
  if (o && o.k === 'h' && townGround(G.towns[o.t], i) === 'paved') {
    sx.fillStyle = '#a3a198'; sx.fillRect(X, Y, TS, TS);
    sx.fillStyle = 'rgba(0,0,0,.1)'; sx.fillRect(X, Y, TS, 2); sx.fillRect(X, Y, 2, TS);
  }
  if (o && o.k === 'i') {
    const d = G.inds[o.id], pc = PAD[d.type];
    if (pc) {
      sx.fillStyle = pc; sx.fillRect(X, Y, TS, TS);
      sx.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 0; k < 5; k++) sx.fillRect(X + hash(x + k, y) * 28, Y + hash(x, y + k) * 28, 4, 3);
    } else {
      const cols = ['#c0a040', '#8a6a3a', '#9aa848', '#d0b858'];
      sx.fillStyle = cols[(hash(d.x * 7 + (x - d.x), d.y * 3 + (y - d.y)) * 4) | 0]; sx.fillRect(X, Y, TS, TS);
      sx.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 2; k < TS; k += 5) sx.fillRect(X, Y + k, TS, 1.5);
    }
  }
  if (o && o.k === 'd') { sx.fillStyle = '#8c8a80'; sx.fillRect(X, Y, TS, TS); sx.fillStyle = 'rgba(0,0,0,.12)'; sx.fillRect(X, Y, TS, 2); }
  if (o && o.k === 'c') {
    sx.fillStyle = '#8a7a5a'; sx.fillRect(X, Y, TS, TS);
    sx.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 6; k++) sx.fillRect(X + hash(x + k, y) * 26, Y + hash(x, y + k) * 26, 5, 3);
    sx.fillStyle = '#c8a060'; sx.fillRect(X + 3, Y + 24, 12, 3); sx.fillRect(X + 18, Y + 4, 3, 10);
  }
  const st = o && o.k === 's' ? stById(o.id) : null;
  if (st && st.net === 'rail' && st.kind !== 'freight') drawPlatforms(st, x, y, X, Y);
  else if (st && st.net === 'rail') {
    const fr = st.kind === 'freight', line = fr ? '#d8c060' : '#f0e8a0';
    sx.fillStyle = fr ? '#9a9284' : '#c4beb0';
    if (railHoriz(x, y)) { sx.fillRect(X, Y, TS, 9); sx.fillRect(X, Y + TS - 9, TS, 9); sx.fillStyle = line; sx.fillRect(X, Y + 8, TS, 1); sx.fillRect(X, Y + TS - 9, TS, 1); }
    else { sx.fillRect(X, Y, 9, TS); sx.fillRect(X + TS - 9, Y, 9, TS); sx.fillStyle = line; sx.fillRect(X + 8, Y, 1, TS); sx.fillRect(X + TS - 9, Y, 1, TS); }
  }
  if (st && st.kind === 'central') drawCentralGround(st, x, y, X, Y);
  else if (G.road[i]) drawRoad(x, y, X, Y);
  drawRailSegments(x, y, X, Y);
  if (G.tram && G.tram.length && tramHas(i)) drawTramGround(x, y, X, Y); // 🚋 tram rails
  if (o && o.k === 't') { const tn = tunById(o.id); if (tn) drawPortalGround(tn, x, y, X, Y); }
  if (st && st.net === 'road' && st.kind !== 'central') {
    sx.strokeStyle = '#f2c230'; sx.lineWidth = 1.5; sx.setLineDash([3, 2]); sx.strokeRect(X + 8.5, Y + 8.5, 15, 15); sx.setLineDash([]);
  }
  sx.restore();
}
// Roads are half as wide as a tile. In towns the street gets red bike paths and grey sidewalks on both
// sides; out in the country it is a narrow road with gravel edges. Each layer is drawn as a band from
// the middle of the tile out along every connected side, so junctions get proper corners.
const isTownStreet = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!inb(x + dx, y + dy)) continue; const o = occ[idx(x + dx, y + dy)]; if (o && (o.k === 'h' || o.k === 'c')) return true; if (o && o.k === 's') { const st = stById(o.id); if (st && st.net === 'rail') return true; } } return false; }; // a street by a train station gets sidewalks too
function drawRoad(x, y, X, Y) {
  if (typeof hasLane === 'function' && hasLane(idx(x, y))) return drawLaneRoad(x, y, X, Y); // 🟥 bus lane
  const town = isTownStreet(x, y), cx = X + 16, cy = Y + 16;
  const band = (w, col) => { sx.fillStyle = col; sx.fillRect(cx - w, cy - w, w * 2, w * 2); arms(x, y, G.road, () => sx.fillRect(-w, -16, w * 2, 16)); };
  if (town) {
    band(13, '#c2beb2');                                  // sidewalk
    sx.strokeStyle = 'rgba(0,0,0,.12)'; sx.lineWidth = 0.6;   // paving slabs
    arms(x, y, G.road, () => { for (let k = -14; k < 0; k += 4) { sx.beginPath(); sx.moveTo(-13, k); sx.lineTo(-9, k); sx.moveTo(9, k); sx.lineTo(13, k); sx.stroke(); } });
    sx.fillStyle = '#d8d4c8'; arms(x, y, G.road, () => { sx.fillRect(-13, -16, 0.8, 16); sx.fillRect(12.2, -16, 0.8, 16); }); // kerb at the outer edge
    band(9, '#a85a44');                                   // bike path
    arms(x, y, G.road, () => { if ((x + y) % 3 === 0) { sx.fillStyle = 'rgba(255,255,255,.75)'; for (const s of [-1, 1]) { sx.beginPath(); sx.arc(s * 7.4, -9, 0.9, 0, 7); sx.arc(s * 7.4, -6.6, 0.9, 0, 7); sx.fill(); } } });
    sx.fillStyle = '#e8e4d8'; arms(x, y, G.road, () => { sx.fillRect(-5.8, -16, 0.6, 16); sx.fillRect(5.2, -16, 0.6, 16); }); // line between bikes and cars
  } else band(6.2, '#9a907a');                            // gravel edge
  band(5.2, '#5a5a5c');                                   // asphalt for the cars
  sx.fillStyle = '#e8e6d4'; arms(x, y, G.road, () => { sx.fillRect(-0.45, -13, 0.9, 4); sx.fillRect(-0.45, -5, 0.9, 2.5); });
}
const railHoriz = (x, y) => { const st = stationAt(x, y); if (st && st.tiles) return st.dir === 0; const m = G.rail[idx(x, y)]; return !!(m & SEG_EW) || !(m & SEG_NS); };
const roadHoriz = (x, y) => !!((inb(x - 1, y) && G.road[idx(x - 1, y)]) || (inb(x + 1, y) && G.road[idx(x + 1, y)])); // true/false, so it can be compared with the turned view

// ===================== 3D sprites =====================
const spriteCache = new Map();
function sprite(key, w, h, ay, fn) {
  let s = spriteCache.get(key);
  if (!s) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(w / 2, ay); fn(g); s = { c, ax: w / 2, ay, at: 0 }; spriteCache.set(key, s); }
  return s;
}
// The sheet: every sprite drawn on the map is copied, without its empty edges, to one big picture. Old phones draw
// hundreds of pieces of one picture much faster than hundreds of pictures. New ones wait in a queue and are copied together after a frame is drawn:
// changing a sheet in the middle of a frame is very slow.
const SHEET = 1024, sheets = [], sheetQueue = []; let sheetGen = 1, sheetAt = 0, SHEETS_ON = true;
function sheetFill() {
  if (!sheetQueue.length) return; const t = performance.now(); if (t - sheetAt < (sheetQueue.length > 15 ? 120 : 1500)) return;
  while (sheetQueue.length && performance.now() - t < 14) sheetPut(sheetQueue.shift());
  sheetAt = performance.now();
}
function sheetPage() { if (sheets.length >= 8) { sheets.length = 0; sheetGen++; } const c = document.createElement('canvas'); c.width = c.height = SHEET; const p = { c, g: c.getContext('2d'), x: 0, y: 0, h: 0 }; sheets.push(p); return p; }
function sheetPut(s) {
  const w = s.c.width, h = s.c.height; s.at = { gen: 0 }; if (!w || !h || w > 420 || h > 420) return; // big ones stay as they are
  const d = new Uint32Array(s.c.getContext('2d').getImageData(0, 0, w, h).data.buffer); let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return;
  const W = x1 - x0 + 3, H = y1 - y0 + 3; let p = sheets[sheets.length - 1] || sheetPage(); // one clear pixel all round, as in the sprite
  if (p.x + W > SHEET) { p.x = 0; p.y += p.h; p.h = 0; }
  if (p.y + H > SHEET) p = sheetPage();
  p.g.drawImage(s.c, x0, y0, W - 2, H - 2, p.x + 1, p.y + 1, W - 2, H - 2);
  s.at = { gen: sheetGen, c: p.c, x: p.x, y: p.y, w: W, h: H, ax: s.ax - x0 + 1, ay: s.ay - y0 + 1 }; p.x += W; p.h = Math.max(p.h, H);
}
function drawSprite(s, p) {
  const X0 = cam.x, Y0 = cam.y, X1 = X0 + vw / cam.z, Y1 = Y0 + vh / cam.z; let a = s.at, x = p.x - s.ax, y = p.y - s.ay;
  if (x > X1 || y > Y1 || x + s.c.width < X0 || y + s.c.height < Y0) return; // not on the screen
  if (SHEETS_ON && (a === 0 || (a && a.gen && a.gen !== sheetGen))) { s.at = a = { gen: 0 }; sheetQueue.push(s); }
  if (!SHEETS_ON || !a || a.gen !== sheetGen) return ctx.drawImage(s.c, x, y);
  x = p.x - a.ax; y = p.y - a.ay; if (x > X1 || y > Y1 || x + a.w < X0 || y + a.h < Y0) return;
  ctx.drawImage(a.c, a.x, a.y, a.w, a.h, x, y, a.w, a.h);
}
const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
function poly(g, pts, fill) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]); g.closePath(); g.fillStyle = fill; g.fill(); }
function shade(hex, f) {
  if (hex.length === 4) hex = "#" + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.min(255, ((n >> 16) & 255) * f) | 0},${Math.min(255, ((n >> 8) & 255) * f) | 0},${Math.min(255, (n & 255) * f) | 0})`;
}
function gcirc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function shadow(g, x0, y0, x1, y1, len = 0.18) { poly(g, [P(x0, y0), P(x1 + len, y0 - len * 0.3), P(x1 + len, y1 + len * 0.2), P(x0, y1)], 'rgba(0,0,0,.28)'); }
function block(g, x0, y0, x1, y1, z0, h, col, topCol) {
  poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], shade(col, 0.85));
  poly(g, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], shade(col, 0.64));
  poly(g, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], topCol || shade(col, 1.1));
}
function winY(g, x0, x1, y, z0, z1, cols, rows, colFn) {
  const dx = (x1 - x0) / cols, dz = (z1 - z0) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const xa = x0 + dx * (c + 0.22), xb = x0 + dx * (c + 0.78), za = z0 + dz * (r + 0.25), zb = z0 + dz * (r + 0.8);
    poly(g, [P(xa, y, za), P(xb, y, za), P(xb, y, zb), P(xa, y, zb)], colFn(r, c, 0));
  }
}
function winX(g, y0, y1, x, z0, z1, cols, rows, colFn) {
  const dy = (y1 - y0) / cols, dz = (z1 - z0) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ya = y0 + dy * (c + 0.22), yb = y0 + dy * (c + 0.78), za = z0 + dz * (r + 0.25), zb = z0 + dz * (r + 0.8);
    poly(g, [P(x, ya, za), P(x, yb, za), P(x, yb, zb), P(x, ya, zb)], colFn(r, c, 1));
  }
}
function roof(g, x0, y0, x1, y1, z, rh, col, wall, alongX) {
  if (alongX) {
    const ym = (y0 + y1) / 2;
    poly(g, [P(x0, y0, z), P(x1, y0, z), P(x1, ym, z + rh), P(x0, ym, z + rh)], shade(col, 1.15));
    poly(g, [P(x0, ym, z + rh), P(x1, ym, z + rh), P(x1, y1, z), P(x0, y1, z)], shade(col, 0.92));
    poly(g, [P(x1, y0, z), P(x1, ym, z + rh), P(x1, y1, z)], shade(wall, 0.64));
  } else {
    const xm = (x0 + x1) / 2;
    poly(g, [P(x0, y0, z), P(xm, y0, z + rh), P(xm, y1, z + rh), P(x0, y1, z)], shade(col, 1.1));
    poly(g, [P(xm, y0, z + rh), P(x1, y0, z), P(x1, y1, z), P(xm, y1, z + rh)], shade(col, 0.72));
    poly(g, [P(x0, y1, z), P(xm, y1, z + rh), P(x1, y1, z)], shade(wall, 0.85));
  }
}
function cylinder(g, u, v, r, h, col, dome) {
  const [bx, by] = P(u, v), ry = r / 2;
  const gr = g.createLinearGradient(bx - r, 0, bx + r, 0);
  gr.addColorStop(0, shade(col, 1.08)); gr.addColorStop(0.45, shade(col, 0.95)); gr.addColorStop(1, shade(col, 0.6));
  g.fillStyle = gr; g.beginPath(); g.moveTo(bx - r, by - h); g.lineTo(bx - r, by); g.ellipse(bx, by, r, ry, 0, Math.PI, 0, true); g.lineTo(bx + r, by - h); g.closePath(); g.fill();
  g.fillStyle = shade(col, 1.15); g.beginPath(); g.ellipse(bx, by - h, r, ry, 0, 0, Math.PI * 2); g.fill();
  if (dome) { g.fillStyle = shade(col, 1.0); g.beginPath(); g.ellipse(bx, by - h, r, r * 0.8, 0, Math.PI, 0); g.fill(); }
}
function coolingTower(g, u, v, r, h) {
  const [bx, by] = P(u, v), rt = r * 0.72, w = r * 0.62;
  const gr = g.createLinearGradient(bx - r, 0, bx + r, 0);
  gr.addColorStop(0, '#e4e2dc'); gr.addColorStop(0.5, '#c8c6be'); gr.addColorStop(1, '#8e8c86');
  g.fillStyle = gr; g.beginPath();
  g.moveTo(bx - r, by); g.quadraticCurveTo(bx - w * 0.8, by - h * 0.62, bx - rt, by - h);
  g.lineTo(bx + rt, by - h); g.quadraticCurveTo(bx + w * 0.8, by - h * 0.62, bx + r, by);
  g.ellipse(bx, by, r, r / 2.2, 0, 0, Math.PI); g.closePath(); g.fill();
  g.fillStyle = '#d8d6d0'; g.beginPath(); g.ellipse(bx, by - h, rt, rt / 2.2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#55524e'; g.beginPath(); g.ellipse(bx, by - h, rt * 0.82, rt / 2.8, 0, 0, Math.PI * 2); g.fill();
}
function cone(g, u, v, r, h, col) {
  const [bx, by] = P(u, v);
  g.fillStyle = shade(col, 0.7); g.beginPath(); g.ellipse(bx, by, r, r / 2, 0, 0, Math.PI); g.fill();
  g.fillStyle = shade(col, 1.0); g.beginPath(); g.moveTo(bx - r, by); g.lineTo(bx, by - h); g.lineTo(bx + r * 0.1, by + r / 2); g.closePath(); g.fill();
  g.fillStyle = shade(col, 0.72); g.beginPath(); g.moveTo(bx + r, by); g.lineTo(bx, by - h); g.lineTo(bx + r * 0.1, by + r / 2); g.closePath(); g.fill();
}
const TREE_COLS = ['#2f6b2a', '#3a7a30', '#2a5a26', '#4a8a34', '#3f7f2c', '#c8862a', '#d4a628', '#b84a22', '#86942a'];
function tree(g, bx, by, s, conifer, col) {
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(bx + 4 * s, by + 1, 7 * s, 3 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a3a1e'; g.fillRect(bx - 1.5, by - 7 * s, 3, 7 * s);
  if (conifer) {
    for (let j = 0; j < 3; j++) {
      const yy = by - 4 * s - j * 6.5 * s, ww = (8.5 - j * 2.2) * s;
      g.fillStyle = shade('#285a2a', 0.8 + j * 0.13); g.beginPath(); g.moveTo(bx - ww, yy); g.lineTo(bx + ww, yy); g.lineTo(bx, yy - 11 * s); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(bx, yy - 11 * s); g.lineTo(bx + ww, yy); g.lineTo(bx + ww * 0.3, yy); g.closePath(); g.fill();
    }
  } else {
    g.fillStyle = shade(col, 0.72); gcirc(g, bx + 2.5 * s, by - 12 * s, 7 * s);
    g.fillStyle = col; gcirc(g, bx - 1 * s, by - 15 * s, 7.5 * s);
    g.fillStyle = shade(col, 0.85); gcirc(g, bx + 3 * s, by - 17 * s, 5 * s);
    g.fillStyle = shade(col, 1.28); gcirc(g, bx - 3.5 * s, by - 18 * s, 3.2 * s);
  }
}
function forestSprite(v) {
  return sprite('f' + v, TW + 24, 84, 84 - TH / 2 - 8, g => {
    const n = 3 + ((hash(v, 1) * 3) | 0), pts = [];
    for (let k = 0; k < n; k++) pts.push([(hash(v, k * 3 + 1) - 0.5) * 0.72, (hash(v * 7, k * 5 + 2) - 0.5) * 0.72, k]);
    pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    for (const [u, w, k] of pts) {
      const [bx, by] = P(u, w), conifer = hash(v, k * 11) < 0.4, s = 0.85 + hash(k, v) * 0.45;
      tree(g, bx, by, s, conifer, TREE_COLS[(hash(k * 5, v * 3) * TREE_COLS.length) | 0]);
    }
  });
}
const WALLS = ['#e9e0c8', '#f2ecdc', '#e6d29a', '#d8b98a', '#c9cfd6', '#e8c8b0', '#d0a070'];
const ROOFC = ['#b0412c', '#8a4a2c', '#5e6470', '#a4583a', '#743426', '#4a5e6e'];
const litWin = (seed) => (r, c, side) => hash(seed + r * 7 + side, c * 13 + seed) > 0.72 ? '#f4e49a' : side ? '#3c4c64' : '#56708e';
function houseSprite(x, y, kind) {
  const v = kind === 'house' ? (hash(x * 7, y * 3) * 16) | 0 : kind === 'flat' ? (hash(x * 7, y * 3) * 8) | 0 : (hash(x * 7, y * 3) * 6) | 0;
  return sprite(kind + v, TW + 8, 150, 150 - TH / 2 - 4, g => {
    const r = k => hash(v * 13 + k, kind.length * 7 + k);
    if (kind === 'house') {
      const along = r(4) > 0.5, a = 0.24 + r(1) * 0.12, b = 0.18 + r(2) * 0.08;
      const w = along ? a : b, d = along ? b : a, hh = 9 + r(3) * 5, wall = WALLS[(r(5) * WALLS.length) | 0], rc = ROOFC[(r(6) * ROOFC.length) | 0];
      shadow(g, -w, -d, w, d);
      block(g, -w, -d, w, d, 0, hh, wall);
      winY(g, -w, w, d, 1, hh - 1, Math.max(1, Math.round(w * 6)), 1, () => '#5a7090');
      winX(g, -d, d, w, 1, hh - 1, Math.max(1, Math.round(d * 6)), 1, () => '#3c4c64');
      poly(g, [P(-w * 0.2, d, 0), P(w * 0.1, d, 0), P(w * 0.1, d, 6), P(-w * 0.2, d, 6)], '#6a4a2a');
      roof(g, -w - 0.03, -d - 0.03, w + 0.03, d + 0.03, hh, 7 + r(7) * 5, rc, wall, along);
      if (r(8) > 0.5) block(g, w * 0.3, -d * 0.4, w * 0.3 + 0.06, -d * 0.4 + 0.06, hh + 3, 7, '#7a4a3a');
    } else if (kind === 'flat') {
      const w = 0.36, d = 0.32, hh = Math.round(18 + r(3) * 18), wall = ['#b8a890', '#a89c8c', '#c8b8a0', '#9a8e80', '#b07a5a', '#c09070'][(r(5) * 6) | 0];
      shadow(g, -w, -d, w, d, 0.3);
      block(g, -w, -d, w, d, 0, hh, wall, '#8a8a86');
      const rows = Math.max(2, Math.floor(hh / 7));
      winY(g, -w, w, d, 2, hh - 1, 4, rows, litWin(v));
      winX(g, -d, d, w, 2, hh - 1, 3, rows, litWin(v + 50));
      poly(g, [P(-0.06, d, 0), P(0.06, d, 0), P(0.06, d, 6), P(-0.06, d, 6)], '#4a3a2a');
      block(g, -w, -d, w, -d + 0.04, hh, 2, '#8a8a86');
      block(g, -0.1, -0.1, 0.05, 0.05, hh, 5, '#777');
    } else {
      const w = 0.3 + r(1) * 0.06, hh = Math.round(44 + r(3) * 40), wall = ['#8fa0b0', '#a0a8b0', '#7e8c9a', '#b0b0a8', '#9a8a7a'][(r(5) * 5) | 0];
      shadow(g, -w, -w, w, w, 0.55);
      block(g, -w, -w, w, w, 0, hh, wall, '#6a6e72');
      const rows = Math.floor(hh / 5.5);
      winY(g, -w, w, w, 3, hh - 1, 4, rows, litWin(v + 9));
      winX(g, -w, w, w, 3, hh - 1, 4, rows, litWin(v + 99));
      block(g, -w * 0.5, -w * 0.5, w * 0.3, w * 0.3, hh, 6, '#8a8e92');
      if (r(9) > 0.5) block(g, -0.02, -0.02, 0.02, 0.02, hh + 6, 14, '#ccc');
    }
  });
}
const SMOKE = { kraftverk: [[-0.68, -0.68, 74], [0.45, -0.55, 50]], kvarn: [[0.66, -0.64, 56]], sagverk: [[-0.55, -0.55, 34]] };
function indSprite(type) {
  const palmy = type === 'skog' && typeof clim === 'function' && (clim() === 'south' || clim() === 'desert');
  return sprite('i' + type + (palmy ? 'p' : ''), 2 * TW + 30, 210, 210 - TH - 10, g => {
    const ftree = (u, w, s) => palmy ? palm(g, ...P(u, w), s, hash(u * 9, w * 7) < 0.5 ? -1 : 1) : tree(g, ...P(u, w), s, true);
    if (type === 'kolgruva') {
      cone(g, 0.45, -0.55, 18, 16, '#1e1e1e');
      block(g, -0.62, -0.62, -0.52, -0.52, 0, 48, '#4a4a4a'); block(g, -0.22, -0.62, -0.12, -0.52, 0, 48, '#4a4a4a');
      block(g, -0.66, -0.66, -0.08, -0.48, 48, 4, '#6a6a6a');
      const [wx, wy] = P(-0.37, -0.57, 58); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.5; g.beginPath(); g.arc(wx, wy, 7, 0, Math.PI * 2); g.stroke();
      shadow(g, -0.85, -0.1, 0.15, 0.8);
      block(g, -0.85, -0.1, 0.15, 0.8, 0, 16, '#8a7560');
      winY(g, -0.85, 0.15, 0.8, 2, 14, 5, 1, () => '#2e3440');
      roof(g, -0.9, -0.15, 0.2, 0.85, 16, 9, '#6a3a2a', '#8a7560', true);
      cone(g, 0.6, 0.45, 16, 13, '#262626');
      block(g, 0.3, 0.05, 0.75, 0.2, 0, 6, '#5a4030', '#202020');
    } else if (type === 'kraftverk') {
      block(g, -0.76, -0.76, -0.6, -0.6, 0, 74, '#9a9690'); block(g, -0.76, -0.76, -0.6, -0.6, 62, 5, '#b03030'); block(g, -0.76, -0.76, -0.6, -0.6, 50, 4, '#e8e8e8');
      coolingTower(g, 0.45, -0.55, 24, 50);
      shadow(g, -0.95, -0.2, 0.2, 0.85, 0.3);
      block(g, -0.95, -0.2, 0.2, 0.85, 0, 24, '#9a5a44', '#6e6a66');
      winY(g, -0.95, 0.2, 0.85, 4, 20, 7, 2, () => '#2e3440');
      winX(g, -0.2, 0.85, 0.2, 4, 20, 5, 2, () => '#262b35');
      block(g, -0.5, 0.1, -0.1, 0.5, 24, 8, '#8a4a38');
      coolingTower(g, 0.6, 0.45, 20, 42);
    } else if (type === 'skog') {
      ftree(-0.75, -0.7, 1.1); ftree(-0.2, -0.85, 1.0); ftree(0.5, -0.75, 1.15); ftree(-0.85, -0.05, 1.0);
      for (let k = 0; k < 3; k++) { block(g, -0.55, 0.2 + k * 0.17, 0.0, 0.33 + k * 0.17, 0, 7 - k, '#8a5a2a', '#a8784a'); }
      shadow(g, 0.3, 0.25, 0.75, 0.7);
      block(g, 0.3, 0.25, 0.75, 0.7, 0, 10, '#8a5a32');
      winY(g, 0.3, 0.75, 0.7, 2, 8, 2, 1, () => '#3a4050');
      roof(g, 0.27, 0.22, 0.78, 0.73, 10, 7, '#4a3a2a', '#8a5a32', true);
      ftree(0.85, 0.05, 0.9);
    } else if (type === 'sagverk') {
      block(g, -0.62, -0.62, -0.48, -0.48, 0, 34, '#8a6a4a');
      shadow(g, -0.9, -0.35, 0.55, 0.25, 0.3);
      block(g, -0.9, -0.35, 0.55, 0.25, 0, 18, '#a07a4a');
      winY(g, -0.9, 0.55, 0.25, 3, 15, 6, 1, () => '#3a3020');
      roof(g, -0.94, -0.39, 0.59, 0.29, 18, 10, '#6a6a6e', '#a07a4a', true);
      for (let k = 0; k < 3; k++) block(g, -0.8, 0.45 + k * 0.14, -0.15, 0.57 + k * 0.14, 0, 6 - k, '#8a5a2a', '#b8885a');
      cone(g, 0.6, 0.55, 15, 12, '#d8b060');
    } else if (type === 'gard') {
      shadow(g, -0.7, -0.8, 0.05, -0.15, 0.3);
      block(g, -0.7, -0.8, 0.05, -0.15, 0, 16, '#a8322a');
      poly(g, [P(-0.45, -0.15, 0), P(-0.2, -0.15, 0), P(-0.2, -0.15, 11), P(-0.45, -0.15, 11)], '#f0ece0');
      roof(g, -0.74, -0.84, 0.09, -0.11, 16, 12, '#4e4640', '#a8322a', true);
      cylinder(g, 0.45, -0.75, 9, 36, '#c8c8c0', true);
      shadow(g, 0.25, -0.35, 0.75, 0.05);
      block(g, 0.25, -0.35, 0.75, 0.05, 0, 12, '#f0ece0');
      winY(g, 0.25, 0.75, 0.05, 2, 10, 3, 1, () => '#4a6080');
      roof(g, 0.22, -0.38, 0.78, 0.08, 12, 9, '#b0412c', '#f0ece0', false);
      for (const [u, w] of [[-0.4, 0.4], [-0.1, 0.65], [0.3, 0.6], [0.65, 0.4]]) cylinder(g, u, w, 4, 5, '#e0c060');
    } else if (type === 'kvarn') {
      block(g, 0.6, -0.7, 0.72, -0.58, 0, 56, '#9a4a3a');
      cylinder(g, 0.55, -0.15, 8, 32, '#d8d8d0', true);
      shadow(g, -0.85, -0.55, 0.4, 0.7, 0.3);
      block(g, -0.85, -0.55, 0.4, 0.7, 0, 20, '#c8b8a0');
      winY(g, -0.85, 0.4, 0.7, 3, 17, 6, 2, () => '#36404e');
      winX(g, -0.55, 0.7, 0.4, 3, 17, 5, 2, () => '#2a3240');
      for (let k = 0; k < 4; k++) roof(g, -0.85 + k * 0.3125, -0.55, -0.85 + (k + 1) * 0.3125, 0.7, 20, 8, '#7a7a80', '#c8b8a0', false);
      cylinder(g, 0.62, 0.3, 8, 30, '#d8d8d0', true);
    }
  });
}
// A house being built: lower floors, wooden scaffolding all around and a crane for big buildings.
function scaffoldSprite(kind, stage) {
  return sprite('sc' + kind + stage, TW + 8, 150, 150 - TH / 2 - 4, g => {
    const full = kind === 'tower' ? 70 : kind === 'flat' ? 30 : 12, w = kind === 'house' ? 0.3 : 0.34;
    const hh = Math.max(4, Math.round(full * (stage + 1) / 4));
    shadow(g, -w, -w, w, w, 0.2);
    block(g, -w, -w, w, w, 0, hh, kind === 'house' ? '#d8cbb0' : '#b0a898', '#8a8478');
    const pole = (px, py) => block(g, px - 0.015, py - 0.015, px + 0.015, py + 0.015, 0, hh + 6, '#a07840');
    const e = w + 0.06;
    for (const [px, py] of [[-e, -e], [e, -e], [-e, e], [e, e], [0, e], [e, 0]]) pole(px, py);
    for (let z = 4; z <= hh + 4; z += 6) {
      poly(g, [P(-e, e, z), P(e, e, z), P(e, e, z + 1.5), P(-e, e, z + 1.5)], '#c8a060');
      poly(g, [P(e, -e, z), P(e, e, z), P(e, e, z + 1.5), P(e, -e, z + 1.5)], '#a88448');
    }
    if (kind !== 'house') {
      block(g, -w - 0.02, -w - 0.02, -w + 0.02, -w + 0.02, 0, hh + 30, '#f2c14e');
      poly(g, [P(-w, -w, hh + 30), P(w + 0.3, -w, hh + 30), P(w + 0.3, -w, hh + 32), P(-w, -w, hh + 32)], '#f2c14e');
      block(g, w + 0.25, -w - 0.01, w + 0.27, -w + 0.01, hh + 14, 16, '#555');
    }
  });
}
// Train depot: a brick engine shed over the track with a big door at the end.
function depotSprite(hz) {
  return sprite('dep' + (hz ? 1 : 0), TW + 12, 120, 120 - TH / 2 - 4, g => {
    const [x0, y0, x1, y1] = hz ? [-0.46, -0.36, 0.46, 0.36] : [-0.36, -0.46, 0.36, 0.46];
    shadow(g, x0, y0, x1, y1, 0.25);
    block(g, x0, y0, x1, y1, 0, 20, '#9a4a38');
    if (hz) { winY(g, x0, x1, y1, 8, 16, 4, 1, () => '#2e3440'); poly(g, [P(x1, -0.2, 0), P(x1, 0.2, 0), P(x1, 0.2, 15), P(x1, -0.2, 15)], '#1c1c1c'); }
    else { winX(g, y0, y1, x1, 8, 16, 4, 1, () => '#262b35'); poly(g, [P(-0.2, y1, 0), P(0.2, y1, 0), P(0.2, y1, 15), P(-0.2, y1, 15)], '#1c1c1c'); }
    roof(g, x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 20, 11, '#4a4e54', '#9a4a38', hz);
    block(g, x0 + 0.1, y0 + 0.1, x0 + 0.17, y0 + 0.17, 24, 14, '#6a3a2a');
  });
}
// Bus depot: a garage with a wide door and a yellow BUS sign.
function busDepotSprite(hz) {
  return sprite('bdep' + (hz ? 1 : 0), TW + 12, 110, 110 - TH / 2 - 4, g => {
    const [x0, y0, x1, y1] = hz ? [-0.44, -0.4, 0.44, 0.4] : [-0.4, -0.44, 0.4, 0.44];
    shadow(g, x0, y0, x1, y1, 0.22);
    block(g, x0, y0, x1, y1, 0, 16, '#7d8a99', '#5a6470');
    if (hz) { poly(g, [P(x1, -0.24, 0), P(x1, 0.24, 0), P(x1, 0.24, 11), P(x1, -0.24, 11)], '#2a2e34'); for (let z = 2; z < 11; z += 3) poly(g, [P(x1, -0.24, z), P(x1, 0.24, z), P(x1, 0.24, z + 0.6), P(x1, -0.24, z + 0.6)], '#4a5058'); winY(g, x0, x1, y1, 6, 13, 4, 1, () => '#bfe4ff'); }
    else { poly(g, [P(-0.24, y1, 0), P(0.24, y1, 0), P(0.24, y1, 11), P(-0.24, y1, 11)], '#2a2e34'); for (let z = 2; z < 11; z += 3) poly(g, [P(-0.24, y1, z), P(0.24, y1, z), P(0.24, y1, z + 0.6), P(-0.24, y1, z + 0.6)], '#4a5058'); winX(g, y0, y1, x1, 6, 13, 4, 1, () => '#9cc2de'); }
    block(g, -0.18, -0.06, 0.18, 0.06, 16, 7, '#f2c230');
    const [tx, ty] = P(0, 0.06, 19.5); // a small bus pictogram on the sign
    g.fillStyle = '#1a1a1a'; g.fillRect(tx - 6, ty - 3, 12, 5); g.fillStyle = '#bfe4ff'; for (const k of [-4, -1, 2]) g.fillRect(tx + k, ty - 2, 2, 2);
    g.fillStyle = '#1a1a1a'; g.fillRect(tx - 4, ty + 2, 2, 1); g.fillRect(tx + 2, ty + 2, 2, 1);
  });
}
function stationSprites(st, tx = st.x, ty = st.y) {
  const out = [], base = depth(tx + 0.5, ty + 0.5), flip = ROT % 2 === 1;
  if (st.kind === 'central') return centralSprites(st, tx, ty, base);
  if (st.net === 'road') {
    const hz = roadHoriz(st.x, st.y) !== flip;
    if (st.civic) return out; // the loading bay outside a market square or store: nothing is built
    if (st.kind === 'goods') { out.push({ d: base + 0.05, s: goodsYardSprite(hz) }); return out; }
    out.push({ d: base + 0.05, s: sprite('rs' + (hz ? 1 : 0), TW + 8, 90, 90 - TH / 2 - 4, g => {
      const [x0, y0, x1, y1] = hz ? [-0.2, 0.3, 0.2, 0.42] : [0.3, -0.2, 0.42, 0.2]; // on the sidewalk beside the road
      shadow(g, x0, y0, x1, y1, 0.1);
      block(g, x0, y0, x1, y1, 0, 9, '#8fb8d8');
      block(g, x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 9, 2, '#2a5a9a');
      const [px, py] = hz ? [-0.3, 0.4] : [0.4, -0.3];
      block(g, px, py, px + 0.03, py + 0.03, 0, 16, '#dddddd');
      block(g, px - 0.05, py - 0.02, px + 0.08, py + 0.05, 16, 7, '#f2c230');
    }) });
  } else {
    const hz = railHoriz(tx, ty) !== flip;
    if (st.kind === 'freight') {
      const ts = st.tiles || [], mid = ts[Math.floor(ts.length / 2)], pile = freightPileAt(st, tx, ty);
      if (pile) out.push({ d: base + (pile.far ? -0.4 : 0.42), s: cargoPileSprite(pile.vd, pile.c) });
      out.push({ d: base + 0.3, s: freightSprite(hz, idx(tx, ty) === mid) }); return out;
    }
    if (st.kind !== 'freight') return passStationParts(st, tx, ty, base);
    const can = (far) => g => {
      const [x0, y0, x1, y1] = hz ? (far ? [-0.48, -0.47, 0.48, -0.3] : [-0.48, 0.3, 0.48, 0.47]) : (far ? [-0.47, -0.48, -0.3, 0.48] : [0.3, -0.48, 0.47, 0.48]);
      for (const t of [0.15, 0.85]) {
        const px = hz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, py = hz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t;
        block(g, px - 0.015, py - 0.015, px + 0.015, py + 0.015, 0, 14, '#555');
      }
      block(g, x0, y0, x1, y1, 14, 2.5, '#a0322a');
    };
    out.push({ d: base - 0.4, s: sprite('rcF' + (hz ? 1 : 0), TW + 8, 90, 90 - TH / 2 - 4, can(true)) });
    out.push({ d: base + 0.45, s: sprite('rcN' + (hz ? 1 : 0), TW + 8, 90, 90 - TH / 2 - 4, can(false)) });
  }
  return out;
}

// ===================== building =====================
function buildCost(kind, i) {
  if (kind === 'wire') return G.rail[i] && !wireSet().has(i) ? COST.wire : 0; // ⚡ overhead wire over track
  if (kind === 'buslane') return laneOk(i) && !hasLane(i) ? COST.buslane : 0;  // 🟥 bus lane on a town street
  if (occ[i] && occ[i].k === 't') { const tn = tunById(occ[i].id); return kind === 'riv' ? COST.rivTrack * 4 : tn && tn.net === kind ? 0 : -1; } // a tunnel portal
  const t = G.terrain[i], o = occ[i], st = o && o.k === 's' ? stById(o.id) : null;
  const house = o && o.k === 'h' ? HOUSE_MOVE[houseKind(i % N, (i / N) | 0, G.towns[o.t])].cost : 0;
  if (o && o.k === 'd' && kind !== 'riv') { const dp = depById(o.id); return dp && dp.net === kind ? 0 : -1; }
  if (kind === 'road') {
    if (t === 1 || (o && !st && !house) || (st && st.net !== 'road')) return -1;
    if (G.rail[i] && !isStraightBit(G.rail[i])) return -1;
    if (G.road[i]) return 0;
    return COST.road + house + (t === 2 ? COST.trees : 0) + (G.rail[i] ? COST.crossing : 0);
  }
  if (kind === 'rail') {
    if (t === 1 || (o && !st && !house) || (st && st.net !== 'rail')) return -1;
    if (G.rail[i]) return 0;
    return COST.rail + house + (t === 2 ? COST.trees : 0) + (G.road[i] ? COST.crossing : 0);
  }
  if (kind === 'riv') {
    if (o && (o.k === 'i' || o.k === 'c')) return -1;
    if (st) return G.vehicles.some(v => v.orders.includes(st.id)) ? -1 : COST.rivStation;
    if (o && o.k === 'd') return COST.rivDepot;
    if (house) return house;
    if (G.road[i] || G.rail[i]) return COST.rivTrack;
    if (t === 2) return COST.trees;
    return 0;
  }
  return -1;
}
function applyBuild(kind, i) {
  const x = i % N, y = (i / N) | 0, o = occ[i];
  if (kind === 'wire') { addWire(i); return false; }
  if (kind === 'buslane') { addLane(i); redrawAround(x, y); return false; }
  let housesChanged = false;
  if (o && o.k === 'h') {
    const t = G.towns[o.t], hk = houseKind(x, y, t), lv = levelOf(t, i), civic = civicAt(t, i);
    t.houses = t.houses.filter(h => h !== i); delete t.lv[i]; delete t.civic[i];
    occ[i] = null; housesChanged = true;
    moveQueue.push({ from: i, t: t.id, kind: hk, lv, civic });
    if (kind === 'riv') { redrawAround(x, y); return true; }
  }
  if (kind === 'road') { G.road[i] = 1; if (G.terrain[i] === 2) G.terrain[i] = 0; }
  else if (kind === 'rail') { G.rail[i] = 1; if (G.terrain[i] === 2) G.terrain[i] = 0; }
  else if (kind === 'riv') {
    if (o && o.k === 't') removeTunnel(o.id); // the whole tunnel goes
    else if (o && o.k === 'd') { G.depots = G.depots.filter(d => d.id !== o.id); occ[i] = null; G.rail[i] = 0; G.road[i] = 0; }
    else if (o && o.k === 's') { const sd = stById(o.id); G.stations = G.stations.filter(s => s.id !== o.id); for (const ti of (sd && sd.tiles) || [i]) { occ[ti] = null; G.road[ti] = 0; G.rail[ti] = 0; redrawAround(ti % N, (ti / N) | 0); } if (selSt === o.id) selSt = null; }
    else if (G.rail[i]) { const q = squareAt(i); if (q) removeSquare(q); G.rail[i] = 0; dropWire(i); dropSignal(i); }
    else if (G.road[i]) { G.road[i] = 0; dropLane(i); }
    else if (G.terrain[i] === 2) G.terrain[i] = 0;
  }
  redrawAround(x, y);
  return housesChanged;
}
function lineTiles(a, b, xFirst = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) {
  const out = [], push = (x, y) => { if (inb(x, y)) { const i = idx(x, y); if (!out.includes(i)) out.push(i); } };
  const sxn = Math.sign(b.x - a.x), syn = Math.sign(b.y - a.y);
  if (xFirst) {
    for (let x = a.x; ; x += sxn) { push(x, a.y); if (x === b.x) break; }
    for (let y = a.y; ; y += syn) { push(b.x, y); if (y === b.y) break; }
  } else {
    for (let y = a.y; ; y += syn) { push(a.x, y); if (y === b.y) break; }
    for (let x = a.x; ; x += sxn) { push(x, b.y); if (x === b.x) break; }
  }
  return out;
}
function previewCost(kind, tiles) { if (kind === 'rail' && pieceMode()) return piecePlan(tiles).reduce((a, p) => a + Math.max(0, p.cost), 0); if (kind === 'rail2') { const P = doublePreview(tiles); return P ? P.cost : 0; } if (kind === 'rail') return railPlan(tiles).reduce((a, p) => a + p.cost, 0); let c = 0; for (const i of tiles) { const k = buildCost(kind, i); if (k > 0) c += k; } return c; }
// What a build would take away (anything that is not plain grass).
function removals(kind, tiles) {
  const n = { trees: 0, house: 0, flat: 0, tower: 0, road: 0, rail: 0, station: 0, depot: 0 };
  for (const i of tiles) {
    if (buildCost(kind, i) <= 0) continue;
    const o = occ[i];
    if (o && o.k === 'h') { n[houseKind(i % N, (i / N) | 0, G.towns[o.t])]++; continue; }
    if (kind === 'riv') {
      if (o && o.k === 'd') n.depot++; else if (o && o.k === 's') n.station++; else if (G.rail[i]) n.rail++; else if (G.road[i]) n.road++; else if (G.terrain[i] === 2) n.trees++;
    } else if (G.terrain[i] === 2) n.trees++;
  }
  const L = [], add = (k, one, many, icon) => { if (n[k]) L.push(`${icon} ${n[k]} ${n[k] === 1 ? one : many}`); };
  add('house', 'house', 'houses', '🏠'); add('flat', 'block of flats', 'blocks of flats', '🏢'); add('tower', 'tower', 'towers', '🏙️');
  add('station', 'station', 'stations', '🚉'); add('depot', 'depot', 'depots', '🔧'); add('road', 'road tile', 'road tiles', '🛣️'); add('rail', 'track tile', 'track tiles', '🛤️'); add('trees', 'tile of trees', 'tiles of trees', '🌲');
  return { list: L, houses: n.house + n.flat + n.tower };
}
function commitBuild(kind, tiles, confirmed) {
  if (kind === 'rail' && pieceMode()) return pieceCommit(tiles); // one chosen piece at a time
  if (kind === 'rail') return railCommit(tiles, confirmed);
  if (kind === 'rail2') return railCommit2(tiles, confirmed);
  const cost = previewCost(kind, tiles);
  if (!confirmed && cost > 0 && cost <= G.money) {
    const rm = removals(kind, tiles);
    if (rm.list.length) {
      askConfirm({
        title: kind === 'riv' ? 'Demolish?' : 'This removes something',
        lines: rm.list,
        note: rm.houses ? `Houses are not torn down: you move them to a new spot nearby (within ${MOVE_RADIUS} tiles). They stand in scaffolding for a while before people move back in.` : '',
        cost, ok: kind === 'riv' ? 'Demolish' : 'Build', onOk: () => commitBuild(kind, tiles, true),
      });
      return;
    }
  }
  if (cost === 0) {
    if (kind === 'riv' && tiles.some(i => buildCost('riv', i) < 0)) toast('Cannot demolish (industry or station in use)');
    return;
  }
  if (cost > G.money) { toast('Not enough money! Need ' + fmt(cost)); return; }
  let hc = false, blocked = 0;
  for (const i of tiles) { const k = buildCost(kind, i); if (k > 0) { spend(k); if (applyBuild(kind, i)) hc = true; } else if (k < 0) blocked++; }
  if (hc || kind === 'riv') recalcCatchments();
  const x = tiles[tiles.length - 1] % N, y = (tiles[tiles.length - 1] / N) | 0;
  fx(x, y, '-' + fmt(cost), '#ff9a8a');
  if (blocked && kind !== 'riv') toast(blocked + ' tiles could not be built (water/buildings)');
  nextMove();
}

// ---------- moving houses ----------
const canPlaceHouse = (i, from) => canHouse(i) && Math.max(Math.abs(i % N - from % N), Math.abs(((i / N) | 0) - ((from / N) | 0))) <= MOVE_RADIUS;
function moveSpots(m) { const out = []; for (let i = 0; i < N * N; i++) if (canPlaceHouse(i, m.from)) out.push(i); return out; }
function nextMove() {
  while (moveQueue.length) {
    const m = moveQueue[0];
    if (moveSpots(m).length) {
      $('#banner span').innerHTML = `🏗️ Move the ${m.kind === 'house' ? 'house' : m.kind === 'flat' ? 'block of flats' : 'tower'}: tap a highlighted spot nearby${moveQueue.length > 1 ? ` (${moveQueue.length} left)` : ''}`;
      $('#bannerX').textContent = 'Place for me';
      $('#banner').style.display = 'flex';
      const fx_ = m.from % N, fy = (m.from / N) | 0; centerOn(fx_, fy);
      return;
    }
    moveQueue.shift(); toast('No free space nearby – the house could not be moved and was torn down');
  }
  $('#banner').style.display = 'none'; $('#bannerX').textContent = 'Cancel';
}
function placeMovedHouse(i) {
  const m = moveQueue.shift(), x = i % N, y = (i / N) | 0;
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  const site = { i, t: m.t, kind: m.kind, lv: m.lv, civic: m.civic, start: G.day, until: G.day + HOUSE_MOVE[m.kind].days };
  G.sites.push(site); occ[i] = { k: 'c', site };
  redrawAround(x, y); fx(x, y, '🏗️');
  nextMove();
}
function autoPlaceMove() {
  const m = moveQueue[0]; if (!m) return;
  const spots = moveSpots(m), fx_ = m.from % N, fy = (m.from / N) | 0;
  const near = s => { const x = s % N, y = (s / N) | 0, road = DIRS.some(([a, b]) => inb(x + a, y + b) && G.road[idx(x + a, y + b)]); return Math.hypot(x - fx_, y - fy) - (road ? 1.5 : 0); };
  spots.sort((a, b) => near(a) - near(b));
  placeMovedHouse(spots[0]);
}
function finishSites() {
  let done = false;
  for (const site of [...G.sites]) {
    if (G.day < site.until) continue;
    const t = G.towns[site.t], x = site.i % N, y = (site.i / N) | 0;
    G.sites = G.sites.filter(q => q !== site);
    occ[site.i] = { k: 'h', t: t.id }; t.houses.push(site.i);
    townData(t); t.lv[site.i] = site.lv || (site.kind === 'tower' ? 5 : site.kind === 'flat' ? 4 : 2); if (site.civic) t.civic[site.i] = site.civic;
    redrawAround(x, y); fx(x, y, '🏠 Moved in!'); done = true;
  }
  if (done) recalcCatchments();
}
function buildStation(x, y, net, kind) {
  const i = idx(x, y);
  if (stationAt(x, y)) { openStation(stationAt(x, y)); return; }
  if (G.terrain[i] === 1 || occ[i]) return toast('Cannot build here');
  if (net === 'road' && G.rail[i]) return toast((kind === 'goods' ? 'A goods yard' : 'A stop') + ' cannot be built on rails');
  if (net === 'rail' && G.road[i]) return toast('A station cannot be built on a road');
  const cost = (net === 'road' ? (kind === 'goods' ? COST.gyard : COST.rstation) : COST.tstation) + (G.terrain[i] === 2 ? COST.trees : 0);
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  if (G.terrain[i] === 2 && !buildStation.ok) {
    askConfirm({ title: 'This removes something', lines: ['🌲 1 tile of trees'], cost, ok: 'Build', onOk: () => { buildStation.ok = true; buildStation(x, y, net, kind); buildStation.ok = false; } });
    return;
  }
  spend(cost);
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  if (net === 'road') G.road[i] = 1; else G.rail[i] = 1;
  const st = { id: G.nextId++, name: stationName(x, y, net, kind), x, y, net, cargo: {}, houses: 0, inds: [], towns: [], lastVisit: -999, want: new Set() };
  if (kind === 'goods') st.kind = 'goods'; // a goods yard: trucks load and unload freight here
  G.stations.push(st); occ[i] = { k: 's', id: st.id }; catchment(st);
  redrawAround(x, y);
  fx(x, y, '-' + fmt(cost), '#ff9a8a');
  openStation(st); askStationName(st); if (kind !== 'goods') maybeVillage(st);
}
// Which way a train depot at i opens: onto a track that already leads to it, or else onto a straight track
// running past – then a curve is laid each way into that track, so trains can leave the depot both ways.
function depotJoin(i, dirs) {
  const nb = dirs.find(d => { const q = stepT(i, d); return q >= 0 && touches(G.rail[q], oppD(d)); });
  if (nb !== undefined) return nb;
  const d = dirs.find(d => { const q = stepT(i, d); return q >= 0 && isStraightBit(G.rail[q]) && G.rail[q] !== straightBit(d) && !occ[q] && !isDiag(q) && !sigSet().has(q) && !G.road[q] && !(G.bridges && G.bridges.length && bridgeAt(q)); });
  if (d !== undefined) { const q = stepT(i, d), [s1, s2] = G.rail[q] === SEG_NS ? [0, 2] : [1, 3]; G.rail[q] |= segBit(oppD(d), s1) | segBit(oppD(d), s2); }
  return d;
}
// ↻ Turn a train depot a quarter round: the curves laid into a passing track for it are taken up again,
// and it opens onto the tracks on its new sides instead.
function turnDepot(dep) {
  const i = idx(dep.x, dep.y), old = G.rail[i] & SEG_NS ? [0, 2] : [1, 3], now = old[0] === 0 ? [1, 3] : [0, 2];
  for (const d of old) {
    const q = stepT(i, d); if (q < 0 || occ[q]) continue;
    const m = G.rail[q], curves = [0, 1, 2, 3].filter(s => s !== oppD(d) && hasSeg(m, oppD(d), s)).reduce((a, s) => a | segBit(oppD(d), s), 0);
    if (curves && isStraightBit(m & ~curves)) G.rail[q] = m & ~curves; // only our own curves into a straight track
  }
  const nb = depotJoin(i, now); G.rail[i] = straightBit(nb === undefined ? now[0] : nb);
  for (const v of G.vehicles) if (v.type === 'tag' && v.inDepot === dep.id && v.state === 'depot') v.hd = depotExit(dep);
  for (let d = 0; d < 4; d++) { const q = stepT(i, d); if (q >= 0) redrawAround(q % N, (q / N) | 0); }
  redrawAround(dep.x, dep.y);
}
function buildDepot(x, y, net = 'rail', kind) {
  const i = idx(x, y);
  const here = occ[i] && occ[i].k === 'd' ? depById(occ[i].id) : null;
  if (here) { openDepot(here); return; }
  if (G.terrain[i] === 1 || occ[i]) return toast('Cannot build here');
  if (net === 'rail' && G.road[i]) return toast('A train depot cannot be built on a road');
  if (net === 'road' && G.rail[i]) return toast('A bus depot cannot be built on rails');
  const cost = (net === 'rail' ? COST.depot : kind === 'truck' ? COST.tdepot : COST.rdepot) + (G.terrain[i] === 2 ? COST.trees : 0);
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  if (G.terrain[i] === 2 && !buildDepot.ok) {
    askConfirm({ title: 'This removes something', lines: ['🌲 1 tile of trees'], cost, ok: 'Build', onOk: () => { buildDepot.ok = true; buildDepot(x, y, net, kind); buildDepot.ok = false; } });
    return;
  }
  spend(cost);
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  if (net === 'rail') {
    const nb = depotJoin(i, [0, 1, 2, 3]);
    G.rail[i] = nb === undefined ? SEG_EW : straightBit(nb);
  } else G.road[i] = 1;
  const t = nearestTown(x, y, 14), n = G.depots.length + 1, base = (t ? t.name : 'Country') + (net === 'rail' ? ' Train Depot' : kind === 'truck' ? ' Truck Depot' : ' Bus Depot');
  const dep = { id: G.nextId++, x, y, net, name: base + (G.depots.some(d => d.name === base) ? ' ' + n : '') };
  if (kind === 'truck') dep.kind = 'truck';
  G.depots.push(dep); occ[i] = { k: 'd', id: dep.id };
  redrawAround(x, y); fx(x, y, '-' + fmt(cost), '#ff9a8a');
  if (net === 'rail') openDepotTurn(dep); else openDepot(dep);
}
// a new train depot: turn it the way you want it now, as with a station – later it stays as it is
function openDepotTurn(dep) {
  openPanel(() => depById(dep.id) ? {
    html: `<h3>🔧 New train depot</h3>
      <div class="row muted">Turn the depot so it opens onto your track. It cannot be turned once it is done.</div>
      <div class="row grid"><button class="chip" data-a="turn">↻ Turn</button><button class="chip on" data-a="ok">✓ Done</button></div>`,
    h: { turn: () => turnDepot(dep), ok: () => openDepot(dep) },
  } : null, true);
}
function stationName(x, y, net, kind) {
  const t = nearestTown(x, y, 14);
  let base = t ? t.name : 'Countryside';
  if (!t || Math.hypot(t.x - x, t.y - y) > 7) {
    const d = G.inds.find(d => Math.abs(d.x - x) <= 4 && Math.abs(d.y - y) <= 4);
    if (d) base = indShortName(d);
  }
  if (base !== (t ? t.name : 'Countryside') && !G.stations.some(st => st.name === base)) return base; // at an industry: just its short name
  const sfx = kind === 'goods' ? [' Goods Yard', ' Freight Yard', ' Loading Bay', ' Warehouse', ' Goods', ' Yard', ' Freight'] : net === 'road' ? [' Square', ' Center', ' North', ' South', ' East', ' West', ' Terminal'] : [' Central', ' North Station', ' South Station', ' East Station', ' West Station', ' Yard'];
  for (const s of sfx) if ((base + s).length <= 28 && !G.stations.some(st => st.name === base + s)) return base + s; // names fit the name box
  return base + ' ' + G.nextId;
}

// A short name for an industry, for station names: the town and one word – "Rimini Forest", "Rimini Apples",
// "Lucca Steel" – instead of "Rimini Apple Orchard Freight Yard".
function indWord(d) {
  const D = IND[d.type]; if (!D) return '';
  if (!D.n.includes(' ')) return D.n; // Forest, Sawmill, Farm, Dairy
  const W = { 'Apple Orchard': 'Apples', 'Cow Farm': 'Cows', 'Pig Farm': 'Pigs', 'Chicken Farm': 'Chickens', 'Potato Farm': 'Potatoes', 'Oil Well': 'Oil', 'Oil Refinery': 'Refinery', 'Iron Ore Mine': 'Iron', 'Printing Works': 'Printing', 'Sausage Factory': 'Sausages' };
  return W[D.n] || D.n.split(' ')[0]; // otherwise its first word: Coal, Power, Food, Steel, Paper, Fuel
}
function indShortName(d) { const D = IND[d.type]; return D && d.name.endsWith(D.n) ? (d.name.slice(0, -D.n.length).trim() + ' ' + indWord(d)).trim() : d.name; }
// the same for a station that has the long industry name already (older games): used on the line map
const FREIGHT_ENDS = / (Freight Yard|Goods Yard|Loading Bay|Depot Yard|Freight|Goods|Loading|Yard|Sidings|Warehouse|Trade Park)$/;
function stationShortName(st) {
  if (!st || !st.name) return st ? st.name : '';
  const d = G.inds.find(d => IND[d.type] && Math.abs(d.x - st.x) <= 5 && Math.abs(d.y - st.y) <= 5 && st.name.startsWith(d.name));
  if (!d) return st.name;
  const rest = st.name.slice(d.name.length).replace(FREIGHT_ENDS, '').trim();
  return (indShortName(d) + (rest ? ' ' + rest : '')).trim();
}

// Name suggestions for a station: the town or industry nearby with a few different endings.
function nameIdeas(st, n = 4) {
  const t = nearestTown(st.x, st.y, 14), d = G.inds.find(d => Math.abs(d.x - st.x) <= 4 && Math.abs(d.y - st.y) <= 4);
  const bases = [...new Set([t && t.name, d && indShortName(d), t && Math.hypot(t.x - st.x, t.y - st.y) > 4 ? t.name + (st.y < t.y ? ' North' : ' South') : null].filter(Boolean))];
  if (!bases.length) bases.push('Countryside');
  const ends = st.kind === 'goods' ? [' Goods Yard', ' Freight Yard', ' Loading Bay', ' Warehouse', ' Goods', ' Yard', ' Freight', ' Trade Park']
    : st.net === 'road' || st.net === 'tram' ? [' Square', ' Center', ' Market', ' Terminal', ' Corner', ' High Street', ' Church', ' Park', ' Bridge', ' Gate']
    : st.kind === 'freight' ? [' Freight', ' Goods Yard', ' Sidings', ' Depot Yard', ' Loading', ' Junction']
    : [' Central', ' Station', ' Halt', ' Junction', ' Parkway', ' Road', ' Town', ' Village'];
  const all = d ? [indShortName(d)] : []; for (const e of ends) for (const b of bases) all.push(b + e); // the short industry name first
  const used = new Set(G.stations.filter(s => s !== st).map(s => s.name));
  const free = all.filter(x => !used.has(x) && x.length <= 28), off = (nameIdeas.k = (nameIdeas.k || 0)) % Math.max(1, free.length);
  return [...free.slice(off), ...free.slice(0, off)].slice(0, n);
}
function askStationName(st) { askName(st, st.kind === 'goods' ? 'Name your goods yard' : st.net === 'road' || st.net === 'tram' ? 'Name your stop' : 'Name your station', () => nameIdeas(st)); }
// Name ideas for a town: names from the list that no other town uses.
function townIdeas(t, n = 4) {
  const used = new Set(G.towns.filter(o => o !== t).map(o => o.name)), free = TOWN_NAMES.filter(x => !used.has(x) && x !== t.name);
  const off = (nameIdeas.k * 7) % Math.max(1, free.length);
  return [...free.slice(off), ...free.slice(0, off)].slice(0, n);
}
function askTownName(t) { askName(t, 'Name your town', () => townIdeas(t)); }
function askName(st, title, ideas) {
  const box = $('#nameBox'), inp = $('#nmInput');
  $('#nmTitle').textContent = title;
  inp.value = st.name;
  const fill = () => { $('#nmSug').innerHTML = ideas().map(s => `<button>${esc(s)}</button>`).join(''); $('#nmSug').querySelectorAll('button').forEach(b => b.onclick = () => { inp.value = b.textContent; }); };
  nameIdeas.k = 0; fill();
  $('#nmMore').onclick = () => { nameIdeas.k += 4; fill(); };
  const done = () => { const v = inp.value.replace(/[<>&"]/g, '').trim().slice(0, 28); if (v) st.name = v; box.classList.add('hide'); if (panelRender) { panelHtml = ''; refreshPanel(); } };
  $('#nmOk').onclick = done; inp.onkeydown = e => { if (e.key === 'Enter') done(); };
  box.classList.remove('hide');
}

// ===================== vehicles =====================
function bfs(s, t, net) {
  const arr = net === 'road' ? G.road : G.rail;
  const prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N);
  let h = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (h < tl) {
    const c = q[h++]; if (c === t) break;
    const x = c % N, y = (c / N) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny);
      if (prev[n] < 0 && arr[n]) { prev[n] = c; q[tl++] = n; }
    }
  }
  if (!(t >= 0 && t < N * N) || prev[t] < 0) return null; // a stop that is not on the map: no way
  const path = []; for (let c = t; c !== s; c = prev[c]) path.push(c);
  return path.reverse();
}
function buyTrainAt(p, stops) {
  const type = p.type, T = VT[type], model = type === 'tag' ? (p.model || 'ranger') : null, L = model && LOCOS[model];
  const wagons = type === 'tag' ? (L.flex ? Math.max(2, Math.min(maxWagonsOf(model), p.wagons)) : L.set || p.wagons) : 0, cab = truckType(type) ? (TRUCK_CABS[p.cab] ? p.cab : newestCab(curYear())) : undefined, bus = type === 'buss' ? (BUS_MODELS[p.bus] ? p.bus : newestBus(curYear())) : undefined, tram = type === 'sparv' ? (TRAM_MODELS[p.tram] ? p.tram : newestTram(curYear())) : undefined, price = type === 'tag' ? trainPrice(model, wagons) : cab ? truckPrice(type, cab) : bus ? busPrice(bus) : tram ? tramPrice(tram) : T.price, dep = p.depot, a = stops[0], b = stops[1], net = T.net;
  if (G.money < price) return toast('Not enough money!');
  // first make sure it can get out of the depot to its first stop – or it would only stand inside the depot
  { const tmp = { type, model, wagons }, w = type === 'tag' && needsWire(tmp), hd0 = type === 'tag' ? depotExit(dep) : 0, i0 = idx(dep.x, dep.y), nt = net === 'rail' ? 'track' : net === 'tram' ? 'tram track' : 'road';
    rrDepth = 0;
    const ok = net === 'rail' ? [0, 1, 2, 3].some(h => railRoute(i0, h, a, false, w ? tmp : null)) : !!bfs(i0, idx(a.x, a.y), net);
    if (!ok) { toast(`⚠️ Not bought: ${w ? (L ? L.n : T.n) + ' is electric and needs ⚡ overhead wires all the way from ' + dep.name + ' to ' + a.name + ' (Trains → 🔧 Depots → ⚡ Wires)' : dep.name + ' is not joined by ' + nt + ' to ' + a.name}. No money was taken.`, 6000); return; } }
  spend(price);
  G.vcount[type] = (G.vcount[type] || 0) + 1;
  const v = { id: G.nextId++, name: (L ? L.n : T.n) + ' ' + G.vcount[type], type, model, cab, bus, tram, cargo: p.cargo, wagons,
    orders: stops.map(s => s.id), ord: 0, px: dep.x + 0.5, py: dep.y + 0.5, dir: 0, state: 'moving', timer: 0, at: null,
    load: 0, loadFrom: null, loadDay: 0, profitThis: 0, profitLast: 0, status: '', value: price, full: false, path: null, trail: [], wait: 0, fresh: false, built: G.day };
  if (type === 'tag') { v.hd = depotExit(dep); v.lastT = idx(dep.x, dep.y); v.state = 'depot'; v.inDepot = dep.id; }
  G.vehicles.push(v); recalcWants();
  fx(dep.x, dep.y, '-' + fmt(price), '#ff9a8a');
  const way = net === 'rail' ? 'track' : net === 'tram' ? 'tram track' : 'road';
  const me = type === 'tag' ? v : null; // electric trains only find ways under the wires
  const reach = (fromI, hd, to) => net === 'rail' ? !!(railRoute(fromI, hd, to, false, me) || railRoute(fromI, oppD(hd), to, false, me)) : !!bfs(fromI, idx(to.x, to.y), net);
  const aEnd = (a.tiles || [idx(a.x, a.y)])[0];
  const wireNote = me && needsWire(me) ? ' with ⚡ overhead wires' : '';
  if (!reach(idx(dep.x, dep.y), type === 'tag' ? v.hd : 0, a)) toast('⚠️ The depot is not connected by ' + way + wireNote + ' to ' + a.name + ' yet – build ' + way + (wireNote ? ' and wires' : '') + '!', 4500);
  else if (!(net === 'rail' ? [0, 1, 2, 3].some(h => railRoute(aEnd, h, b, false, me)) : bfs(idx(a.x, a.y), idx(b.x, b.y), net))) toast('⚠️ There is no ' + way + ' between ' + a.name + ' and ' + b.name + ' yet – build one!', 4500);
  else if (!wcOfVeh(v).some(c => stops.some(s => accepts(s, c)))) toast('⚠️ Neither station accepts ' + wcOfVeh(v).map(c => CARGO[c].n.toLowerCase()).join(', '), 4500);
  else toast(v.name + ' leaves ' + dep.name + '!');
  openVehicle(v);
}
function sellVehicle(v) {
  const refund = sellValue(v);
  G.money += refund;
  G.vehicles = G.vehicles.filter(x => x.id !== v.id);
  recalcWants(); if (follow === v.id) follow = null; selVeh = null;
  toast(v.name + ' sold for ' + fmt(refund));
}
const sellValue = v => v.value * Math.max(0.2, 0.6 - (G.day - (v.built || 0)) / 360 * 0.05);
function arrive(v, st) {
  v.at = st.id; v.state = 'loading'; v.resSec = null; v.timer = 2 * (typeof staffLv === 'function' ? staffStopF() : 1); v.path = null; v.pts = null; st.lastVisit = G.day; v.status = '';
  if (v.load > 0 && v.loadFrom !== st.id && accepts(st, v.cargo)) {
    const from = stById(v.loadFrom);
    const dist = from ? Math.abs(from.x - st.x) + Math.abs(from.y - st.y) : 5;
    const days = G.day - v.loadDay, exp = dist / 1.2 + 10;
    const tf = Math.max(0.25, Math.min(1, 1 - (days - exp) / 120));
    const pay = v.load * dist * CARGO[v.cargo].rate * tf * (v.type === 'tag' ? 1.25 + Math.min(0.5, dist / 120) : 1) * (v.cargo !== 'pass' && !v.own && typeof staffLv === 'function' ? staffSalesF() : 1);
    G.money += pay; G.incomeYear += pay; v.profitThis += pay;
    if (!v.own) { const Y = yrData(); Y.del[v.cargo] = (Y.del[v.cargo] || 0) + v.load; }
    fx(st.x, st.y, '+' + fmt(pay));
    const ind = st.inds.map(id => G.inds[id]).find(d => IND[d.type].acc.includes(v.cargo) && !(v.cargo === 'pass' && !IND[d.type].hub));
    if (ind && IND[ind.type].hub) { ind.out = ind.out || {}; ind.out[v.cargo] = (ind.out[v.cargo] || 0) + v.load; ind.mDel += v.load; } // waits for a ship or a plane
    else if (ind) { ind.stock += v.load; ind.mDel += v.load; }
    if (v.cargo !== 'pass') { st.got = st.got || {}; st.got[v.cargo] = (st.got[v.cargo] || 0) + v.load; } // shown in heaps beside the station
    v.load = 0; v.loadFrom = null;
  }
  v.ord = (v.ord + 1) % v.orders.length;
}
function loadStep(v, st) {
  const cap = capOf(v); if (v.load >= cap) return;
  const avail = Math.floor(st.cargo[v.cargo] || 0), take = Math.min(cap - v.load, avail);
  if (take > 0) { if (v.load === 0) { v.loadFrom = st.id; v.loadDay = G.day; } st.cargo[v.cargo] -= take; v.load += take; }
}
function trailPoint(v, d) {
  let px = v.px * TS, py = v.py * TS, acc = 0; const tr = v.trail;
  for (let i = tr.length - 1; i >= 0; i--) {
    const q = tr[i], L = Math.hypot(px - q.x, py - q.y);
    if (L > 0 && acc + L >= d) { const f = (d - acc) / L; return { x: px + (q.x - px) * f, y: py + (q.y - py) * f, a: Math.atan2(py - q.y, px - q.x) }; }
    acc += L; px = q.x; py = q.y;
  }
  return { x: px, y: py, a: v.dir };
}
// Old saves did not keep the trail: lay it back along the track behind the engine, so the wagons
// stand behind it again and the train can turn round.
function rebuildTrail(v) {
  const L = trainLen(v) + 6, pts = [];
  let t = idx(Math.floor(v.px), Math.floor(v.py)), back = oppD(v.hd >= 0 ? v.hd : 1), len = 0, px = v.px * TS, py = v.py * TS;
  if (!touches(G.rail[t], back)) back = [0, 1, 2, 3].find(d => touches(G.rail[t], d) && d !== v.hd);
  for (let k = 0; k < 12 && len < L && back !== undefined; k++) {
    const n = stepT(t, back); if (n < 0 || !touches(G.rail[n], oppD(back))) break;
    const q = { x: (n % N + 0.5) * TS, y: (((n / N) | 0) + 0.5) * TS }, D = Math.hypot(q.x - px, q.y - py);
    for (let s = 3; s <= D; s += 3) pts.push({ x: px + (q.x - px) * s / D, y: py + (q.y - py) * s / D }); // a point every 3 px, like a moving train
    len += D; px = q.x; py = q.y;
    const into = oppD(back); back = [0, 1, 2, 3].find(d => d !== into && hasSeg(G.rail[n], into, d)); t = n;
  }
  v.trail = pts.reverse();
}
function reverseTrain(v) {
  const L = trainLen(v), pts = [{ x: v.px * TS, y: v.py * TS }];
  for (let d = 3; d <= L; d += 3) pts.push(trailPoint(v, d));
  const tail = pts[pts.length - 1];
  v.trail = pts.slice(0, -1).map(p => ({ x: p.x, y: p.y }));
  v.px = tail.x / TS; v.py = tail.y / TS;
  // the new front points away from the rest of the train (this also works when the train stands in a bend)
  const last = v.trail[v.trail.length - 1];
  v.dir = last ? Math.atan2(tail.y - last.y, tail.x - last.x) : v.dir + Math.PI;
  v.lastT = idx(Math.floor(v.px), Math.floor(v.py));
}
function pathPts(v, path) {
  const pts = []; let prev = idx(Math.floor(v.px), Math.floor(v.py));
  for (let k = 0; k < path.length; k++) {
    const sqp = squarePath(path, k, prev, pts); if (sqp) { k = sqp.k; prev = sqp.prev; continue; }
    const t = path[k], nx = path[k + 1], cx = t % N + 0.5, cy = ((t / N) | 0) + 0.5;
    if (nx !== undefined) {
      const d1 = [t % N - prev % N, ((t / N) | 0) - ((prev / N) | 0)], d2 = [nx % N - t % N, ((nx / N) | 0) - ((t / N) | 0)];
      if (Math.abs(d1[0]) + Math.abs(d1[1]) === 1 && (d1[0] !== d2[0] || d1[1] !== d2[1]) && diagRun(t, dirBetween(t, prev), dirBetween(t, nx))) {
        pts.push([cx - d1[0] / 2, cy - d1[1] / 2, t], [cx + (d2[0] - d1[0]) / 4, cy + (d2[1] - d1[1]) / 4, t], [cx + d2[0] / 2, cy + d2[1] / 2, t]);
        prev = t; continue;
      }
      if (Math.abs(d1[0]) + Math.abs(d1[1]) === 1 && (d1[0] !== d2[0] || d1[1] !== d2[1])) {
        const ccx = cx - d1[0] / 2 + d2[0] / 2, ccy = cy - d1[1] / 2 + d2[1] / 2;
        for (const q of [0, 0.25, 0.5, 0.75, 1]) {
          const c = Math.cos(q * Math.PI / 2), sn = Math.sin(q * Math.PI / 2);
          pts.push([ccx - d2[0] / 2 * c + d1[0] / 2 * sn, ccy - d2[1] / 2 * c + d1[1] / 2 * sn, t]);
        }
        prev = t; continue;
      }
    }
    pts.push([cx, cy, t]); prev = t;
  }
  return pts;
}
// A full train or truck is heavier and drives slower: freight up to 35 % slower, passengers 10 %.
function loadSpeed(v) { const f = Math.min(1, v.load / Math.max(1, capOf(v))); return 1 - f * (v.cargo === 'pass' ? 0.1 : 0.35) * (v.type === 'tag' ? powerFactor(v) : 1); }
// How far a bus or truck may drive before it comes too close to the one in front going the same way.
// Two that stand on the same spot (bought together) go one after the other: the newer one waits.
const ROAD_GAP = 0.42, TRAILER_GAP = 0.2;
// Where a road train has been lately, so its trailer can follow the road round corners.
function trackHist(v) {
  const h = v._h || (v._h = []), last = h[h.length - 1];
  if (!last || Math.hypot(last[0] - v.px, last[1] - v.py) > 0.6) { h.length = 0; h.push([v.px, v.py]); return; } // a jump (depot, new map): start again
  if (Math.hypot(last[0] - v.px, last[1] - v.py) >= 0.04) { h.push([v.px, v.py]); if (h.length > 16) h.shift(); }
}
// The point `dist` tiles back along the way the road train came.
function trailerPt(v, dist) {
  const h = v._h || []; let x = v.px, y = v.py, left = dist;
  for (let k = h.length - 1; k >= 0; k--) {
    const l = Math.hypot(h[k][0] - x, h[k][1] - y);
    if (l >= left) { const f = left / l; return [x + (h[k][0] - x) * f, y + (h[k][1] - y) * f]; }
    left -= l; x = h[k][0]; y = h[k][1];
  }
  return [x - Math.cos(v.dir) * left, y - Math.sin(v.dir) * left];
}
// The way a bus or truck is about to drive, also before it has turned (just bought, or turning at a stop).
function headOf(v) {
  if (!v.pts && v.path) v.pts = pathPts(v, v.path);
  const nx = v.state === 'moving' && v.pts && v.pts[v.pi];
  return nx && Math.hypot(nx[0] - v.px, nx[1] - v.py) > 0.001 ? Math.atan2(nx[1] - v.py, nx[0] - v.px) : v.dir;
}
function roomAhead(v) {
  BLOCKER.delete(v); if (v._blk) delete v._blk; // older saves carry a copy of it
  const dir = headOf(v), fx = Math.cos(dir), fy = Math.sin(dir); let room = Infinity;
  for (const u of G.vehicles) {
    if (u === v || u.type === 'tag' || u.state === 'depot') continue;
    const dx = u.px - v.px, dy = u.py - v.py; if (Math.abs(dx) > 1 || Math.abs(dy) > 1) continue;
    if (Math.cos(headOf(u) - dir) < 0.3) continue; // coming the other way or crossing: they pass each other
    const along = dx * fx + dy * fy, side = Math.abs(-dx * fy + dy * fx);
    if (side > 0.3 || along < -0.01) continue;
    if (along < 0.01 && u.id > v.id) continue; // side by side: the older one goes first
    const rr = along - ROAD_GAP - (u.type === 'langtradare' ? TRAILER_GAP : u.type === 'sparv' ? Math.max(0, tramLen(u) - 0.2) : 0); if (rr < room) BLOCKER.set(v, u);
    room = Math.min(room, along - ROAD_GAP - (u.type === 'langtradare' ? TRAILER_GAP : u.type === 'sparv' ? Math.max(0, tramLen(u) - 0.2) : 0));
  }
  return room;
}
let SIG_SWAP = 0.5; // days
function updateVehicle(v, dt) {
  const T = VT[v.type];
  const c = runOf(v) * (typeof ageRunF === 'function' ? ageRunF(v) : 1) / 360 * dt; G.money -= c; G.costYear += c; v.profitThis -= c; if (!v.own) yrData().run += c;
  if (v.state === 'depot') {
    if (v.fixUntil) { if (G.day < v.fixUntil) { const n = Math.ceil(v.fixUntil - G.day); v.status = '🔧 Being repaired – ready in ' + n + (n === 1 ? ' day' : ' days'); return; } finishRepair(v); }
    if (v.type === 'tag') pickDepotExit(v); // track on both sides: out the way that leads to its stop
    if (!depotExitFree(v)) { v.status = 'Waiting in the depot'; return; }
    v.state = 'moving'; v.status = ''; v.inDepot = null;
  }
  if (v.state === 'loading') {
    const st = stById(v.at);
    if (!st) { v.state = 'moving'; return; }
    loadStep(v, st); v.timer -= dt;
    if (v.timer <= 0) {
      if (v.full && st.id === v.orders[0] && v.load < capOf(v)) v.status = 'Waiting for full load';
      else { v.state = 'moving'; v.at = null; v.path = null; v.pts = null; v.status = ''; v.fresh = true; }
    }
    return;
  }
  if (!v.path) {
    if (v.wait > 0) { v.wait -= dt; return; }
    const tgt = v.goDepot ? depById(v.goDepot) : stById(v.orders[v.ord]);
    if (!tgt) { if (v.goDepot) { v.goDepot = null; v.status = 'The depot was demolished'; return; } v.status = 'Destination no longer exists'; v.wait = 10; return; }
    const s = idx(Math.floor(v.px), Math.floor(v.py)), ti = idx(tgt.x, tgt.y);
    if (v.type === 'tag') {
      const p = trainPath(v, tgt);
      if (!p && v.goDepot) { // the depot cannot be reached: another depot it can reach, or back to its route
        const alt = G.depots.filter(d => d.net === 'rail' && d.id !== v.goDepot).sort((a, b) => Math.hypot(a.x - v.px, a.y - v.py) - Math.hypot(b.x - v.px, b.y - v.py)).find(d => trainPath(v, d));
        if (alt) { v.goDepot = alt.id; v.status = 'Going to ' + alt.name + ' for a repair'; return; }
        v.goDepot = null; v.newWagons = null; v.holdDepot = false; v.status = ''; v.path = null; v.pts = null;
        toast(`🔧 ${esc(v.name)} cannot reach a train depot – the repair is cancelled and it goes back to its route. Join a depot to its track.`, 6000, [vehGo(v)]); return;
      }
      if (!p) { v.status = 'No route found!'; v.wait = 4; return; }
      if (!p.length && v.goDepot) { enterRepair(v); return; }
      if (!p.length) { arrive(v, tgt); return; }
      v.fresh = false; v.path = p; v.pi = 0; v.status = ''; v.pts = pathPts(v, p);
    }
    else {
    if (s === ti && Math.hypot(v.px - tgt.x - 0.5, v.py - tgt.y - 0.5) < 0.05) { if (v.goDepot) enterRepair(v); else arrive(v, tgt); return; }
    let p = s === ti ? [] : bfs(s, ti, T.net);
    if (!p && v.goDepot) { // a bus, tram or truck that cannot reach its depot: another one, or back to its route
      const alt = G.depots.filter(d => d.net === T.net && d.id !== v.goDepot && (v.type === 'sparv' || isTruck(v) === (d.kind === 'truck'))).sort((a, b) => Math.hypot(a.x - v.px, a.y - v.py) - Math.hypot(b.x - v.px, b.y - v.py)).find(d => bfs(s, idx(d.x, d.y), T.net));
      if (alt) { v.goDepot = alt.id; v.status = 'Going to ' + alt.name + ' for a repair'; return; }
      v.goDepot = null; v.holdDepot = false; v.status = ''; v.path = null; v.pts = null;
      toast(`🔧 ${esc(v.name)} cannot reach a depot – the repair is cancelled and it goes back to its route`, 5000, [vehGo(v)]); return;
    }
    if (!p) { v.status = 'No route found!'; v.wait = 4; return; }
    v.pts = null;
    if (v.type === 'tag' && v.fresh && p.length) {
      const n = p[0], dx = (n % N + 0.5) - v.px, dy = ((n / N) | 0) + 0.5 - v.py;
      if (dx * Math.cos(v.dir) + dy * Math.sin(v.dir) < -0.1 && v.trail.length > 2) {
        reverseTrain(v);
        const s2 = idx(Math.floor(v.px), Math.floor(v.py));
        p = s2 === ti ? [] : bfs(s2, ti, T.net);
        if (!p) { v.status = 'No route found!'; v.wait = 4; return; }
      }
    }
    v.fresh = false; v.path = p; v.pi = 0; v.status = '';
    if (!p.length) p.push(ti);
    v.pts = pathPts(v, p);
    }
  }
  if (v.broken > G.day) { v.status = v.oldBreak ? '💨 Broken down – it is old' : '💥 Broken down – it needs a repair'; return; } else if (v.broken) { v.broken = 0; if ((v.status || '').startsWith('💥')) v.status = ''; }
  let d = (v.type === 'tag' ? trainSpeed(v) : roadSpeed(v)) * loadSpeed(v) * (isWorn(v) ? WORN_SPEED : 1) * trafficFactor(v) * dt;
  if (v.type !== 'tag') { // buses and trucks keep their distance to the one in front going the same way
    if (v.ghost > 0) v.ghost -= dt;
    const room = v.ghost > 0 ? Infinity : roomAhead(v);
    if (room <= 0) {
      if (!v.status) v.status = 'In a queue'; v.queued = true; v.qTime = (v.qTime || 0) + dt;
      // gridlock: the ones in front wait, in a ring, for this one – it squeezes through
      if (v.qTime > 2) { let u = BLOCKER.get(v), k = 0; while (u && u !== v && k++ < 8) u = u.queued ? BLOCKER.get(u) : null; if (u === v) { v.ghost = 1.5; v.qTime = 0; } }
      return;
    }
    v.qTime = 0;
    if (v.queued) { v.queued = false; if (v.status === 'In a queue') v.status = ''; }
    d = Math.min(d, room);
  }
  let guard = 0; // a way can change at a signal; never go round and round within one step
  while (d > 0 && guard++ < 60) {
    if (!v.pts) v.pts = pathPts(v, v.path);
    if (v.pi >= v.pts.length) {
      if (v.shunt) { // the end of a shunting move: turn round here and find the way to the stop again
        v.shunt = false; reverseTrain(v); const c = Math.cos(v.dir), s = Math.sin(v.dir); v.hd = Math.abs(c) > Math.abs(s) ? (c > 0 ? 1 : 3) : (s > 0 ? 2 : 0);
        v.lastT = idx(Math.floor(v.px), Math.floor(v.py)); v.path = null; v.pts = null; v.status = ''; break;
      }
      if (v.goDepot) { enterRepair(v); break; }
      const tgt = stById(v.orders[v.ord]); if (tgt) arrive(v, tgt); else v.path = null; break;
    }
    const [tx, ty, ti] = v.pts[v.pi];
    if (!(T.net === 'road' ? G.road[ti] : T.net === 'tram' ? tramHas(ti) : G.rail[ti])) { v.path = null; v.pts = null; break; }
    if (v.type !== 'tag' && G.rail[ti] && (G.road[ti] || (v.type === 'sparv' && tramHas(ti))) && G._closed instanceof Set && G._closed.has(ti) && ti !== idx(Math.floor(v.px), Math.floor(v.py))) { v.status = 'Waiting at a level crossing'; break; }
    if (v.type !== 'tag' && v.status === 'Waiting at a level crossing') v.status = '';
    if (v.type === 'tag' && ti !== v.lastT) {
      const entering = isSignal(ti) || v.mustCheck; // 🚦 a signal you placed: wait at red until the block behind it is free (also after a new way was picked at a red light)
      if ((entering || isJunction(ti)) && v.sigLook !== ti && !(G.day - v.sigSwap < SIG_SWAP)) { // once at each signal and switch: is there a free way round what is taken ahead?
        v.sigLook = ti;
        if (freeWayAtSignal(v, v.goDepot ? depById(v.goDepot) : stById(v.orders[v.ord]))) { v.sigSwap = G.day; continue; } // then not again for half a day while it stands there: two equally good ways made it change its mind for ever
      }
      if (entering && !canEnterBlock(v, ti, v.pi) && !(typeof deadlockGo === 'function' && deadlockGo(v, v.pi))) {
        v.status = 'Waiting at a red signal'; v.redAt = v.lastT; if (v.redSince == null) v.redSince = G.day; v.redWait = (v.redWait || 0) + dt;
        // after a while look for another free way, e.g. the other track of a passing loop – and check that way too
        // before driving on (it may start with a switch rather than a signal)
        if (v.redWait > 1.5 * (typeof staffLv === 'function' ? staffStopF() : 1)) { v.redWait = 0; const tgt = v.goDepot ? depById(v.goDepot) : stById(v.orders[v.ord]); const p = tgt && (freePlatformWay(v, tgt) || wayAround(v, tgt) || trainPath(v, tgt, true)); if (p && p.length) { v.shunt = false; v.path = p; v.pi = 0; v.pts = pathPts(v, p); v.mustCheck = true; } }
        break;
      }
      v.mustCheck = false;
      if (v.lastT !== undefined && v.lastT >= 0) v.hd = dirBetween(v.lastT, ti);
      v.lastT = ti; v.redAt = null; v.redSince = null; v.stuckNote = false; v.redWait = 0; v.sigLook = null; v.sigSwap = null; if (v.status === 'Waiting at a red signal') v.status = '';
      if (v.resSec != null) { const r = resList(v).filter(x => x !== sections()[ti]); v.resSec = r.length ? r : null; }
      if (v.resT) pruneResT(v);
    }
    const dx = tx - v.px, dy = ty - v.py, L = Math.hypot(dx, dy);
    if (L > 0.001) v.dir = Math.atan2(dy, dx);
    if (L <= d) { v.px = tx; v.py = ty; d -= L; v.pi++; }
    else { v.px += dx / L * d; v.py += dy / L * d; d = 0; }
  }
  if (v.type === 'langtradare') trackHist(v);
  if (v.type === 'tag') {
    const hx = v.px * TS, hy = v.py * TS, last = v.trail[v.trail.length - 1];
    if (!last || Math.hypot(last.x - hx, last.y - hy) >= 3) { v.trail.push({ x: hx, y: hy }); if (v.trail.length > 200) v.trail.shift(); }
  }
}

// ===================== simulation =====================
// how much can wait: a bus stop is small, a tram stop a bit bigger, a station or yard holds the most
function cargoCap(st) { return st.kind === 'goods' || st.kind === 'freight' ? 600 : st.net === 'rail' ? 400 : st.kind === 'central' ? 300 : st.net === 'tram' ? 200 : 120; }
function addCargo(st, c, a) { st.cargo[c] = Math.min(cargoCap(st), (st.cargo[c] || 0) + a); }
function distribute(ind, c, amt) {
  ind.mProd += amt;
  const sts = stsWanting(ind, c);
  if (!sts.length) return;
  ind.mTrans += amt;
  for (const s of sts) addCargo(s, c, amt / sts.length);
}
const stsWanting = (ind, c) => (tickSts ? tickSts.get(ind.id) || [] : G.stations.filter(s => s.inds.includes(ind.id))).filter(s => s.want.has(c));
let tickSts = null; // during the industries' turn: the stations of each industry
function tick(dt) {
  const prevDay = Math.floor(G.day), prevMonth = Math.floor(G.day / 30), prevYear = Math.floor(G.day / 360);
  G.day += dt;
  for (const st of G.stations) if (st.want.has('pass') && st.houses > 0) addCargo(st, 'pass', (st.pop || 0) / 24 * 0.22 * dt);
  tickSts = new Map(); for (const s of G.stations) for (const i of new Set(s.inds)) { const l = tickSts.get(i); if (l) l.push(s); else tickSts.set(i, [s]); }
  for (const d of G.inds) {
    const D = IND[d.type]; if (!D.prod) continue;
    let amt;
    if (!D.acc.length) amt = d.rate / 30 * dt * (d.type === 'skog' ? orElse(d.treeF, 1) : 1);
    else { const conv = Math.min(d.stock, Math.max(0.5, d.stock * 0.1) * dt); d.stock -= conv; amt = conv * 0.8; }
    if (amt > 0) { distribute(d, D.prod, amt); if (D.prod2) distribute(d, D.prod2, amt * 0.6); } // a sawmill also makes wood chips
  }
  tickSts = null;
  G._closed = closedCrossings();
  for (const v of G.vehicles) { try { updateVehicle(v, dt); } catch (e) { v.path = null; v.pts = null; v.resSec = null; v.wait = 2; gameError(e, v.name); } } // one vehicle in trouble must not stop the game
  if (Math.floor(G.day) !== prevDay && G.sites.length) finishSites();
  if (Math.floor(G.day / 30) !== prevMonth) monthly();
  if (Math.floor(G.day / 360) !== prevYear) yearly();
}
// A forest only gives timber from the trees around it: cut them down and the wagons stay empty.
// Trees slowly grow back on free grass nearby.
const FOREST_R = 3, FOREST_FULL = 14;
function forestTiles(d) { const out = []; for (let y = d.y - FOREST_R; y <= d.y + 1 + FOREST_R; y++) for (let x = d.x - FOREST_R; x <= d.x + 1 + FOREST_R; x++) if (inb(x, y)) out.push(idx(x, y)); return out; }
const freeLandTile = i => G.terrain[i] !== 1 && !G.road[i] && !G.rail[i] && !occ[i];
function forestMonth(d, grow = true) {
  const tiles = forestTiles(d);
  if (grow && Math.random() < 0.35) { const grass = tiles.filter(i => G.terrain[i] === 0 && freeLandTile(i)); if (grass.length) { const i = grass[RI(0, grass.length - 1)]; G.terrain[i] = 2; redrawAround(i % N, (i / N) | 0); } }
  d.trees = tiles.filter(i => G.terrain[i] === 2 && freeLandTile(i)).length;
  d.treeF = Math.min(1, d.trees / FOREST_FULL);
}
function monthly() {
  for (const s of G.stations) if (s.got) for (const c in s.got) { s.got[c] *= 0.5; if (s.got[c] < 1) delete s.got[c]; } // delivered goods are taken away bit by bit
  const interest = G.loan * (typeof staffLv === 'function' ? staffRate() : 0.06) / 12; spend(interest); yrData().int += interest;
  let grew = false;
  for (const t of G.towns) {
    if (typeof townOwned === 'function' && !townOwned(t)) continue; // land you have not bought lies still
    const served = G.stations.some(s => s.towns.includes(t.id) && s.lastVisit > G.day - 60) || metroServes(t);
    // towns with a station that trains or buses visit grow much faster
    const steps = served ? 3 : Math.random() < 0.3 ? 1 : 0;
    for (let k = 0; k < steps; k++) grew = growTown(t) || grew;
  }
  if (grew) recalcCatchments();
  for (const d of G.inds) if (d.type === 'skog') forestMonth(d);
  for (const d of G.inds) {
    d.lProd = d.mProd; d.lTrans = d.mTrans; d.lDel = d.mDel; d.mProd = d.mTrans = d.mDel = 0;
    if (!IND[d.type].acc.length && Math.random() < 0.025) {
      const good = d.lProd > 0 && d.lTrans / d.lProd > 0.5;
      const up = Math.random() < (good ? 0.75 : 0.4);
      d.rate = Math.max(30, Math.min(320, Math.round(d.rate * (up ? 1.5 : 0.7))));
      toast(`📰 ${d.name} ${up ? 'increases' : 'reduces'} production!`, 4000);
    }
  }
  if (G.money < 0) toast('⚠️ Your cash is negative – take a loan in the 💰 menu!', 3500);
  save(true);
}
function yearly() {
  for (const v of G.vehicles) { v.profitLast = v.profitThis; v.profitThis = 0; }
  const res = G.incomeYear - G.costYear;
  G.lastIncome = G.incomeYear; G.lastCost = G.costYear; G.incomeYear = 0; G.costYear = 0;
  toast(`🎉 Happy New Year ${baseYear() + Math.floor(G.day / 360)}!<br>Last year's result: <b class="${res >= 0 ? 'pos' : 'neg'}">${fmt(res)}</b>`, 5000);
}

// ===================== save / load =====================
function save(silent) {
  if (!G) return;
  while (moveQueue.length) autoPlaceMove();
  const enc = a => Array.from(a).join('');
  const d = Object.assign({}, G, {
    terrain: enc(G.terrain), road: enc(G.road), rail: Array.from(G.rail, m => String.fromCharCode(48 + m)).join(''), railV: G.railV || 2,
    sqIndex: null, diag: null, _closed: null, // rebuilt while playing
    stations: G.stations.map(s => Object.assign({}, s, { want: null })),
    // the trail says where the wagons stand: without it a train cannot turn round at a terminus after loading
    vehicles: G.vehicles.map(v => Object.assign({}, v, { path: null, pts: null, trail: v.type === 'tag' ? (v.trail || []).slice(-60).map(q => ({ x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 })) : [] })),
    world: typeof packWorld === 'function' ? packWorld(G.world) : G.world, // the other maps of the island
  });
  try {
    localStorage.setItem(SAVE_KEY + SLOT, JSON.stringify(d));
    localStorage.setItem(META_KEY + SLOT, JSON.stringify({ version: SAVE_VERSION, company: G.company, year: baseYear() + Math.floor(G.day / 360), money: G.money, vehicles: G.vehicles.length }));
    if (!silent) toast('💾 Game saved');
  }
  catch (e) { logError('Could not save', e); toast('Could not save: ' + e.message, 8000); } // never silent: the player must know
}
function load(slot) {
  const raw = localStorage.getItem(SAVE_KEY + slot); if (!raw) return false;
  try {
    const d = JSON.parse(raw), dec = s => Uint8Array.from(s, ch => +ch);
    d.terrain = dec(d.terrain); d.road = dec(d.road); d.rail = d.railV === 2 ? Uint8Array.from(d.rail, ch => ch.charCodeAt(0) - 48) : dec(d.rail);
    for (const v of d.vehicles) { v.fresh = true; if (v.state === 'moving') v.path = null; }
    if (d.world && typeof unpackWorld === 'function') unpackWorld(d.world);
    G = d; SLOT = slot; if (!G.company) G.company = 'Pixel Transport Co.';
    if (G.terrain.length !== N * N && typeof growMap === 'function') growMap(G.world ? G.world.active : 4); // an old, smaller map grows
    afterLoad();
    // start at the head office, or else in a town on your own land
    const own = typeof townOwned === 'function' && G.land ? G.towns.find(townOwned) : null, t0 = G.prop || own || G.towns[0];
    centerOn(t0.x, t0.y);
    return true;
  } catch (e) { console.error(e); return false; }
}

// ===================== camera & rendering =====================
const cv = $('#cv'); let ctx = cv.getContext('2d'); // vehsprite.js swaps it while it makes a picture
let dpr = 1, vw = 0, vh = 0;
const cam = { x: 0, y: 0, z: 1 };
const iso = (tx, ty, z = 0) => { const [u, v] = rotPt(tx, ty); return { x: OX + (u - v) * TW / 2, y: (u + v) * TH / 2 - z }; };
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 3); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; clampCam(); // full phone resolution: sharp vehicles
  // the info panel and the turn buttons sit right above the toolbar, whatever its real height is on this phone
  if (typeof layoutBars === 'function') layoutBars();
}
function clampCam() {
  const w = vw / cam.z, h = vh / cam.z;
  cam.x = Math.max(-w * 0.5, Math.min(N * TW - w * 0.5, cam.x));
  cam.y = Math.max(-h * 0.5, Math.min(N * TH - h * 0.5, cam.y));
}
function centerOnF(tx, ty) { const p = iso(tx, ty); cam.x = p.x - vw / cam.z / 2; cam.y = p.y - vh / cam.z / 2; clampCam(); }
function centerOn(tx, ty) { const p = iso(tx + 0.5, ty + 0.5); cam.x = p.x - vw / cam.z / 2; cam.y = p.y - vh / cam.z / 2; clampCam(); }
const s2w = (sxp, syp) => ({ x: sxp / cam.z + cam.x, y: syp / cam.z + cam.y });
const s2tf = (sxp, syp) => {
  const w = s2w(sxp, syp), X = (w.x - OX) / (TW / 2), Y = w.y / (TH / 2), [x, y] = unrotPt((Y + X) / 2, (Y - X) / 2);
  return { x, y };
};
// The range of tiles that can show inside a rectangle of the world picture.
function screenTiles(wx0, wy0, wx1, wy1) {
  let x0 = N, y0 = N, x1 = 0, y1 = 0;
  for (const [wx, wy] of [[wx0, wy0], [wx1, wy0], [wx0, wy1], [wx1, wy1]]) {
    const X = (wx - OX) / (TW / 2), Y = wy / (TH / 2), [x, y] = unrotPt((Y + X) / 2, (Y - X) / 2);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x0: Math.max(0, Math.floor(x0) - 2), y0: Math.max(0, Math.floor(y0) - 2), x1: Math.min(N - 1, Math.ceil(x1) + 4), y1: Math.min(N - 1, Math.ceil(y1) + 4) };
}
const s2t = (sxp, syp) => { const t = s2tf(sxp, syp); return { x: Math.floor(t.x), y: Math.floor(t.y) }; };
// Turn the world 90 degrees; the spot in the middle of the screen stays in the middle.
function rotateView(dir) {
  if (!G) return;
  const c = s2tf(vw / 2, vh / 2);
  ROT = (ROT + dir + 4) % 4; G.rot = ROT;
  redrawAll(); centerOnF(c.x, c.y); updateCompass();
}
// Compass: north is tile direction (0, -1); the needle points where north is on the screen right now.
let compassDeg = 0;
function updateCompass() {
  const [u, v] = rotVec(0, -1), sxn = (u - v) * TW / 2, syn = (u + v) * TH / 2;
  let deg = Math.atan2(sxn, -syn) * 180 / Math.PI;
  while (deg - compassDeg > 180) deg -= 360; while (deg - compassDeg < -180) deg += 360; // turn the short way
  compassDeg = deg;
  $('#cmpNeedle').style.transform = `rotate(${deg}deg)`; $('#cmpN').style.transform = `rotate(${-deg}deg)`;
}
function quadPath(x0, y0, x1, y1) {
  const a = iso(x0, y0), b = iso(x1, y0), c = iso(x1, y1), d = iso(x0, y1);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
}
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// 3D box in tile space: center (cx,cy), heading a, length L, width W (tile units), z0/h in px
let ISO_ROUND = false; // set while vehicles are drawn: boxes with cut corners and an outline, less blocky
function isoBox(cx, cy, a, L, W, z0, h, col, top, front) {
  if (ISO_ROUND && L > 0.06 && W > 0.06) return isoBoxRound(cx, cy, a, L, W, z0, h, col, top, front);
  const f = [Math.cos(a), Math.sin(a)], r = [-Math.sin(a), Math.cos(a)], l = L / 2, w = W / 2;
  const C = [[cx + f[0] * l - r[0] * w, cy + f[1] * l - r[1] * w], [cx + f[0] * l + r[0] * w, cy + f[1] * l + r[1] * w],
             [cx - f[0] * l + r[0] * w, cy - f[1] * l + r[1] * w], [cx - f[0] * l - r[0] * w, cy - f[1] * l - r[1] * w]];
  const NR = [f, r, [-f[0], -f[1]], [-r[0], -r[1]]];
  if (z0 <= 2) { // shadow
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath();
    const so = unrotVec(0.06, -0.02);
    C.forEach((p, k) => { const q = iso(p[0] + so[0], p[1] + so[1]); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fill();
  }
  for (let k = 0; k < 4; k++) {
    const n = rotVec(NR[k][0], NR[k][1]); if (n[0] + n[1] <= 0) continue;
    const p = C[k], q = C[(k + 1) % 4];
    const A = iso(p[0], p[1], z0), B = iso(q[0], q[1], z0), Bt = iso(q[0], q[1], z0 + h), At = iso(p[0], p[1], z0 + h);
    ctx.fillStyle = (k === 0 && front) ? front : shade(col, 0.6 + 0.3 * (n[1] - n[0] + 1.4) / 2.8);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(Bt.x, Bt.y); ctx.lineTo(At.x, At.y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = top || shade(col, 1.15); ctx.beginPath();
  C.forEach((p, k) => { const q = iso(p[0], p[1], z0 + h); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fill();
}
function isoBoxRound(cx, cy, a, L, W, z0, h, col, top, front) {
  const f = [Math.cos(a), Math.sin(a)], r = [-Math.sin(a), Math.cos(a)], l = L / 2, w = W / 2, c = Math.min(L, W) * 0.22;
  const C = [[f[0] * l - r[0] * w, f[1] * l - r[1] * w], [f[0] * l + r[0] * w, f[1] * l + r[1] * w], [-f[0] * l + r[0] * w, -f[1] * l + r[1] * w], [-f[0] * l - r[0] * w, -f[1] * l - r[1] * w]];
  const O = [];
  for (let k = 0; k < 4; k++) {
    const p = C[k], q = C[(k + 3) % 4], n = C[(k + 1) % 4], dq = Math.hypot(q[0] - p[0], q[1] - p[1]), dn = Math.hypot(n[0] - p[0], n[1] - p[1]);
    O.push([cx + p[0] + (q[0] - p[0]) / dq * c, cy + p[1] + (q[1] - p[1]) / dq * c], [cx + p[0] + (n[0] - p[0]) / dn * c, cy + p[1] + (n[1] - p[1]) / dn * c]);
  }
  if (z0 <= 2) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); const so = unrotVec(0.06, -0.02); O.forEach((p, k) => { const q = iso(p[0] + so[0], p[1] + so[1]); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fill(); }
  const sil = [];
  for (let k = 0; k < 8; k++) {
    const p = O[k], q = O[(k + 1) % 8], ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey) || 1, n = rotVec(ey / el, -ex / el);
    if (n[0] + n[1] <= 0) continue;
    const A = iso(p[0], p[1], z0), B = iso(q[0], q[1], z0), Bt = iso(q[0], q[1], z0 + h), At = iso(p[0], p[1], z0 + h);
    const isFront = k === 1 && front; // the long face from C0 to C1 is the front end
    ctx.fillStyle = isFront ? front : shade(col, 0.6 + 0.3 * (n[1] - n[0] + 1.4) / 2.8);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(Bt.x, Bt.y); ctx.lineTo(At.x, At.y); ctx.closePath(); ctx.fill();
    sil.push([A, B]);
  }
  ctx.fillStyle = top || shade(col, 1.15); ctx.beginPath();
  O.forEach((p, k) => { const q = iso(p[0], p[1], z0 + h); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.38)'; ctx.lineWidth = 0.7; ctx.stroke(); // the outline round the roof
  ctx.beginPath(); for (const [A, B] of sil) { ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); } ctx.stroke(); // and along the bottom
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 0.6; ctx.beginPath(); // a light edge on the roof
  for (let k = 0; k < 8; k++) { const p = O[k], q = O[(k + 1) % 8], ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey) || 1, n = rotVec(ey / el, -ex / el); if (n[0] + n[1] > 0) continue; const A = iso(p[0], p[1], z0 + h), B = iso(q[0], q[1], z0 + h); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); }
  ctx.stroke();
}
// The long side of a vehicle that faces the camera, so details (windows, wheels, stripes) go on the visible side.
function sideOf(a) { const f = [Math.cos(a), Math.sin(a)], r = [-f[1], f[0]], rv = rotVec(r[0], r[1]), k = rv[0] + rv[1] > 0 ? 1 : -1; return { f, n: [r[0] * k, r[1] * k] }; }
function sideQuad(cx, cy, a, W, s0, s1, z0, z1, col) {
  const { f, n } = sideOf(a), bx = cx + n[0] * (W / 2 + 0.003), by = cy + n[1] * (W / 2 + 0.003);
  const A = iso(bx + f[0] * s0, by + f[1] * s0, z0), B = iso(bx + f[0] * s1, by + f[1] * s1, z0), C2 = iso(bx + f[0] * s1, by + f[1] * s1, z1), D2 = iso(bx + f[0] * s0, by + f[1] * s0, z1);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C2.x, C2.y); ctx.lineTo(D2.x, D2.y); ctx.closePath(); ctx.fill();
}
function wheel(cx, cy, a, W, s, r, rim) {
  const { f, n } = sideOf(a), p = iso(cx + n[0] * (W / 2 + 0.01) + f[0] * s, cy + n[1] * (W / 2 + 0.01) + f[1] * s, r * 0.9);
  ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
  if (ISO_ROUND && !rim) { ctx.fillStyle = '#9a9aa0'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.38, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); }
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 1; ctx.stroke(); }
}
const off = (cx, cy, a, s) => [cx + Math.cos(a) * s, cy + Math.sin(a) * s];
const TRAIN_LOOKS = {
  classic: { name: 'Classic steam', loco: '#262626', locoTop: '#3a3a3a', cab: '#b02a2a', band: '#f2c14e', rim: '#c03030', tender: '#262626', coachLow: '#7a2e24', coachHigh: '#7a2e24', win: '#f0dc8a', roof: '#2e2e2e', steam: true },
  express: { name: 'Express green', loco: '#2f6a3a', locoTop: '#3f8a4a', cab: '#2f6a3a', band: '#f2c14e', rim: '#f2c14e', tender: '#2f6a3a', coachLow: '#6a2a24', coachHigh: '#e8dcb8', win: '#3a4a5a', roof: '#4a4a4a', steam: true },
  diesel: { name: 'Blue diesel', loco: '#2a5aa8', locoTop: '#3a6ab8', cab: '#2a5aa8', band: '#f2f2ea', rim: null, tender: null, coachLow: '#b8c4cc', coachHigh: '#b8c4cc', win: '#2a3a50', roof: '#8a939c', steam: false },
};
function drawLoco(v, look) {
  const a = v.dir, cx = v.px, cy = v.py, fv = rotVec(Math.cos(a), Math.sin(a)), front = fv[0] + fv[1] > 0;
  if (look.steam) {
    const parts = [
      () => { const [x, y] = off(cx, cy, a, -0.19); isoBox(x, y, a, 0.17, 0.22, 5, 11, look.cab); isoBox(x, y, a, 0.21, 0.25, 16, 1.5, '#1a1a1a'); sideQuad(x, y, a, 0.22, -0.06, 0.04, 10, 14, '#bfe4ff'); },
      () => { const [x, y] = off(cx, cy, a, 0.06); isoBox(x, y, a, 0.36, 0.16, 5, 8, look.loco, look.locoTop); for (const q of [-0.1, 0.06]) sideQuad(x, y, a, 0.16, q, q + 0.015, 5, 13, look.band); },
      () => { const [x, y] = off(cx, cy, a, 0.25); isoBox(x, y, a, 0.04, 0.17, 5, 8, '#141414'); },
      () => { const [x, y] = off(cx, cy, a, 0.2); isoBox(x, y, a, 0.05, 0.06, 13, 6, '#141414'); const [dx, dy] = off(cx, cy, a, 0.04); isoBox(dx, dy, a, 0.06, 0.07, 13, 2.5, '#f2c14e'); },
    ];
    isoBox(cx, cy, a, 0.6, 0.2, 2, 3, '#1e1e1e');
    for (const q of (front ? parts : [...parts].reverse())) q();
    const [bx, by] = off(cx, cy, a, 0.29); isoBox(bx, by, a, 0.02, 0.22, 2, 3, '#c03030');
    for (const q of [-0.2, -0.02, 0.14]) wheel(cx, cy, a, 0.2, q, 3.2, look.rim);
    if (v.state === 'moving') { // puffs of steam
      const [sx2, sy2] = off(cx, cy, a, 0.2), t = performance.now() / 1000;
      for (let k = 0; k < 3; k++) { const ph = (t * 1.2 + k / 3) % 1, p = iso(sx2 - Math.cos(a) * ph * 0.3, sy2 - Math.sin(a) * ph * 0.3, 20 + ph * 14); ctx.fillStyle = `rgba(235,235,230,${0.6 * (1 - ph)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2 + ph * 4, 0, Math.PI * 2); ctx.fill(); }
    }
  } else {
    isoBox(cx, cy, a, 0.6, 0.2, 2, 3, '#3a3a3a');
    isoBox(cx, cy, a, 0.58, 0.19, 5, 10, look.loco, look.roof, '#f2c14e');
    sideQuad(cx, cy, a, 0.19, -0.29, 0.29, 8, 9, look.band);
    sideQuad(cx, cy, a, 0.19, 0.17, 0.27, 11, 14, '#1e2a40'); sideQuad(cx, cy, a, 0.19, -0.27, -0.17, 11, 14, '#1e2a40');
    for (const q of [-0.18, -0.1, 0.1, 0.18]) wheel(cx, cy, a, 0.2, q, 2.2, null);
  }
}
function drawWagon(cx, cy, a, v, look, k) {
  if (k === 0 && look.tender) { // coal tender right behind a steam engine
    isoBox(cx, cy, a, 0.32, 0.2, 2, 3, '#1e1e1e'); isoBox(cx, cy, a, 0.3, 0.2, 5, 7, look.tender, '#121212');
    sideQuad(cx, cy, a, 0.2, -0.13, 0.13, 8, 9, look.band);
    for (const q of [-0.09, 0.09]) wheel(cx, cy, a, 0.2, q, 2.6, look.rim);
    return;
  }
  // wagons fill up from the front: with half a load the first half of the wagons are full, the rest empty
  const c = v.mix ? (v.mix[k - 1] || v.cargo) : v.cargo, loaded = v.mix ? mixLoaded(v, k - 1) : v.load > (k - 1) * capOf(v) / Math.max(1, v.wagons) + 0.5;
  isoBox(cx, cy, a, 0.5, 0.2, 2, 2, '#1e1e1e');
  if (c === 'pass') {
    if (look.coachLow !== look.coachHigh) { isoBox(cx, cy, a, 0.48, 0.2, 4, 4, look.coachLow); isoBox(cx, cy, a, 0.48, 0.2, 8, 5, look.coachHigh, look.roof); }
    else isoBox(cx, cy, a, 0.48, 0.2, 4, 9, look.coachLow, look.roof);
    isoBox(cx, cy, a, 0.44, 0.16, 13, 1.5, look.roof);
    for (let q = -0.18; q < 0.2; q += 0.09) sideQuad(cx, cy, a, 0.2, q, q + 0.055, 8.5, 11.5, look.win);
    if (!look.tender) sideQuad(cx, cy, a, 0.2, -0.24, 0.24, 6.5, 7.5, '#2a5aa8');
  } else if (c === 'kol') {
    isoBox(cx, cy, a, 0.46, 0.2, 4, 6, '#4a3a30', loaded ? '#151515' : '#2a2220');
    if (loaded) isoBox(cx, cy, a, 0.36, 0.14, 10, 2, '#1a1a1a');
  } else if (c === 'timmer') {
    isoBox(cx, cy, a, 0.48, 0.2, 4, 2, '#5a4030');
    if (loaded) { isoBox(cx, cy, a, 0.44, 0.16, 6, 5, '#8b5a2b', '#a8784a'); for (const q of [-0.2, 0.2]) sideQuad(cx, cy, a, 0.16, q - 0.01, q + 0.01, 6, 11, '#3a2a1a'); }
  } else if (c === 'spannmal') {
    isoBox(cx, cy, a, 0.46, 0.2, 4, 9, '#c8a050', loaded ? '#e0c070' : '#6a5028');
    if (loaded) isoBox(cx, cy, a, 0.36, 0.13, 13, 2.5, '#e8c878', '#f0d488');
  } else {
    isoBox(cx, cy, a, 0.48, 0.2, 4, 9, look.tender ? '#8a3a2a' : '#6a7a8a', '#5a5a5a');
    // goods van: doors shut when full, wide open and dark inside when empty
    if (loaded) sideQuad(cx, cy, a, 0.2, -0.06, 0.06, 4.5, 12, '#3a2420');
    else { sideQuad(cx, cy, a, 0.2, -0.1, 0.1, 4.5, 12, '#141414'); sideQuad(cx, cy, a, 0.2, 0.1, 0.16, 4.5, 12, '#3a2420'); }
  }
  for (const q of [-0.16, 0.16]) wheel(cx, cy, a, 0.2, q, 2.2, null);
}
function pushVehicle(v, D) {
  const T = VT[v.type];
  if (v.type === 'tag') {
    const look = trainLook(v), units = v.wagons + (look.tender ? 1 : 0);
    const small = (cx, cy, draw, a) => () => pitDraw(cx, cy, () => { const c = iso(cx, cy); ctx.save(); ctx.translate(c.x, c.y); ctx.scale(VEH_SCALE, VEH_SCALE); ctx.translate(-c.x, -c.y); draw(); ctx.restore(); }, a); // lower down in a tunnel cutting
    for (let k = units; k >= 1; k--) {
      const p = trailPoint(v, look.tender ? (k === 1 ? TENDER_GAP : TENDER_GAP + (k - 1) * WAGON_GAP) : 1.5 + k * WAGON_GAP), cx = p.x / TS, cy = p.y / TS, a = p.a;
      if (!underground(cx, cy, a)) D.push({ d: depth(cx, cy), fn: small(cx, cy, () => drawWagon(cx, cy, a, v, look, look.tender ? k - 1 : k), a) });
    }
    if (!underground(v.px, v.py, v.dir)) D.push({ d: depth(v.px, v.py), fn: small(v.px, v.py, () => drawLoco(v, look), v.dir) });
  } else {
    if (underground(v.px, v.py, v.dir)) return; // inside a tunnel
    const f = [Math.cos(v.dir), Math.sin(v.dir)], r = [-f[1], f[0]];
    const off = busLaneOffset(v), cx = v.px + r[0] * off, cy = v.py + r[1] * off; // keep right – in the bus lane where there is one
    const fv = rotVec(f[0], f[1]);
    D.push({ d: depth(cx, cy), fn: () => pitDraw(cx, cy, () => {
      const c0 = iso(cx, cy); ctx.save(); ctx.translate(c0.x, c0.y); ctx.scale(VEH_SCALE, VEH_SCALE); ctx.translate(-c0.x, -c0.y);
      if (v.type === 'buss') drawBus(v, cx, cy, fv); // trucks.js: a bus of its era
      else drawTruck(v, cx, cy, fv); // trucks.js: a truck of its own for every cargo
      ctx.restore();
    }, v.dir) });
  }
  if (v.id === selVeh) D.push({ d: depth(v.px, v.py) + 0.5, fn: () => {
    const p = iso(v.px, v.py); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / cam.z;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 14, 7, 0, 0, Math.PI * 2); ctx.stroke();
  } });
}
let gesture = null, lastT = performance.now();
const textWs = new Map(); // widths of the names on the map, measured once for each size
function textW(s) { const k = ctx.font + s; let w = textWs.get(k); if (w == null) { if (textWs.size > 3000) textWs.clear(); textWs.set(k, w = ctx.measureText(s).width); } return w; }
const onScreen = (x, y, w, h) => x < cam.x + vw / cam.z && x + w > cam.x && y < cam.y + vh / cam.z && y + h > cam.y;
function render(dtReal) {
  if (follow) { const v = vById(follow); if (v) { const p = iso(v.px, v.py); cam.x = p.x - vw / cam.z / 2; cam.y = p.y - vh / cam.z / 2; clampCam(); } else follow = null; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#10180f'; ctx.fillRect(0, 0, cv.width, cv.height);
  const z = cam.z * dpr;
  ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
  ctx.imageSmoothingEnabled = cam.z < 1;
  drawGround(cam.x, cam.y, cam.x + vw / cam.z, cam.y + vh / cam.z);
  // ground overlays
  const ss = selSt ? stById(selSt) : null;
  if (ss) {
    const r = ss.net === 'rail' ? 4 : 3, ts = ss.tiles || [idx(ss.x, ss.y)], xs = ts.map(i => i % N), ys = ts.map(i => (i / N) | 0);
    quadPath(Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r + 1, Math.max(...ys) + r + 1);
    ctx.fillStyle = 'rgba(255,240,160,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,240,160,.85)'; ctx.lineWidth = 2 / cam.z; ctx.stroke();
  }
  if (pick) {
    const net = VT[pick.type].net, a = 0.5 + 0.5 * Math.sin(performance.now() / 200);
    ctx.lineWidth = 3 / cam.z;
    const skip = pick.a ? pick.a.id : -1, mark = pick.a || pick.depot;
    for (const s of G.stations) if (s.net === net && s.id !== skip && stationFor(s, pick.cargo)) for (const ti of (s.tiles || [idx(s.x, s.y)])) { quadPath(ti % N, (ti / N) | 0, ti % N + 1, ((ti / N) | 0) + 1); ctx.strokeStyle = `rgba(255,220,80,${a})`; ctx.stroke(); }
    if (typeof civicPickDraw === 'function') civicPickDraw(a);
    quadPath(mark.x, mark.y, mark.x + 1, mark.y + 1); ctx.strokeStyle = '#6cf'; ctx.stroke();
  }
  if (moveQueue.length) {
    const a = 0.35 + 0.25 * Math.sin(performance.now() / 220), m = moveQueue[0];
    ctx.fillStyle = `rgba(120,220,255,${a})`;
    for (const i of moveSpots(m)) { quadPath(i % N, (i / N) | 0, i % N + 1, ((i / N) | 0) + 1); ctx.fill(); }
    quadPath(m.from % N, (m.from / N) | 0, m.from % N + 1, ((m.from / N) | 0) + 1); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3 / cam.z; ctx.stroke();
  }
  if (stationDraft) {
    const ok = draftTiles(stationDraft).every(i => draftOkTile(i, stationDraft));
    for (const i of draftTiles(stationDraft)) if (i >= 0) { quadPath(i % N, (i / N) | 0, i % N + 1, ((i / N) | 0) + 1); ctx.fillStyle = ok ? 'rgba(90,255,90,.4)' : 'rgba(255,60,60,.45)'; ctx.fill(); }
  }
  if ((tool === 'rail' || tool === 'rail2') && !pick && !moveQueue.length) drawRailRings();
  if (tool === 'connect') drawConnect();
  if (tool === 'rtunnel' || tool === 'stunnel') drawTunnelDraft();
  if (gesture && gesture.type === 'build' && gesture.tiles) {
    const P2 = gesture.kind === 'rail2' ? doublePreview(gesture.tiles) : null;
    const rp = gesture.kind === 'rail' && pieceMode() ? new Map(piecePlan(gesture.tiles).map(p => [p.i, !p.ok ? -1 : p.cost])) : gesture.kind === 'rail' ? new Map(railPlan(gesture.tiles).map(p => [p.i, !p.ok ? -1 : p.cost])) : P2 ? new Map([...P2.pA, ...P2.pB].map(p => [p.i, !p.ok ? -1 : p.cost])) : gesture.kind === 'rail2' ? new Map() : null;
    for (const i of P2 ? [...gesture.tiles, ...P2.D.B] : gesture.tiles) {
      const k = rp ? (rp.has(i) ? rp.get(i) : 0) : buildCost(gesture.kind, i), x = i % N, y = (i / N) | 0;
      ctx.fillStyle = k < 0 ? 'rgba(255,60,60,.5)' : k === 0 ? 'rgba(255,255,255,.2)' : gesture.kind === 'riv' ? 'rgba(255,150,40,.5)' : 'rgba(90,255,90,.45)';
      quadPath(x, y, x + 1, y + 1); ctx.fill();
    }
  }
  // objects (depth sorted)
  const vx0 = cam.x - TW * 1.5, vx1 = cam.x + vw / cam.z + TW * 1.5, vy0 = cam.y - TH * 2, vy1 = cam.y + vh / cam.z + 170;
  const vis = p => p.x > vx0 && p.x < vx1 && p.y > vy0 && p.y < vy1;
  const D = [], tb = screenTiles(vx0, vy0, vx1, vy1);
  for (let y = tb.y0; y <= tb.y1; y++) for (let x = tb.x0; x <= tb.x1; x++) {
    const p = iso(x + 0.5, y + 0.5); if (!vis(p)) continue;
    const i = idx(x, y), o = occ[i];
    if (G.rail[i] && wireSet().has(i)) D.push({ d: depth(x + 0.5, y + 0.5) + 0.35, fn: () => drawWireTile(x, y) });
    if (G.tram && G.tram.length && tramHas(i)) D.push({ d: depth(x + 0.5, y + 0.5) + 0.36, fn: () => drawTramWire(x, y) });
    if (!o) { if (G.terrain[i] === 2 && !G.road[i] && !G.rail[i]) D.push({ d: depth(x + 0.5, y + 0.5), s: (typeof climTree === 'function' && climTree(x, y)) || forestSprite((hash(x * 3 + 1, y * 7 + 2) * 12) | 0), p, t: 1 }); continue; }
    if (o.k === 'h') D.push({ d: depth(x + 0.5, y + 0.5), s: townSprite(x, y, G.towns[o.t]), p, t: !(seeThrough && civicFreightAt(i)) }); // the market and the store, where trucks deliver, stay visible with 👻
    else if (o.k === 'd') { const dp = depById(o.id), flip = ROT % 2 === 1; D.push({ d: depth(x + 0.5, y + 0.5) + 0.3, s: dp && dp.net === 'tram' ? tramDepotSprite(tramHoriz(x, y) !== flip) : dp && dp.net === 'road' ? (dp.kind === 'truck' ? truckDepotSprite(roadHoriz(x, y) !== flip) : busDepotSprite(roadHoriz(x, y) !== flip)) : depotSprite(railHoriz(x, y) !== flip), p }); }
    else if (o.k === 'c') { const q = o.site, st = Math.min(3, Math.floor((G.day - q.start) / (q.until - q.start) * 4)); D.push({ d: depth(x + 0.5, y + 0.5), s: scaffoldSprite(q.kind, st), p }); }
    else if (o.k === 's') { const st = stById(o.id); if (st) for (const e of stationSprites(st, x, y)) { e.p = p; D.push(e); } }
    else if (o.k === 't') { const tn = tunById(o.id); if (tn) for (const e of portalSprites(tn, x, y)) { e.p = p; D.push(e); } }
  }
  const visInds = [];
  for (const d of G.inds) { const h = indSz(d) / 2, p = iso(d.x + h, d.y + h); if (p.x > vx0 - TW * h && p.x < vx1 + TW * h && p.y > vy0 - 60 && p.y < vy1 + 60 + TH * h) { D.push({ d: depth(d.x + h, d.y + h), s: indSprite(d.type, d), p }); visInds.push(d); } }
  for (const v of G.vehicles) { if (v.state === 'depot') continue; const p = iso(v.px, v.py); if (vis(p)) pushVehicle(v, D); }
  pushCars(D, vis); // town traffic
  if (typeof pushLines === 'function') pushLines(D, vis); // ships and planes at harbours and airports
  pushSignals(D, vis); pushCrossings(D, vis, dtReal);
  D.sort((a, b) => a.d - b.d);
  for (const e of D) { try { if (e.s && e.t && seeThrough) { ctx.globalAlpha = 0.16; drawSprite(e.s, e.p); ctx.globalAlpha = 1; } else if (e.s) drawSprite(e.s, e.p); else e.fn(); } catch (err) { gameError(err, 'drawing'); } }
  sheetFill();
  // smoke
  const now = performance.now() / 1000;
  for (const d of visInds) {
    const sm = SMOKE[d.type]; if (!sm) continue;
    for (const [u, w, zz] of sm) for (let k = 0; k < 5; k++) {
      const ph = (now * 0.35 + k / 5 + hash(d.id, k) * 0.1) % 1, c0 = iso(d.x + 1, d.y + 1);
      const px = c0.x + (u - w) * TW / 2 + ph * 14, py = c0.y + (u + w) * TH / 2 - zz - ph * 34;
      ctx.fillStyle = `rgba(240,240,236,${(1 - ph) * 0.55})`; ctx.beginPath(); ctx.arc(px, py, 3 + ph * 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // station badges
  if (cam.z > 0.55) {
    ctx.font = `bold ${Math.round(10 / Math.min(1, cam.z))}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of G.stations) {
      const B = stBadge(s), n = B ? B.n : 0; // connected stations show one number
      if (!n || (typeof metroUnder === 'function' && metroUnder() && B.metro)) continue; // the underground view shows the number by the metro station
      const t = String(n), p = iso(B.x + 0.5, B.y + 0.5, 30), hgt = 14 / Math.min(1, cam.z); if (!onScreen(p.x - 60, p.y - 90, 120, 180)) continue; const w = textW(t) + 8;
      p.y = overSigns(p.x, p.y, w, hgt); // not behind a name
      ctx.fillStyle = s.own && G.rival ? rivalOf(s).col : 'rgba(20,20,20,.82)'; rrect(p.x - w / 2, p.y - hgt / 2, w, hgt, 4); ctx.fill(); // the rival's stops in its colour
      ctx.fillStyle = s.own ? '#fff' : '#ffe680'; ctx.fillText(t, p.x, p.y + 0.5);
    }
  }
  // town names, a little above each town
  const signs = [];
  ctx.font = `bold ${Math.round(12 / Math.min(1, cam.z))}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of G.towns) {
    const p = iso(t.x + 0.5, t.y + 0.5, 70), w = textW(t.name) + 14, h = 18 / Math.min(1, cam.z);
    t._lb = { x: p.x - w / 2, y: p.y - h / 2, w, h }; signs.push(t._lb); if (!onScreen(t._lb.x - 4, t._lb.y - 4, w + 8, h + 8)) continue;
    ctx.fillStyle = 'rgba(20,24,40,.85)'; rrect(t._lb.x, t._lb.y, w, h, 5); ctx.fill();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.5 / Math.min(1, cam.z); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(t.name, p.x, p.y + 0.5);
  }
  // industry signs, so an industry is easy to find – also in a forest
  if (cam.z > 0.45) {
    ctx.font = `bold ${Math.round(10 / Math.min(1, cam.z))}px system-ui,sans-serif`;
    for (const d of visInds) {
      const h0 = indSz(d) / 2, p = iso(d.x + h0, d.y + h0, 58), txt = IND[d.type].i + ' ' + trLabel(d.name), w = textW(txt) + 12, hh = 16 / Math.min(1, cam.z); signs.push({ x: p.x - w / 2, y: p.y - hh / 2, w, h: hh });
      ctx.fillStyle = 'rgba(40,28,12,.85)'; rrect(p.x - w / 2, p.y - hh / 2, w, hh, 4); ctx.fill();
      ctx.strokeStyle = '#e0a020'; ctx.lineWidth = 1.2 / Math.min(1, cam.z); ctx.stroke();
      ctx.fillStyle = '#ffe6b0'; ctx.fillText(txt, p.x, p.y + 0.5);
    }
  }
  signBoxes = signs;
  if (typeof civicSelDraw === 'function') civicSelDraw();
  // floating texts
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let k = fxs.length - 1; k >= 0; k--) {
    const f = fxs[k]; f.t += dtReal; if (f.t > 2) { fxs.splice(k, 1); continue; }
    const p = iso(f.x, f.y, 26 + f.t * 22);
    ctx.globalAlpha = Math.min(1, 2 - f.t); ctx.font = `bold ${Math.round(14 / cam.z)}px system-ui,sans-serif`; const text = trLabel(f.text);
    ctx.fillStyle = '#000'; ctx.fillText(text, p.x + 1 / cam.z, p.y + 1 / cam.z);
    ctx.fillStyle = f.col; ctx.fillText(text, p.x, p.y);
    ctx.globalAlpha = 1;
  }
}
let topTimer = 0, panelTimer = 0;
// Something went wrong: the game goes on, and the error is shown now and then so it can be reported.
// While the game is being made, every error is also kept in the error log (? → ⚠️ Error log), 30 at most.
const gameErrors = []; let gameErrorShown = 0;
const ERR_KEY = 'ptc_errors';
function errorLog() { try { return JSON.parse(localStorage.getItem(ERR_KEY) || '[]'); } catch (x) { return []; } }
function logError(msg, e) {
  try {
    const L = errorLog(), stack = ((e && e.stack) || '').split('\n').filter(l => /\.js:\d+/.test(l)).slice(0, 4).map(l => l.trim().replace(/https?:\/\/[^/]+\//, '')).join('\n');
    const day = G ? `${Math.floor(G.day % 30) + 1} ${MON[Math.floor(G.day / 30) % 12]} ${baseYear() + Math.floor(G.day / 360)}` : '';
    const same = L.find(r => r.msg === msg && r.v === VERSION);
    if (same) { same.n = (same.n || 1) + 1; same.t = new Date().toISOString(); same.day = day; }
    else L.unshift({ t: new Date().toISOString(), v: VERSION, day, msg, stack, n: 1 });
    L.sort((a, b) => (a.t < b.t ? 1 : -1));
    localStorage.setItem(ERR_KEY, JSON.stringify(L.slice(0, 30)));
  } catch (x) { }
}
window.addEventListener('error', ev => { const m = `${ev.message}${ev.filename ? ' (' + ev.filename.split('/').pop() + ':' + ev.lineno + ')' : ''}`; logError(m, ev.error); });
window.addEventListener('unhandledrejection', ev => logError('Promise: ' + ((ev.reason && ev.reason.message) || ev.reason), ev.reason));
function gameError(e, where) {
  const at = ((e && e.stack) || '').split('\n').find(l => /\.js:\d+/.test(l)) || '';
  const m = at.match(/([\w-]+\.js):(\d+)/), msg = `${(e && e.message) || e}${m ? ' (' + m[1] + ':' + m[2] + ')' : ''}${where ? ' – ' + where : ''}`;
  const nowL = performance.now(); if (!(gameError.seen = gameError.seen || {})[msg] || nowL - gameError.seen[msg] > 10000) { gameError.seen[msg] = nowL; logError(msg, e); try { console.error(msg, e); } catch (x) { } } // an error that comes every frame is written down now and then
  if (!gameErrors.includes(msg)) { gameErrors.push(msg); if (gameErrors.length > 10) gameErrors.shift(); }
  const now = performance.now();
  if (now - gameErrorShown > 20000) { gameErrorShown = now; try { try { if (G && inGame) save(true); } catch (x) { } toast('⚠️ ' + t('Something went wrong – the game goes on and is saved:') + ' <small>' + esc(msg) + '</small><br><button class="chip on" style="pointer-events:auto" onclick="sendFeedback()">📝 ' + t('Send feedback') + '</button>', 9000); } catch (x) { } }
}
function frame(t) {
  requestAnimationFrame(frame); // first, so an error below never stops the game
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
  if (G && speed > 0) { try { let days = dt * SPEEDS[speed] * GAME_PACE; while (days > 0) { const s = Math.min(days, 0.25); tick(s); days -= s; } } catch (e) { gameError(e, 'the day'); } }
  if (G) { try { render(dt); } catch (e) { try { ctx.setTransform(1, 0, 0, 1, 0, 0); } catch (x) { } gameError(e, 'the map'); } }
  topTimer += dt; if (topTimer > 0.25) { topTimer = 0; updateTop(); }
  panelTimer += dt; if (panelTimer > 0.6) { panelTimer = 0; if (panelLive) refreshPanel(); }
}
// where the names of towns and industries were drawn last; a number on the map moves up above them
let signBoxes = [];
function overSigns(x, y, w, h) {
  for (let k = 0; k < 3; k++) { const L = signBoxes.find(q => Math.abs(x - q.x - q.w / 2) < (w + q.w) / 2 && Math.abs(y - q.y - q.h / 2) < (h + q.h) / 2); if (!L) break; y = L.y - h / 2 - 3; }
  return y;
}
function updateTop() {
  if (!G) return;
  const m = $('#money'); m.textContent = '💰 ' + fmtShort(G.money); m.classList.toggle('neg', G.money < 0);
  const d = G.day, y = baseYear() + Math.floor(d / 360), mo = Math.floor(d / 30) % 12, day = Math.floor(d % 30) + 1;
  $('#date').textContent = tDate(day, mo, y);
  const sb = $('#speedBtn'); if (sb) { sb.querySelector('b').textContent = SPEED_ICON[speed]; sb.querySelector('small').textContent = speed ? SPEEDS[speed] + '×' : 'Paused'; sb.classList.toggle('paused', !speed); sb.classList.toggle('on', speed > 0); }
  document.querySelectorAll('#tools button[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
  document.querySelectorAll('#tools button[data-menu]').forEach(b => b.classList.toggle('on', b.dataset.menu === openMenuName || b.dataset.menu === menuOfTool(tool)));
}

// ===================== input =====================
const ptrs = new Map();
function pinchInfo() { const p = [...ptrs.values()]; return { mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, d: Math.max(10, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) }; }
const isBuildTool = () => !pick && !moveQueue.length && (tool === 'road' || tool === 'tram' || tool === 'canal' || tool === 'canal1' || tool === 'fill' || tool === 'rail' || tool === 'rail2' || tool === 'riv' || tool === 'wire' || tool === 'buslane' || tool === 'maglev' || tool === 'rbridge' || tool === 'tbridge');
cv.addEventListener('pointerdown', e => {
  if (e.isPrimary) ptrs.clear(); // the first finger down: forget a finger whose lift was lost (iPhone), or every tap after it is taken for a pinch
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) {
    if (isBuildTool() && e.button !== 1 && e.button !== 2) {
      let a = s2t(e.clientX, e.clientY); if ((tool === 'rail' && !pieceMode()) || tool === 'rail2') a = snapRail(a);
      gesture = { type: 'build', kind: tool, a, b: a, tiles: lineTiles(a, a) };
    } else gesture = { type: 'pending', sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY };
  } else if (ptrs.size === 2) {
    gesture = Object.assign({ type: 'pinch' }, pinchInfo());
  }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesture) return;
  if (gesture.type === 'pinch' && ptrs.size >= 2) {
    const n = pinchInfo(), w = s2w(gesture.mx, gesture.my);
    cam.z = Math.max(0.22, Math.min(3, cam.z * n.d / gesture.d));
    cam.x = w.x - n.mx / cam.z; cam.y = w.y - n.my / cam.z; clampCam();
    Object.assign(gesture, n); follow = null;
  } else if (gesture.type === 'pending') {
    if (Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 9) gesture.type = 'pan';
  }
  if (gesture.type === 'pan') {
    cam.x -= (e.clientX - gesture.lx) / cam.z; cam.y -= (e.clientY - gesture.ly) / cam.z; clampCam(); follow = null;
    gesture.lx = e.clientX; gesture.ly = e.clientY;
  } else if (gesture.type === 'pending') { gesture.lx = e.clientX; gesture.ly = e.clientY; }
  else if (gesture.type === 'build') {
    let b = s2t(e.clientX, e.clientY); if ((gesture.kind === 'rail' && !pieceMode()) || gesture.kind === 'rail2') b = snapRail(b);
    if (b.x !== gesture.b.x || b.y !== gesture.b.y) {
      gesture.b = b; gesture.tiles = gesture.kind === 'rail' && pieceMode() ? pieceLine(gesture.a, b) : gesture.kind === 'rail' || gesture.kind === 'rail2' ? railLine(gesture.a, b) : lineTiles(gesture.a, b);
      const c = previewCost(gesture.kind, gesture.tiles); if (c) toast('Cost: ' + fmt(c), 900);
    }
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch') {
    if (ptrs.size === 1) { const p = [...ptrs.values()][0]; gesture = { type: 'pan', lx: p.x, ly: p.y }; } else gesture = null;
    return;
  }
  if (ptrs.size === 0) {
    if (gesture.type === 'pending' && e.type === 'pointerup') { if (!doubleTap(e.clientX, e.clientY)) onTap(e.clientX, e.clientY); }
    else if (gesture.type === 'build' && e.type === 'pointerup') commitBuild(gesture.kind, gesture.tiles);
    gesture = null;
  }
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('lostpointercapture', endPtr);
const ptrReset = () => { ptrs.clear(); gesture = null; };
window.addEventListener('blur', ptrReset);
document.addEventListener('visibilitychange', ptrReset);
// iPhone Safari zooms the whole page on a pinch over the buttons (it does not heed user-scalable=no): stop that
for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  e.preventDefault(); const w = s2w(e.clientX, e.clientY);
  cam.z = Math.max(0.22, Math.min(3, cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
  cam.x = w.x - e.clientX / cam.z; cam.y = w.y - e.clientY / cam.z; clampCam();
}, { passive: false });

// Two quick taps on the same spot zoom in one step there (at the closest zoom they go back to normal).
let lastTap = null;
function doubleTap(x, y) {
  const now = performance.now(), hit = lastTap && now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 30;
  lastTap = hit ? null : { t: now, x, y };
  if (!hit) return false;
  const w = s2w(x, y), z0 = cam.z, z1 = z0 >= 2.95 ? 1 : Math.min(3, z0 * 1.5), t0 = now;
  const step = () => {
    const f = Math.min(1, (performance.now() - t0) / 180), z = z0 + (z1 - z0) * (1 - (1 - f) * (1 - f));
    cam.z = z; cam.x = w.x - x / z; cam.y = w.y - y / z; clampCam(); follow = null;
    if (f < 1) requestAnimationFrame(step);
  };
  step(); return true;
}
function onTap(sxp, syp) {
  const t = s2t(sxp, syp); if (!inb(t.x, t.y)) return;
  if (moveQueue.length) {
    const i = idx(t.x, t.y);
    if (canPlaceHouse(i, moveQueue[0].from)) placeMovedHouse(i); else toast('Tap a highlighted spot near where the house stood');
    return;
  }
  if (pick) {
    const cs = !stationAt(t.x, t.y) && typeof civicPickStop === 'function' ? civicPickStop(t.x, t.y) : null; if (cs && cs.bad) return; // 🛍️ a market square or department store: its own loading bay
    const st = stationAt(t.x, t.y) || cs, net = pick.depot.net, what = net === 'rail' ? 'train station 🚉' : net === 'tram' ? 'tram stop 🚊' : pick.cargo === 'pass' ? 'bus stop 🚏' : 'goods yard 📦';
    if (!st || st.net !== net || (pick.a && st.id === pick.a.id) || !stationFor(st, pick.cargo)) { toast('Tap a ' + (net === 'rail' ? (pick.cargo === 'pass' ? 'passenger station 🚉' : 'freight station 🏗️') : what) + ' (flashing)'); return; }
    pick.stops = pick.stops || []; pick.stops.push(st); pick.a = st;
    const word = net === 'rail' ? 'station' : 'stop';
    if (pick.stops.length === 1) { $('#banner span').innerHTML = `${VT[pick.type].i} First stop: <b>${esc(st.name)}</b>. Now tap the next ${word}`; return; }
    if (pick.stops.length >= MAX_STOPS) return finishPick();
    $('#banner span').innerHTML = `${VT[pick.type].i} ${pick.stops.map(s => '<b>' + esc(s.name) + '</b>').join(' → ')}. Tap another ${word}, or ✓ Done`;
    $('#bannerOk').style.display = ''; return;
  }
  if (tool === 'depot' || tool === 'rdepot') { buildDepot(t.x, t.y, tool === 'depot' ? 'rail' : 'road'); return; }
  if (tool === 'signal') { signalTap(t.x, t.y); return; }
  if (tool === 'tdepot') { buildDepot(t.x, t.y, 'road', 'truck'); return; }
  if (tool === 'gyard') { buildStation(t.x, t.y, 'road', 'goods'); return; }
  if (tool === 'connect') { connectTap(t.x, t.y); return; }
  if (tool === 'switch') { railSwitchTap(t.x, t.y); return; }
  if (tool === 'xover') { railXoverTap(t.x, t.y); return; }
  if (tool === 'tstation' || tool === 'fstation') { stationDraftTap(t.x, t.y, tool === 'tstation' ? 'pass' : 'freight'); return; }
  if (tool === 'rstation') { buildStation(t.x, t.y, 'road'); return; }
  if (tool === 'bcentral') { buildBusCentral(t.x, t.y); return; }
  if (tool === 'rtunnel' || tool === 'stunnel') { tunnelTap(t.x, t.y, tool === 'rtunnel' ? 'rail' : 'road'); return; }
  // info
  const w = s2w(sxp, syp); let best = null, bd = 20 / Math.min(1, cam.z);
  for (const tn of G.towns) { const b = tn._lb; if (b && w.x >= b.x - 4 && w.x <= b.x + b.w + 4 && w.y >= b.y - 4 && w.y <= b.y + b.h + 4) { openTown(tn); return; } }
  for (const v of G.vehicles) {
    const spots = [[v.px, v.py]]; // the engine, and for a train every wagon too
    if (v.type === 'tag' && v.state !== 'depot') for (let k = 1; k <= v.wagons + 1; k++) { const p = trailPoint(v, k * WAGON_GAP); spots.push([p.x / TS, p.y / TS]); }
    for (const [x, y] of spots) { const q = iso(x, y, 6), d = Math.hypot(q.x - w.x, q.y - w.y); if (d < bd) { bd = d; best = v; } }
  }
  if (best) return openVehicle(best);
  const o = occ[idx(t.x, t.y)], cv = civicTapped(t, w); if (cv) return openCivic(cv);
  if (!o) { closePanel(); return; }
  if (o.k === 's') openStation(stById(o.id));
  else if (o.k === 'h') openTown(G.towns[o.t]);
  else if (o.k === 'i') openInd(G.inds[o.id]);
  else if (o.k === 'c') openSite(o.site);
  else if (o.k === 'd') openDepot(depById(o.id));
  else if (o.k === 't') { const tn = tunById(o.id); if (tn) toast('⛰️ ' + (tn.net === 'rail' ? 'Rail' : 'Road') + ' tunnel, ' + tunInner(tn).length + ' tiles under the ground'); }
}
// A route has 2 to MAX_STOPS stops; the vehicle drives them in order and then starts again from the first.
const MAX_STOPS = 8;
const routeText = (stops, nm = s => s ? s.name : '(demolished)') => stops.length === 2 ? nm(stops[0]) + ' ⇄ ' + nm(stops[1]) : stops.map(nm).join(' → ') + ' ↩';
function finishPick() {
  const p = pick, stops = p.stops.slice();
  if (stops.length > 2 && stops[stops.length - 1].id === stops[0].id) stops.pop(); // ending where it started: it goes round anyway
  endPick(); if (p.reroute) setRoute(p.reroute, stops); else buyTrainAt(p, stops);
}
// Give a vehicle new stops: it finishes what it is doing and then drives the new route.
function setRoute(v, stops) {
  if (!vById(v.id)) return;
  v.orders = stops.map(s => s.id); v.ord = 0; v.path = null; v.pts = null; v.resSec = null; v.wait = 0; v.status = '';
  if (v.load > 0 && !v.orders.includes(v.loadFrom) && !stops.some(s => accepts(s, v.cargo))) v.load = 0; // cargo nobody on the new route wants is dropped
  if (v.mix && v.mload) { for (const c of Object.keys(v.mload)) if (!stops.some(s => accepts(s, c))) delete v.mload[c]; v.load = Object.values(v.mload).reduce((x, y) => x + y, 0); }
  recalcWants(); toast(v.name + ' now runs ' + routeText(stops)); openVehicle(v);
}
function startReroute(v) {
  closePanel(); const net = VT[v.type].net;
  pick = { reroute: v, depot: { x: Math.floor(v.px), y: Math.floor(v.py), net }, type: v.type, cargo: v.cargo, wagons: v.wagons, a: null };
  $('#banner span').innerHTML = `${VT[v.type].i} New route for <b>${v.name}</b>: tap the first ${net === 'rail' ? 'station' : 'stop'}`; $('#banner').style.display = 'flex';
}
function endPick() { pick = null; $('#banner').style.display = 'none'; $('#bannerOk').style.display = 'none'; }
$('#bannerOk').onclick = () => { if (pick && pick.stops && pick.stops.length >= 2) finishPick(); };
$('#bannerX').onclick = () => { if (moveQueue.length) autoPlaceMove(); else endPick(); };

// ===================== confirm box =====================
let confirmOk = null;
function askConfirm({ title, lines, note, cost, ok, onOk }) {
  $('#cfTitle').textContent = title;
  $('#cfList').innerHTML = lines.map(l => `<div class="wrow"><b class="neg">−</b><span>${l}</span></div>`).join('');
  $('#cfNote').textContent = note || ''; $('#cfNote').style.display = note ? 'block' : 'none';
  $('#cfCost').innerHTML = cost ? `Cost: <b class="acc">${fmt(cost)}</b>` : '';
  $('#cfOk').textContent = ok || 'OK';
  confirmOk = onOk; $('#confirm').classList.remove('hide');
}
$('#cfOk').onclick = () => { $('#confirm').classList.add('hide'); const f = confirmOk; confirmOk = null; if (f) f(); };
$('#cfCancel').onclick = () => { $('#confirm').classList.add('hide'); confirmOk = null; };

// ===================== panels =====================
const panelEl = $('#panel'); let panelRender = null, panelLive = false, panelHtml = '';
function openPanel(fn, live = false) { panelRender = fn; panelLive = live; panelHtml = ''; refreshPanel(); panelEl.classList.add('open'); }
function refreshPanel() {
  if (!panelRender) return;
  const r = panelRender(); if (!r) { closePanel(); return; }
  panelEl._h = r.h || {};
  const html = '<button class="x" data-a="close">✕</button>' + r.html;
  if (html !== panelHtml) { panelHtml = html; panelEl.innerHTML = html; }
}
function closePanel() { panelRender = null; panelLive = false; panelEl.classList.remove('open'); selSt = null; selVeh = null; }
panelEl.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a; if (a === 'close') return closePanel();
  const f = panelEl._h[a]; if (f) { f(b.dataset.v); if (panelRender) { panelHtml = ''; refreshPanel(); } }
});
const cargoList = (obj, filter) => Object.keys(CARGO).filter(filter).map(c => `${CARGO[c].i} ${CARGO[c].n}`).join(', ') || '–';

function depotHint(s) {
  const rail = s.net === 'rail', has = G.depots.some(d => d.net === s.net);
  const what = rail ? 'Trains are bought at a train depot 🔧' : 'Buses are bought at a bus depot 🏢 and trucks at a truck depot 🚚';
  const how = rail ? 'Trains → 🔧 Depots → Depot' : 'Road → 🏢 Depots';
  return `<div class="row muted">${what}.</div>` + (has ? `<button class="big" data-a="dep">${rail ? '🔧 Go to train depot' : '🏢 Go to bus depot'}</button>` : `<div class="row muted">You have no depot yet – choose ${how} in the toolbar.</div>`);
}
function openStation(st) {
  selSt = st.id; selVeh = null;
  openPanel(() => {
    const s = stById(st.id); if (!s) return null;
    const wait = Object.keys(s.cargo).map(c => [c, stWaiting(s, c)]).filter(([, n]) => n >= 1).map(([c, n]) => `${CARGO[c].i} ${Math.floor(n)} ${CARGO[c].n.toLowerCase()}`).join(', ') || 'Nothing';
    const inds = s.inds.map(id => G.inds[id].name).join(', ');
    return {
      html: `<h3>${s.kind === 'central' ? '🚌' : s.kind === 'goods' ? '📦' : s.net === 'tram' ? '🚊' : s.net === 'road' ? '🚏' : s.kind === 'freight' ? '🏗️' : '🚉'} ${s.name}</h3>
      ${s.net === 'rail' && s.kind ? `<div class="row muted">${s.kind === 'freight' ? 'Freight station (no passengers)' : 'Passenger station (no freight)'} · ${s.len} tiles long · ${s.w} track${s.w > 1 ? 's' : ''}</div>` : ''}
      <div class="row"><b>Waiting:</b> ${wait}</div>
      ${stLinesRow(s)}
      ${stHubRow(s)}
      ${typeof stStarsRow === 'function' ? stStarsRow(s) : ''}
      <div class="row"><b>Supplies:</b> ${cargoList(s, c => supplies(s, c))}</div>
      <div class="row"><b>Accepts:</b> ${cargoList(s, c => accepts(s, c))}</div>
      <div class="row muted">Catchment: ${(s.pop || 0).toLocaleString('en-US')} people in ${s.houses} house tiles${inds ? ' · ' + inds : ''}. Cargo and passengers only gather once a vehicle serves the station.</div>
      <button class="chip" data-a="ren">✏️ Rename</button>
      ${depotHint(s)}`,
      h: { ren: () => askStationName(s), line: k => openStLine(k, s), v: id => openVehicle(vById(+id)), dep: () => { const d = G.depots.filter(q => q.net === s.net).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0]; centerOn(d.x, d.y); openDepot(d); } },
    };
  }, true);
}
function openVehicle(v) {
  selVeh = v.id; selSt = null;
  openPanel(() => {
    const w = vById(v.id); if (!w) return null;
    const T = VT[w.type], a = stById(w.orders[0]);
    const nm = s => s ? s.name : '(demolished)';
    const status = w.status || (w.goDepot ? '🔧 Going to ' + ((depById(w.goDepot) || {}).name || 'the depot') + (w.holdDepot ? ' for wagon changes' : ' for a repair') : w.state === 'loading' ? 'Loading at ' + nm(stById(w.at)) : 'Heading to ' + nm(stById(w.orders[w.ord])));
    return {
      html: `<h3>${T.i} ${w.name}${w.type === 'tag' ? ` <span class="muted">(${w.wagons} wagons)</span>` : ''}</h3>
      ${w.type === 'tag' ? trainPic(modelOf(w), locoOf(w).set && !locoOf(w).flex ? 0 : w.wagons, w.mix || w.cargo) : w.type === 'buss' ? busPic(busOf(w), w.own && G.rival ? rivalOf(w).col : null) + `<div class="row muted">🚌 ${BUS_MODELS[busOf(w)].n} · ${BUS_MODELS[busOf(w)].seats} seats · ${BUS_MODELS[busOf(w)].kmh} km/h</div>` : w.type === 'sparv' ? tramPic(tramOf(w)) + `<div class="row muted">🚋 ${TRAM_MODELS[tramOf(w)].n} · ${tramCap(w)} seats · ${TRAM_MODELS[tramOf(w)].kmh} km/h</div>` : isTruck(w) ? truckPic(w.type, w.cargo, w.own && G.rival ? G.rival.col : null, cabOf(w)) + `<div class="row muted">🚚 ${TRUCK_CABS[cabOf(w)].n} cab · ${truckKmh(w.type, cabOf(w))} km/h</div>` : ''}
      <div class="row"><b>Load:</b> ${CARGO[w.cargo].i} ${w.load} / ${capOf(w)} ${CARGO[w.cargo].n.toLowerCase()}${w.load ? ` <span class="muted">· ${Math.round((1 - loadSpeed(w)) * 100)}% slower when loaded</span>` : ' <span class="muted">· empty</span>'}</div>
      <div class="row"><b>Route:</b> ${esc(routeText(w.orders.map(stById), nm))}</div>
      <div class="row"><b>Status:</b> ${status}</div>
      <div class="row">Profit this year: <b class="${w.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(w.profitThis)}</b> · last year: <b class="${w.profitLast >= 0 ? 'pos' : 'neg'}">${fmt(w.profitLast)}</b>${typeof profitTotal === 'function' ? ` · in total: <b class="${profitTotal(w) >= 0 ? 'pos' : 'neg'}">${fmt(profitTotal(w))}</b>` : ''}</div>
      <div class="row muted">Running cost ${fmt(runOf(w) * (typeof ageRunF === 'function' ? ageRunF(w) : 1))}/yr${typeof ageRunF === 'function' && ageRunF(w) > 1.01 ? ` <span style="color:#ffd84a">(+${Math.round((ageRunF(w) - 1) * 100)}% – it is ${Math.floor(vAge(w))} years old)</span>` : ''}</div>
      ${ageRow(w)}
      ${typeof oldNote === 'function' && !w.own ? oldNote(modelEnd(w), w) : ''}
      <div class="row grid">
        <button class="chip" data-a="route">🔀 Change route</button>
        <button class="chip ${follow === w.id ? 'on' : ''}" data-a="f">🎥 Follow</button>
        <button class="chip ${w.full ? 'on' : ''}" data-a="full">⏳ Wait for full load at ${nm(a)}</button>
        ${typeof wagonsOk === 'function' && wagonsOk(w) ? '<button class="chip" data-a="wag">🚃 Wagons</button> ' : typeof openBody === 'function' && isTruck(w) && !w.own ? '<button class="chip" data-a="wag">🔁 Body</button> ' : ''}<button class="chip ${w.goDepot || w.fixUntil ? 'on' : ''}" data-a="fix">🔧 ${w.fixUntil ? 'In the workshop' : w.goDepot ? 'Going for repair – tap to cancel' : 'Repair (' + fmt(repairCost(w)) + ')'}</button>
        <button class="chip" data-a="clone">➕ Buy another</button>
        ${typeof canReplace === 'function' && canReplace(w) ? '<button class="chip on" data-a="repl">🔄 Replace</button>' : ''}
        <button class="chip ${w._sure ? 'on' : ''}" data-a="sell">${w._sure ? '⚠️ Sure? Tap to sell' : '💲 Sell (' + fmt(sellValue(w)) + ')'}</button>
      </div>`,
      h: {
        route: () => startReroute(w),
        f: () => { follow = follow === w.id ? null : w.id; },
        full: () => { w.full = !w.full; },
        fix: () => askRepair(w), wag: () => w.type === 'tag' ? openWagons(w) : openBody(w),
        repl: () => openReplace(w),
        clone: () => buyAnother(w),
        sell: () => { if (!w._sure) { w._sure = true; setTimeout(() => { w._sure = false; }, 4000); return; } sellVehicle(w); closePanel(); },
      },
    };
  }, true);
}
function openDepot(dep) {
  if (!dep) return;
  const rail = dep.net === 'rail', truck = dep.kind === 'truck', now = locosNow(), b = { type: rail ? 'tag' : truck ? 'lastbil' : 'buss', cargo: truck ? 'kol' : 'pass', wagons: 3, cab: newestCab(curYear()), bus: newestBus(curYear()), model: now.includes('ranger') ? 'ranger' : now.includes('arrow') ? 'arrow' : now[now.length - 1] };
  openPanel(() => {
    if (!depById(dep.id)) return null;
    const T = VT[b.type], train = b.type === 'tag', L = train ? LOCOS[b.model] : null;
    if (L) { if (L.set) b.cargo = 'pass'; if (L.flex) b.wagons = Math.max(2, Math.min(b.wagons, maxWagonsOf(b.model))); else if (!L.set) b.wagons = Math.min(b.wagons, maxWagonsOf(b.model)); }
    const fake = { type: b.type, model: b.model, wagons: L && L.set && !L.flex ? L.set : b.wagons };
    if (truck && !cabOk(b.cab, curYear(), b.type)) b.cab = newestCab(curYear());
    const bus = b.type === 'buss'; if (bus && !busOk(b.bus)) b.bus = newestBus(curYear());
    const price = train ? trainPrice(b.model, b.wagons) : truck ? truckPrice(b.type, b.cab) : bus ? busPrice(b.bus) : T.price, run = train ? trainRun(fake) : truck ? truckRun(b.type, b.cab) : bus ? busRun(b.bus) : T.run, cap = train ? trainCap(fake) : bus ? BUS_MODELS[b.bus].seats : T.cap, kmh = train ? L.kmh : truck ? truckKmh(b.type, b.cab) : bus ? BUS_MODELS[b.bus].kmh : Math.round(T.speed * 40);
    const cargos = L && L.set ? ['pass'] : wcReps(T.cargos), stops = G.stations.filter(s => s.net === dep.net && stationFor(s, b.cargo)).length;
    const types = rail ? ['tag'] : truck ? ['lastbil', 'langtradare'] : ['buss'], word = rail ? 'stations' : truck ? 'goods yards' : 'stops';
    return {
      html: `<h3>${rail ? '🔧' : truck ? '🚚' : '🏢'} ${esc(dep.name)}</h3>
      <div class="row muted">Buy ${rail ? 'a train' : truck ? 'a truck' : 'a bus'} here. It leaves the depot and runs between two ${word}. ${repairNote(dep)}</div>
      ${types.length > 1 ? `<div class="row grid">${types.map(k => `<button class="chip ${k === b.type ? 'on' : ''}" data-a="t" data-v="${k}">${VT[k].i} ${VT[k].n}</button>`).join('')}</div>` : ''}
      ${train ? `<div class="row"><b>Engine</b> <span class="muted">(${curYear()})</span>:</div>${pickArrows('m', locosNow(), b.model, m => KIND_ICON[LOCOS[m].kind] + ' ' + LOCOS[m].n)}
      <div class="row muted">${L.kind === 'electric' ? '⚡ Electric: only runs on track with overhead wires (Trains → 🔧 Depots → ⚡ Wires). ' : L.kind === 'hydrogen' ? '💧 Hydrogen fuel cells: electric power made on board – no overhead wires needed. ' : ''}${L.flex ? 'A train set with a power car at each end and ' + (b.wagons - 1) + ' car' + (b.wagons === 2 ? '' : 's') + ' between: ' + trainCap(fake) + ' seats – for passengers only. ' : L.set ? 'A train set with ' + L.seats + ' seats built in – for passengers only. ' : 'Up to ' + maxWagonsOf(b.model) + ' wagons. '}${L.hp.toLocaleString('en')} hp${L.to < 9999 ? ' · built until ' + L.to : ''}</div>` : ''}
      ${train ? trainPic(b.model, L.set && !L.flex ? 0 : b.wagons, typeof pickedWagons === 'function' && !(L && L.set) ? pickedWagons(b) : b.cargo) + (typeof locoFacts === 'function' ? locoFacts(b.model) : '') + vehInfo('loco', b.model) : ''}
      ${train && (!L.set || L.flex) ? `<div class="row"><b>${L.flex ? 'Cars' : 'Wagons'}:</b> <button class="chip" data-a="wm">−</button> ${L.flex ? b.wagons + 1 : b.wagons} <button class="chip" data-a="wp">+</button></div>` : ''}
      ${cargos.length > 1 ? `<div class="row"><b>Cargo:</b> ${pickSelect('c', train && !(L && L.set) && typeof mixEditor === 'function' ? cargos.concat('mix') : cargos, b.mixOn && train ? 'mix' : wcRep(b.cargo), c => c === 'mix' ? '🔀 Mixed wagons' : wcLabel(c, !train))}</div>${train && b.mixOn && !(L && L.set) ? mixEditor(b) : ''}` : ''}
      ${bus ? `<div class="row"><b>Bus</b> <span class="muted">(${curYear()})</span>:</div>${pickArrows('bm', busesNow(), b.bus, m => (BUS_MODELS[m].electric ? '⚡' : BUS_MODELS[m].h2 ? '💧' : '🚌') + ' ' + BUS_MODELS[m].n)}
      <div class="row muted">${BUS_MODELS[b.bus].note[0].toUpperCase() + BUS_MODELS[b.bus].note.slice(1)}. ${BUS_MODELS[b.bus].seats} seats. Built ${BUS_MODELS[b.bus].from}${BUS_MODELS[b.bus].to < 9999 ? '–' + BUS_MODELS[b.bus].to : ' and on'}</div>` + busPic(b.bus) + vehInfo('bus', b.bus) : ''}
      ${truck ? `<div class="row"><b>Cab</b> <span class="muted">(${curYear()})</span>:</div>${pickArrows('k', cabsNow(b.type), b.cab, c => (TRUCK_CABS[c].electric ? '⚡' : TRUCK_CABS[c].hydrogen ? '💧' : '🚚') + ' ' + TRUCK_CABS[c].n)}
      <div class="row muted">${TRUCK_CABS[b.cab].electric ? '⚡ Electric: very cheap to run. ' : TRUCK_CABS[b.cab].hydrogen ? '💧 Hydrogen: the fastest road train, cheap to run. ' : ''}${b.type === 'lastbil' && curYear() >= TRUCK_CABS.hydro.from ? '💧 Hydro cabs are for road trains. ' : ''}Built ${TRUCK_CABS[b.cab].from}${TRUCK_CABS[b.cab].to < 9999 ? '–' + TRUCK_CABS[b.cab].to : ' and on'}</div>` + truckPic(b.type, b.cargo, null, b.cab) + vehInfo(b.type === 'langtradare' ? 'roadtrain' : 'truck', b.cab) : ''}
      <div class="row">Capacity: <b>${cap}</b> · Speed: <b>${kmh} km/h</b></div>
      <div class="row">Price: <b>${fmt(price)}</b> · Running cost: ${fmt(run)}/yr</div>
      ${stops < 2 ? `<div class="row neg">You need at least two ${rail ? (b.cargo === 'pass' ? 'passenger stations 🚉' : 'freight stations 🏗️') : truck ? 'goods yards 📦' : 'bus stops 🚏'} first.</div>` : ''}
      <button class="big" data-a="ok" ${G.money < price || stops < 2 ? 'disabled style="opacity:.5"' : ''}>Choose the two ${word} →</button>`,
      h: {
        t: v => { b.type = v; if (!VT[v].cargos.includes(b.cargo)) b.cargo = VT[v].cargos[0]; }, c: v => { if (v === 'mix') b.mixOn = true; else { b.mixOn = false; b.cargo = v; } }, mw: val => { const [k, c] = val.split('|'); if (b.mix) b.mix[+k] = c; }, m: v => { b.model = v; }, k: v => { b.cab = v; }, bm: v => { b.bus = v; },
        wm: () => { b.wagons = Math.max(isFlex(b.model) ? 2 : 1, b.wagons - 1); }, wp: () => { const mx = maxWagonsOf(b.model); b.wagons = Math.min(mx, b.wagons + 1); if (b.wagons === mx) toast(wagonLimitMsg(b.model)); },
        ok: () => {
          if (G.money < price) return toast('Not enough money!');
          closePanel(); pick = { depot: dep, type: b.type, cargo: b.mixOn && b.type === 'tag' && b.mix ? b.mix[0] : b.cargo, wagons: b.wagons, model: b.model, cab: b.cab, bus: b.bus, a: null, mixOn: b.mixOn && b.type === 'tag' && !LOCOS[b.model].set, mix: b.mix && b.mix.slice() };
          $('#banner span').innerHTML = `${VT[b.type].i} Tap the first ${rail ? 'station' : 'stop'} for the new ${VT[b.type].n.toLowerCase()}`; $('#banner').style.display = 'flex';
        },
      },
    };
  }, true);
}
function openSite(site) {
  openPanel(() => {
    const t = G.towns[site.t], left = Math.max(0, Math.ceil(site.until - G.day));
    if (!G.sites.includes(site)) return null;
    const name = site.kind === 'house' ? 'House' : site.kind === 'flat' ? 'Block of flats' : 'Tower';
    return { html: `<h3>🏗️ ${name} being rebuilt</h3>
      <div class="row">${esc(t.name)} · ready in <b class="acc">${left} day${left === 1 ? '' : 's'}</b></div>
      <div class="row muted">This building was moved here. The people move back in when the scaffolding comes down.</div>` };
  }, true);
}
function openTown(t) {
  selSt = null;
  openPanel(() => {
    const sts = G.stations.filter(s => s.towns.includes(t.id));
    return {
      html: `<h3>🏘️ ${esc(t.name)}</h3>
      <div class="row"><button class="chip" data-a="ren">✏️ Rename</button></div>
      <div class="row">Population: <b>${townPop(t).toLocaleString('en-US')}</b> <span class="muted">of at most ${t.cap.toLocaleString('en-US')}</span></div>
      <div class="row">${[1, 2, 3, 4, 5].map(l => { const n = t.houses.filter(i => !civicAt(t, i) && levelOf(t, i) === l).length; return n ? `${LV_NAME[l]}: <b>${n}</b>` : ''; }).filter(Boolean).join(' · ')}</div>
      ${Object.values(t.civic).some(c => !CIVIC_TAKES[c]) ? `<div class="row">${Object.values(t.civic).filter(c => !CIVIC_TAKES[c]).map(c => CIVIC[c].i + ' ' + CIVIC[c].n).join(' · ')}</div>` : ''}
      ${typeof civicFreightHtml === 'function' ? civicFreightHtml(t) : ''}
      <div class="row">Stations: ${sts.map(s => s.name).join(', ') || 'None yet'}</div>
      <div class="row muted">Towns that are served regularly grow faster. Houses grow bigger the closer they are to a passenger station: towers next to it, cottages at the edge. Towns with many houses accept goods.</div>`,
      h: { ren: () => askTownName(t) },
    };
  }, true);
}
function openInd(d) {
  selSt = null;
  openPanel(() => {
    const D = IND[d.type];
    const pct = d.lProd > 0 ? Math.round(d.lTrans / d.lProd * 100) : 0;
    return {
      html: `<h3>${D.i} ${d.name}</h3>
      ${D.prod ? `<div class="row">Produces: ${prodsOf(D).map(c => CARGO[c].i + ' ' + CARGO[c].n).join(' and ')}${!D.acc.length ? ` (~${d.rate} tons/month)` : ''}</div>
      <div class="row">Last month: ${Math.round(d.lProd)} produced, <b>${pct}% transported</b></div>${typeof unusedNote === 'function' ? unusedNote(d) : ''}` : ''}
      ${d.type === 'skog' ? `<div class="row ${d.treeF < 0.5 ? 'neg' : ''}">🌳 Trees nearby: <b>${orElse(d.trees, '?')}</b> – timber comes from the trees around the forest${d.treeF < 1 ? `, so it only gives <b>${Math.round(orElse(d.treeF, 1) * 100)}%</b> now. Leave room and the trees grow back` : ''}</div>` : ''}
      ${D.acc.length ? `<div class="row">Accepts: ${D.acc.map(c => CARGO[c].i + ' ' + CARGO[c].n).join(', ')} · delivered last month: ${Math.round(d.lDel)}</div>` : ''}
      ${D.acc.length && D.prod ? `<div class="row muted">Turns incoming ${D.acc.map(c => CARGO[c].n.toLowerCase()).join(', ')} into ${prodsOf(D).map(c => CARGO[c].n.toLowerCase()).join(' and ')}.</div>` : ''}
      ${D.prod && TOWN_TAKES[D.prod] ? `<div class="row muted">${CARGO[D.prod].i} ${CARGO[D.prod].n} go to towns – a station that reaches ${TOWN_TAKES[D.prod]}+ houses.</div>` : ''}
      ${typeof quayNote === 'function' ? quayNote(d) : ''}<div class="row muted">Build a stop or station next to it to pick up or deliver cargo.</div>`,
    };
  }, true);
}
function openVehicleList() {
  openPanel(() => {
    const list = G.vehicles.filter(v => !v.own).sort((a, b) => b.profitThis - a.profitThis);
    return {
      html: `<h3>🚌 Your vehicles (${list.length})</h3>
      <div class="list">${list.map(v => `<button data-a="v" data-v="${v.id}"><span>${VT[v.type].i} ${v.name} ${CARGO[v.cargo].i}</span><span class="${v.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(v.profitThis)}</span></button>`).join('') || '<div class="muted">No vehicles yet. Build two stations, tap one and choose “Buy vehicle”.</div>'}</div>`,
      h: { v: id => { const v = vById(+id); if (v) { centerOn(Math.floor(v.px), Math.floor(v.py)); openVehicle(v); } } },
    };
  }, true);
}
function openFinance() {
  openPanel(() => ({
    html: `<h3>💰 Finances</h3>
    <div class="row">Cash: <b class="${G.money >= 0 ? 'pos' : 'neg'}">${fmt(G.money)}</b></div>
    <div class="row">Loan: <b>${fmt(G.loan)}</b> <span class="muted">(max €300,000, 6% interest)</span></div>
    <div class="row grid"><button class="chip" data-a="borrow">Borrow €25,000</button><button class="chip" data-a="repay">Repay €25,000</button></div>
    <div class="row">This year: income <b class="pos">${fmt(G.incomeYear)}</b>, costs <b class="neg">${fmt(G.costYear)}</b></div>
    <div class="row">Last year: income ${fmt(G.lastIncome)}, costs ${fmt(G.lastCost)}</div>
    <div class="row">Vehicles: ${G.vehicles.filter(v => !v.own).length} · Stations: ${G.stations.filter(s => !s.own).length}</div>`,
    h: {
      borrow: () => { if (G.loan >= 300000) return toast('The bank will not lend you more'); G.loan += 25000; G.money += 25000; },
      repay: () => { if (G.loan < 25000) return toast('No loan to repay'); if (G.money < 25000) return toast('Not enough money'); G.loan -= 25000; G.money -= 25000; },
    },
  }), true);
}
// ===================== wire UI =====================
document.querySelectorAll('#tools button[data-tool]').forEach(b => b.onclick = () => { showSubmenu(null); selectTool(b.dataset.tool); });
$('#vehBtn').onclick = () => { endPick(); openVehicleList(); };
// Main buttons Trains / Buses open a row of build buttons above the toolbar.
const SUBMENUS = {
  rail: [['rail', '🛤️', 'Rail'], ['rail2', '2️⃣', 'Double'], ['connect', '🧭', 'Connect'], ['switch', '🔀', 'Switch'], ['xover', '❌', 'X-over'], ['tstation', '🚉', 'Station'], ['fstation', '🏗️', 'Freight'], ['rtunnel', '⛰️', 'Tunnel'], ['wire', '⚡', 'Wires'], ['signal', '🚦', 'Signal'], ['depot', '🔧', 'Depot']],
  road: [['road', '🛣️', 'Road'], ['rstation', '🚏', 'Bus stop'], ['bcentral', '🚌', 'Bus central'], ['gyard', '📦', 'Goods yard'], ['buslane', '🟥', 'Bus lane'], ['stunnel', '⛰️', 'Tunnel'], ['rdepot', '🏢', 'Bus depot'], ['tdepot', '🚚', 'Truck depot']],
};
let openMenuName = null;
const menuOfTool = t => Object.keys(SUBMENUS).find(m => SUBMENUS[m].some(e => e[0] === t));
function layoutBars() {
  const sb = $('#subtools'), th = $('#tools').offsetHeight;
  document.documentElement.style.setProperty('--tools-h', th + 'px');
  document.documentElement.style.setProperty('--ui-h', th + (sb.classList.contains('hide') ? 0 : sb.offsetHeight) + 'px');
}
function showSubmenu(name) {
  const sb = $('#subtools'); openMenuName = name;
  if (!name) { sb.classList.add('hide'); layoutBars(); updateTop(); return; }
  sb.classList.toggle('many', SUBMENUS[name].length > 8); // long menus go on two rows on a phone
  sb.innerHTML = SUBMENUS[name].map(([t, i, n]) => `<button data-sub="${t}" class="${tool === t ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
  sb.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => selectTool(b.dataset.sub));
  sb.classList.remove('hide'); layoutBars(); updateTop();
}
function selectTool(t) {
  if (t === tool && t !== 'info') t = 'info'; // tapping the active button turns it off again
  tool = t; endPick(); connectA = null; routeDraft = null; tunnelA = null; if (stationDraft) { stationDraft = null; closePanel(); }
  const tips = { info: 'Tap things for info. Drag to move the map.', road: `Drag to build road (${fmt(COST.road)}/tile). Use two fingers to move the map.`, rail: `Drag to build track (${fmt(COST.rail)}/tile). Start at a green ring to go on from a track end; drag off the side of a track for a switch. Two fingers move the map.`, rail2: `Drag to lay double track – two tracks side by side, joined by X-overs near both ends (${fmt(COST.rail)}/tile per track)`, connect: 'Tap two stations – the game finds a way for new track between them', rstation: `Tap a road to build a bus stop (${fmt(COST.rstation)})`, hamn: `Tap 2 x 2 free tiles by the sea or a big lake to build a harbour (${fmt(COST.hamn)}) – ships carry freight to harbours on other maps`, flyg: `Tap 3 x 3 free tiles to build a small airport (${fmt(COST.flyg)}) – planes fly passengers and light freight to other maps`, flygbig: `Tap 4 x 4 free tiles to build a big airport (${fmt(COST.flygbig)}) – draws more travellers, and jets with 120 seats fly between big airports`, signal: `Tap a straight track to put up a signal (${fmt(COST.signal)}) – a train waits at red until the track behind it is free. Tap a signal to take it down`, buslane: `Drag along a town street to paint a bus lane (${fmt(COST.buslane)}/tile) – in busy towns cars slow buses down, but not in a bus lane`, gyard: `Tap a road near an industry or in a town to build a goods yard (${fmt(COST.gyard)}) – trucks load and unload freight there`, tdepot: `Tap next to a road to build a truck depot (${fmt(COST.tdepot)}) – trucks are bought and repaired there`, wire: `Drag along track to put up ⚡ overhead wires (${fmt(COST.wire)}/tile) – electric trains only run under wires`, rtunnel: `Tap where the track should go down, then where it comes up again in a straight line – it runs under houses, trees, water, roads and track, but not under industries (${fmt(TUN_COST.rail)}/tile)`, stunnel: `Tap where the road should go down, then where it comes up again in a straight line – it runs under houses, trees, water, roads and track, but not under industries (${fmt(TUN_COST.road)}/tile)`, bcentral: `Tap beside a road to build a bus central on 2 tiles (${fmt(COST.bcentral)}) – 3 buses load there at the same time`, tstation: `Tap where the passenger station should go, then set its width (${fmt(COST.tstation)} per track)`, fstation: `Tap where the freight station should go, then set its width (${fmt(COST.fstation)} per track)`, switch: `Tap a straight track to split it into two tracks (${fmt(RAIL_COST.switch)}) – tap again to turn the switch`, xover: `Tap one of two parallel straight tracks to join them with an X-over (${fmt(RAIL_COST.xover)}) – tap again to move it`, depot: `Tap at your track to build a train depot (${fmt(COST.depot)}) – trains are bought there`, rdepot: `Tap next to a road to build a bus depot (${fmt(COST.rdepot)}) – buses are bought and repaired there`, riv: 'Tap or drag to demolish' };
  toast(tips[t]);
  if (openMenuName) showSubmenu(openMenuName); else updateTop();
}
document.querySelectorAll('#tools button[data-menu]').forEach(b => b.onclick = () => showSubmenu(openMenuName === b.dataset.menu ? null : b.dataset.menu));

$('#seeBtn').onclick = () => { seeThrough = !seeThrough; $('#seeBtn').classList.toggle('on', seeThrough); toast(seeThrough ? '👻 Houses and trees are see-through – tap again to show them' : '👻 Houses and trees are back'); };
$('#rotR').onclick = () => rotateView(1);
$('#compass').onclick = () => { if (ROT) rotateView(4 - ROT); else toast('North is up'); };
$('#money').onclick = openFinance;
$('#menuBtn').onclick = () => openMenu();
// One button for the game speed: tap for the next speed (▶ → ⏩ → ⏭ → ⏸ → ▶), hold it to pause at once.
(() => {
  const b = $('#speedBtn'); let hold = null, held = false;
  b.addEventListener('pointerdown', () => { held = false; hold = setTimeout(() => { held = true; speed = 0; updateTop(); toast('⏸ Paused – tap ▶ to go on'); }, 500); });
  const stop = () => { clearTimeout(hold); hold = null; };
  b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
  b.onclick = () => { if (held) { held = false; return; } speed = (speed + 1) % 4; updateTop(); };
})();
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

// startup lives in menu.js
