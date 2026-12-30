'use strict';
// ===================== Towns: houses grow in 5 steps =====================
// Every house tile has a level:
//   1 cottages (4 on a tile)  2 family houses (4)  3 town houses (4)  4 apartments (2)  5 a tower (whole tile)
// A house only grows one step at a time, and only as far as its place allows: big next to a passenger
// station, small at the edge of town. Every house stands next to a road; the town builds its own roads.
// Towns also get a church, a post office, a market square, a school, a library, a park, a police station, a bank, a town hall,
// a sports ground, a statue garden, a department store, a hotel, a fire station and a hospital as they grow,
// and every town has a top size.
const POP = [0, 8, 24, 48, 80, 150];
const LV_NAME = ['', 'Cottages', 'Family houses', 'Town houses', 'Apartments', 'Tower'];
const CIVIC = {
  church: { n: 'Church', i: '⛪', pop: 300 }, shops: { n: 'Market square', i: '🛍️', pop: 600 }, school: { n: 'School', i: '🏫', pop: 800 },
  park: { n: 'Park', i: '🌳', pop: 1100 }, hall: { n: 'Town hall', i: '🏛️', pop: 1500 }, store: { n: 'Department store', i: '🏬', pop: 2000 }, fire: { n: 'Fire station', i: '🚒', pop: 2500 }, hospital: { n: 'Hospital', i: '🏥', pop: 4000 },
  post: { n: 'Post office', i: '📮', pop: 400 }, library: { n: 'Library', i: '📚', pop: 1000 }, police: { n: 'Police station', i: '🚓', pop: 1200 },
  bank: { n: 'Bank', i: '🏦', pop: 1300 }, sport: { n: 'Sports ground', i: '⚽', pop: 1600 }, hotel: { n: 'Hotel', i: '🏨', pop: 2200 }, statue: { n: 'Statue garden', i: '🏇', pop: 1800 },
};
const CIVIC_ORDER = ['church', 'post', 'shops', 'school', 'library', 'park', 'police', 'bank', 'hall', 'sport', 'statue', 'store', 'hotel', 'fire', 'hospital'];

// Old saves had house / flat / tower worked out from the size of the town: turn that into levels once.
function oldHouseKind(x, y, t) {
  const ov = t.kinds && t.kinds[idx(x, y)]; if (ov) return ov;
  const h = hash(x * 3 + 5, y * 11 + 1), n = t.houses.length, dc = Math.max(Math.abs(x - t.x), Math.abs(y - t.y));
  if (n > 30 && dc <= 1 && h > 0.25) return 'tower';
  if (n > 16 && dc <= 2 && h > 0.3) return 'flat';
  if (n > 40 && dc <= 3 && h > 0.6) return 'flat';
  return 'house';
}
function townData(t) {
  if (!t.lv) { t.lv = {}; for (const i of t.houses) { const k = oldHouseKind(i % N, (i / N) | 0, t); t.lv[i] = k === 'tower' ? 5 : k === 'flat' ? 4 : 2; } delete t.kinds; }
  t.civic = t.civic || {};
  if (!t.cap) t.cap = 2500 + Math.floor(hash(t.id * 7 + 1, 3) * 4500); // the most people this town will ever have
  return t;
}
const civicAt = (t, i) => (t.civic && t.civic[i]) || null;
const levelOf = (t, i) => (t.lv && t.lv[i]) || 1;
const tilePop = (t, i) => civicAt(t, i) ? 0 : POP[levelOf(t, i)];
function townPop(t) { let p = 0; for (const i of t.houses) p += tilePop(t, i); return p; }
function houseKind(x, y, t) { const i = idx(x, y); if (civicAt(t, i)) return 'flat'; const l = levelOf(t, i); return l >= 5 ? 'tower' : l >= 4 ? 'flat' : 'house'; }
// How big a house may grow on this tile: the nearer a passenger station, the bigger.
function maxLevelAt(t, i) {
  const x = i % N, y = (i / N) | 0; let d = 99;
  for (const s of G.stations) {
    if (s.net === 'rail' && s.kind === 'freight') continue;
    for (const ti of (s.tiles || [idx(s.x, s.y)])) d = Math.min(d, Math.max(Math.abs(ti % N - x), Math.abs(((ti / N) | 0) - y)));
  }
  const bySt = d <= 1 ? 5 : d <= 3 ? 4 : d <= 5 ? 3 : d <= 7 ? 2 : 1;
  const dc = Math.max(Math.abs(x - t.x), Math.abs(y - t.y)), byCentre = dc <= 1 ? 4 : dc <= 3 ? 3 : dc <= 5 ? 2 : 1;
  return Math.max(bySt, byCentre);
}
const nextToRoad = (x, y) => DIRS.some(([a, b]) => inb(x + a, y + b) && G.road[idx(x + a, y + b)]);
function townRadius(t) { return Math.min(12, 3 + Math.floor(Math.sqrt(t.houses.length) * 1.2)); }
// A town grows outwards from where it stands: new houses and roads come within 3 tiles of its houses and passenger
// stations, never by a lonely road at a farm further off. A part that is cut off (by water, say) counts from 15 houses.
const TOWN_GAP = 3, TOWN_PART = 15;
function townTiles(t) {
  const left = new Set(t.houses), out = new Set();
  for (const s of G.stations) if (s.kind !== 'goods' && s.kind !== 'freight' && Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y)) <= 16) for (const i of s.tiles || [idx(s.x, s.y)]) left.add(i);
  const part = from => {
    const q = [from]; left.delete(from);
    for (let k = 0; k < q.length; k++) { const x = q[k] % N, y = (q[k] / N) | 0; for (let b = -TOWN_GAP; b <= TOWN_GAP; b++) for (let a = -TOWN_GAP; a <= TOWN_GAP; a++) { if (!inb(x + a, y + b)) continue; const j = idx(x + a, y + b); if (left.delete(j)) q.push(j); } }
    return q;
  };
  for (const i of part(idx(t.x, t.y))) out.add(i);
  const homes = new Set(t.houses);
  while (left.size) { const q = part(left.values().next().value); if (q.filter(i => homes.has(i)).length >= TOWN_PART) for (const i of q) out.add(i); }
  return out;
}
function byTown(T, x, y) { for (let b = -TOWN_GAP; b <= TOWN_GAP; b++) for (let a = -TOWN_GAP; a <= TOWN_GAP; a++) if (inb(x + a, y + b) && T.has(idx(x + a, y + b))) return true; return false; }
function freeHouseSpots(t, rad) {
  const out = [], T = townTiles(t);
  for (let y = t.y - rad; y <= t.y + rad; y++) for (let x = t.x - rad; x <= t.x + rad; x++) if (inb(x, y) && canHouse(idx(x, y)) && nextToRoad(x, y) && byTown(T, x, y)) out.push(idx(x, y));
  return out;
}
function placeCivic(t, c) {
  const spots = freeHouseSpots(t, townRadius(t));
  if (!spots.length) return false;
  spots.sort((a, b) => Math.hypot(a % N - t.x, ((a / N) | 0) - t.y) - Math.hypot(b % N - t.x, ((b / N) | 0) - t.y));
  const i = spots[Math.min(spots.length - 1, RI(0, 2))];
  addHouse(t, i); t.civic[i] = c; redrawAround(i % N, (i / N) | 0);
  fx(i % N, (i / N) | 0, `${CIVIC[c].i} New ${CIVIC[c].n.toLowerCase()}!`, '#ffe680');
  return true;
}
// Old towns may have a small house standing right in front of a road end. Now and then the town moves it
// away and the road goes on there.
function openRoadEnd(t, rad) {
  for (const i of t.houses) {
    if (civicAt(t, i) || levelOf(t, i) > 2 || !inFrontOfRoadEnd(i)) continue;
    const x = i % N, y = (i / N) | 0;
    if (Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) > rad) continue;
    t.houses = t.houses.filter(h => h !== i); delete t.lv[i]; occ[i] = null;
    G.road[i] = 1; redrawAround(x, y); return true;
  }
  return false;
}
// One step of growth: a new town building, a bigger house, a new cottage or a longer road.
function growTown(t) {
  townData(t);
  const pop = townPop(t), full = pop >= t.cap, have = new Set(Object.values(t.civic));
  const want = CIVIC_ORDER.find(c => pop >= CIVIC[c].pop && !have.has(c));
  if (want && placeCivic(t, want)) return true;
  if (full) return false;
  const upgrade = () => { // houses with the most room to grow (near a station) go first
    const can = [];
    for (const i of t.houses) { if (civicAt(t, i)) continue; const room = maxLevelAt(t, i) - levelOf(t, i); if (room > 0) can.push([i, room + Math.random() * 1.5]); }
    if (!can.length) return false;
    can.sort((a, b) => b[1] - a[1]);
    const i = can[RI(0, Math.min(3, can.length - 1))][0];
    t.lv[i] = levelOf(t, i) + 1; redrawAround(i % N, (i / N) | 0); return true;
  };
  const newHouse = () => {
    const spots = freeHouseSpots(t, townRadius(t)); if (!spots.length) return false;
    const i = spots[RI(0, spots.length - 1)]; addHouse(t, i); t.lv[i] = 1; redrawAround(i % N, (i / N) | 0); return true;
  };
  if (Math.random() < 0.55 ? upgrade() || newHouse() : newHouse() || upgrade()) return true;
  // extend a road so there is room for more houses
  const rad = townRadius(t);
  if (Math.random() < 0.4 && openRoadEnd(t, rad)) return true;
  const T = townTiles(t);
  for (let k = 0; k < 30; k++) {
    const x = t.x + RI(-rad, rad), y = t.y + RI(-rad, rad); if (!inb(x, y) || !G.road[idx(x, y)]) continue;
    { const o0 = occ[idx(x, y)]; if (o0 && o0.k === 's' && (stById(o0.id) || {}).kind === 'central') continue; } // no road out of the back of a bus central
    const [a, b] = DIRS[RI(0, 3)], nx = x + a, ny = y + b; if (!inb(nx, ny)) continue;
    const ni = idx(nx, ny);
    if (G.terrain[ni] === 1 || occ[ni] || G.road[ni] || G.rail[ni]) continue;
    if (Math.max(Math.abs(nx - t.x), Math.abs(ny - t.y)) > rad + 1 || !byTown(T, nx, ny)) continue;
    G.road[ni] = 1; if (G.terrain[ni] === 2) G.terrain[ni] = 0; redrawAround(nx, ny); return true;
  }
  return false;
}
// A passenger station out in the country starts a small village around it.
function maybeVillage(st) {
  if (G.towns.some(t => Math.hypot(t.x - st.x, t.y - st.y) < 11)) return;
  const ts = st.tiles || [idx(st.x, st.y)], set = new Set(ts);
  // the village centre: a free tile next to the station
  let cx = -1, cy = -1;
  for (const ti of ts) for (const [a, b] of DIRS) { const x = ti % N + a * 2, y = ((ti / N) | 0) + b * 2; if (cx < 0 && inb(x, y) && !set.has(idx(x, y)) && G.terrain[idx(x, y)] !== 1 && !occ[idx(x, y)] && !G.rail[idx(x, y)]) { cx = x; cy = y; } }
  if (cx < 0) return;
  const used = new Set(G.towns.map(t => t.name));
  const t = townData({ id: G.towns.length, name: townName(used), x: cx, y: cy, houses: [], lv: {}, civic: {} });
  G.towns.push(t);
  const road = (x, y) => { if (!inb(x, y)) return; const i = idx(x, y); if (G.terrain[i] === 1 || occ[i] || G.rail[i]) return; G.road[i] = 1; if (G.terrain[i] === 2) G.terrain[i] = 0; redrawAround(x, y); };
  for (let d = -2; d <= 2; d++) road(cx + d, cy);
  for (let k = 0; k < 5; k++) { const s = freeHouseSpots(t, 3); if (!s.length) break; const i = s[RI(0, s.length - 1)]; addHouse(t, i); t.lv[i] = 1; redrawAround(i % N, (i / N) | 0); }
  recalcCatchments();
  toast(`🏘️ A village, ${t.name}, starts to grow around ${st.name}`, 4000);
}

// ===================== drawing: houses on a quarter of a tile, apartments, towers, town buildings =====================
function tCottage(g, u, v, s) {
  const r = k => hash(s * 13 + k, k * 7 + 3), w = 0.1, d = 0.085, hh = 6, wall = WALLS[(r(1) * WALLS.length) | 0], rc = ROOFC[(r(2) * ROOFC.length) | 0];
  block(g, u - w, v - d, u + w, v + d, 0, hh, wall);
  winY(g, u - w, u + w, v + d, 1, hh - 1, 1, 1, () => '#5a7090');
  roof(g, u - w - 0.02, v - d - 0.02, u + w + 0.02, v + d + 0.02, hh, 5, rc, wall, r(3) > 0.5);
}
function tFamily(g, u, v, s) {
  const r = k => hash(s * 13 + k, k * 7 + 3), w = 0.15, d = 0.12, hh = 9, wall = WALLS[(r(4) * WALLS.length) | 0], rc = ROOFC[(r(5) * ROOFC.length) | 0];
  block(g, u - w, v - d, u + w, v + d, 0, hh, wall);
  winY(g, u - w, u + w, v + d, 1, hh - 1, 2, 1, () => '#5a7090'); winX(g, v - d, v + d, u + w, 1, hh - 1, 2, 1, () => '#3c4c64');
  poly(g, [P(u - 0.02, v + d, 0), P(u + 0.03, v + d, 0), P(u + 0.03, v + d, 5), P(u - 0.02, v + d, 5)], '#6a4a2a');
  roof(g, u - w - 0.02, v - d - 0.02, u + w + 0.02, v + d + 0.02, hh, 7, rc, wall, true);
  block(g, u + w * 0.4, v - d * 0.4, u + w * 0.4 + 0.04, v - d * 0.4 + 0.04, hh + 3, 6, '#7a4a3a');
}
function tTownhouse(g, u, v, s) {
  const r = k => hash(s * 13 + k, k * 7 + 3), w = 0.2, d = 0.14, hh = 18, wall = ['#c8a070', '#b07a5a', '#d8c098', '#a86a50'][(r(6) * 4) | 0];
  block(g, u - w, v - d, u + w, v + d, 0, hh, wall);
  winY(g, u - w, u + w, v + d, 2, hh - 1, 3, 2, litWin(s)); winX(g, v - d, v + d, u + w, 2, hh - 1, 2, 2, litWin(s + 5));
  poly(g, [P(u - 0.03, v + d, 0), P(u + 0.03, v + d, 0), P(u + 0.03, v + d, 6), P(u - 0.03, v + d, 6)], '#4a3a2a');
  roof(g, u - w - 0.02, v - d - 0.02, u + w + 0.02, v + d + 0.02, hh, 6, '#5e6470', wall, true);
}
function tApartments(g, u, v, s) {
  const r = k => hash(s * 13 + k, k * 7 + 3), w = 0.4, d = 0.17, hh = 34, wall = ['#b8a890', '#a89c8c', '#c8b8a0', '#b07a5a'][(r(7) * 4) | 0];
  block(g, u - w, v - d, u + w, v + d, 0, hh, wall, '#8a8a86');
  winY(g, u - w, u + w, v + d, 2, hh - 1, 6, 5, litWin(s)); winX(g, v - d, v + d, u + w, 2, hh - 1, 2, 5, litWin(s + 50));
  poly(g, [P(u - 0.05, v + d, 0), P(u + 0.05, v + d, 0), P(u + 0.05, v + d, 6), P(u - 0.05, v + d, 6)], '#4a3a2a');
  block(g, u - 0.08, v - 0.06, u + 0.05, v + 0.05, hh, 4, '#777');
}
function tTower(g, s) {
  const r = k => hash(s * 13 + k, k * 7 + 3), w = 0.38, hh = 70 + Math.floor(r(9) * 30), wall = ['#8fa0b0', '#a0a8b0', '#7e8c9a', '#b0b0a8'][(r(8) * 4) | 0];
  shadow(g, -w, -w, w, w, 0.55);
  block(g, -w, -w, w, w, 0, 6, '#6a6e72');
  block(g, -w + 0.04, -w + 0.04, w - 0.04, w - 0.04, 6, hh - 6, wall, '#6a6e72');
  const rows = Math.floor(hh / 6);
  winY(g, -w + 0.04, w - 0.04, w - 0.04, 8, hh - 1, 5, rows, litWin(s + 9)); winX(g, -w + 0.04, w - 0.04, w - 0.04, 8, hh - 1, 5, rows, litWin(s + 99));
  block(g, -0.15, -0.15, 0.1, 0.1, hh, 7, '#8a8e92'); if (r(10) > 0.4) block(g, -0.01, -0.01, 0.01, 0.01, hh + 7, 16, '#ccc');
}
const QUARTERS = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
// a sloping awning on the front (y) face or the right (x) face, and a shop window with a sign above it
function civAwning(g, x0, x1, y, z, c, stripes) { const n = stripes ? 4 : 1; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n; poly(g, [P(a, y, z), P(b, y, z), P(b, y + 0.08, z - 3), P(a, y + 0.08, z - 3)], stripes && k % 2 ? '#f4f0e6' : c); } }
function civAwningX(g, y0, y1, x, z, c, stripes) { const n = stripes ? 4 : 1; for (let k = 0; k < n; k++) { const a = y0 + (y1 - y0) * k / n, b = y0 + (y1 - y0) * (k + 1) / n; poly(g, [P(x, a, z), P(x, b, z), P(x + 0.08, b, z - 3), P(x + 0.08, a, z - 3)], stripes && k % 2 ? '#f4f0e6' : c); } }
function civShopFront(g, x0, x1, y, col) { poly(g, [P(x0 + 0.02, y, 2), P(x1 - 0.02, y, 2), P(x1 - 0.02, y, 10), P(x0 + 0.02, y, 10)], '#9cc2de'); poly(g, [P(x0 + 0.04, y, 11.5), P(x1 - 0.04, y, 11.5), P(x1 - 0.04, y, 14), P(x0 + 0.04, y, 14)], col); }
// the statue garden: a rider on a horse on a tall stone pedestal
function civRider(g, sx, sy, col, hi, s = 1) {
  g.save(); g.translate(sx, sy); g.scale(s, s);
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  r(-5.5, -5.5, 1.8, 5.5, col); r(-2.8, -5.5, 1.8, 5.5, col); r(2, -5.5, 1.8, 5.5, col); r(4.6, -5.5, 1.8, 5.5, col); // legs
  g.fillStyle = col; g.beginPath(); g.ellipse(0.5, -8.5, 7, 3.4, 0, 0, 7); g.fill(); r(-4, -11.5, 9, 1.1, hi); // body
  g.beginPath(); g.moveTo(-6.5, -8); g.lineTo(-9.5, -16); g.lineTo(-6, -17.5); g.lineTo(-2.5, -10); g.closePath(); g.fill(); // neck
  g.beginPath(); g.moveTo(-9.5, -17.5); g.lineTo(-6, -17.5); g.lineTo(-11, -12.5); g.lineTo(-13, -13.5); g.closePath(); g.fill(); // head, nose down
  r(-8.5, -19.5, 1.4, 2.4, col); r(-6.8, -17, 1.2, 6, hi); // ear and mane
  g.beginPath(); g.moveTo(7, -10); g.lineTo(9.5, -8); g.lineTo(8.5, -3); g.lineTo(7, -7); g.closePath(); g.fill(); // tail
  r(-0.5, -17.5, 3.6, 7, col); r(-0.5, -17.5, 1.1, 7, hi); r(0, -11.5, 2, 4.5, col); // the rider and a leg down the side
  g.beginPath(); g.arc(1.3, -19.6, 2, 0, 7); g.fill(); // head
  r(-1.2, -22.4, 5, 1.2, col); r(0, -23.6, 2.6, 1.4, col); // hat
  g.strokeStyle = col; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -16.5); g.lineTo(-4.5, -22.5); g.stroke(); // raised arm
  g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(-4.5, -22.5); g.lineTo(-6.5, -28.5); g.stroke(); // sword
  g.restore();
}
function civStatue(g, x, y, h, col, hi, s) {
  block(g, x - 0.1, y - 0.1, x + 0.1, y + 0.1, 0, 2, '#b8b0a0', '#9a9284');
  block(g, x - 0.07, y - 0.07, x + 0.07, y + 0.07, 2, h, '#d8d0c0', '#aaa294');
  block(g, x - 0.085, y - 0.085, x + 0.085, y + 0.085, h + 2, 1.5, '#c8c0b0');
  const [sx, sy] = P(x, y, h + 3.5); civRider(g, sx, sy, col, hi, s);
}
const civLamp = (g, x, y) => { block(g, x, y, x + 0.015, y + 0.015, 0, 13, '#3a3a3a'); const [lx, ly] = P(x, y, 14); g.fillStyle = '#ffe680'; g.fillRect(lx - 1.5, ly - 2, 3, 3); };
const civBed = (g, x, y, c) => { block(g, x, y, x + 0.14, y + 0.14, 0, 1.5, '#4a7a30', '#3a6a28'); for (let k = 0; k < 6; k++) { const [fx, fy] = P(x + 0.02 + (k % 3) * 0.05, y + 0.03 + ((k / 3) | 0) * 0.07, 2); g.fillStyle = c; g.fillRect(fx - 0.8, fy - 0.8, 1.6, 1.6); } };
function civicDraw(g, c) {
  if (c === 'church') {
    const wall = '#e8e2d2';
    block(g, -0.32, -0.14, 0.2, 0.14, 0, 16, wall); winY(g, -0.3, 0.18, 0.14, 4, 13, 4, 1, () => '#6a5a8a');
    roof(g, -0.34, -0.16, 0.22, 0.16, 16, 14, '#6a4a3a', wall, true);
    block(g, 0.2, -0.1, 0.38, 0.1, 0, 40, wall); winY(g, 0.2, 0.38, 0.1, 26, 36, 1, 1, () => '#3a3a4a');
    const [tx, ty] = P(0.29, 0, 40); g.fillStyle = '#4a5e6e'; g.beginPath(); g.moveTo(tx - 9, ty); g.lineTo(tx, ty - 34); g.lineTo(tx + 9, ty); g.lineTo(tx, ty + 5); g.closePath(); g.fill();
    g.fillStyle = '#34444e'; g.beginPath(); g.moveTo(tx, ty - 34); g.lineTo(tx + 9, ty); g.lineTo(tx, ty + 5); g.closePath(); g.fill();
    g.fillStyle = '#f2c14e'; g.fillRect(tx - 0.7, ty - 42, 1.4, 8); g.fillRect(tx - 3, ty - 39, 6, 1.4);
  } else if (c === 'hall') {
    const wall = '#d8c8a8';
    block(g, -0.38, -0.3, 0.38, 0.3, 0, 22, wall, '#8a8a86');
    winY(g, -0.36, 0.36, 0.3, 3, 20, 7, 2, () => '#56708e'); winX(g, -0.28, 0.28, 0.38, 3, 20, 5, 2, () => '#3c4c64');
    for (let k = -2; k <= 2; k++) block(g, k * 0.1 - 0.015, 0.3, k * 0.1 + 0.015, 0.34, 0, 18, '#f2ecdc');
    block(g, -0.12, -0.12, 0.12, 0.12, 22, 12, '#c8b898'); block(g, -0.02, -0.02, 0.02, 0.02, 34, 10, '#ddd');
    const [fx_, fy] = P(0, 0, 44); g.fillStyle = '#c03030'; g.fillRect(fx_, fy, 7, 4);
  } else if (c === 'school') {
    const wall = '#c87850';
    poly(g, [P(-0.38, -0.42), P(0.38, -0.42), P(0.38, -0.12), P(-0.38, -0.12)], '#a89a7a');
    block(g, 0.2, -0.36, 0.22, -0.34, 0, 9, '#ddd'); block(g, 0.16, -0.37, 0.26, -0.33, 9, 1.5, '#ddd');
    block(g, -0.38, -0.1, 0.38, 0.16, 0, 18, wall); winY(g, -0.36, 0.36, 0.16, 3, 16, 6, 2, () => '#9cc2de');
    roof(g, -0.4, -0.12, 0.4, 0.18, 18, 7, '#5e6470', wall, true);
  } else if (c === 'shops') { // the market square: stalls with striped roofs, a kiosk and a shop behind
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    block(g, -0.42, -0.42, 0.42, -0.12, 0, 22, '#e6d29a', '#7a7470'); civShopFront(g, -0.4, 0.4, -0.12, '#7a1f2a'); winY(g, -0.4, 0.4, -0.12, 15, 21, 4, 1, lit); civAwning(g, -0.38, 0.38, -0.12, 10.5, '#7a1f2a', true);
    const stall = (x, y, col) => { block(g, x, y, x + 0.16, y + 0.12, 0, 5, '#8a6a4a'); for (const [a, b] of [[x, y], [x + 0.15, y], [x, y + 0.11], [x + 0.15, y + 0.11]]) block(g, a, b, a + 0.01, b + 0.01, 5, 7, '#5a4a3a');
      for (let k = 0; k < 4; k++) block(g, x - 0.01 + k * 0.045, y - 0.01, x + 0.035 + k * 0.045, y + 0.13, 12, 1.5, k % 2 ? '#f4f0e6' : col, k % 2 ? '#f4f0e6' : col); };
    stall(-0.38, 0.0, '#c8402a'); stall(-0.12, 0.0, '#2a6a9a'); stall(-0.38, 0.22, '#3a8a5a'); stall(-0.12, 0.22, '#e0a020');
    block(g, 0.18, 0.06, 0.34, 0.22, 0, 10, '#2f7a4a'); poly(g, [P(0.34, 0.08, 3), P(0.34, 0.2, 3), P(0.34, 0.2, 8), P(0.34, 0.08, 8)], '#9cc2de');
    const [kx, ky] = P(0.26, 0.14, 10); g.fillStyle = '#c8402a'; g.beginPath(); g.moveTo(kx - 12, ky); g.lineTo(kx, ky - 10); g.lineTo(kx + 12, ky); g.lineTo(kx, ky + 6); g.closePath(); g.fill();
  } else if (c === 'store') { // the department store: three floors, big windows, a striped awning and a sign on the roof
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    shadow(g, -0.4, -0.32, 0.4, 0.32, 0.3);
    block(g, -0.4, -0.32, 0.4, 0.32, 0, 38, '#e8dcc0', '#9a948a'); block(g, -0.42, -0.34, 0.42, 0.34, 38, 3, '#c8b898');
    poly(g, [P(-0.36, 0.32, 2), P(0.36, 0.32, 2), P(0.36, 0.32, 12), P(-0.36, 0.32, 12)], '#9cc2de'); poly(g, [P(0.4, -0.28, 2), P(0.4, 0.28, 2), P(0.4, 0.28, 12), P(0.4, -0.28, 12)], '#7aa8c8');
    civAwning(g, -0.38, 0.38, 0.32, 13.5, '#c8402a', true); civAwningX(g, -0.3, 0.3, 0.4, 13.5, '#c8402a', true);
    winY(g, -0.38, 0.38, 0.32, 16, 37, 6, 2, lit); winX(g, -0.3, 0.3, 0.4, 16, 37, 5, 2, lit);
    block(g, -0.18, 0, 0.18, 0.02, 41, 9, '#c8402a', '#a8301e');
    for (const x of [-0.3, 0.3]) block(g, x, 0.2, x + 0.015, 0.215, 41, 14, '#5a5a5a');
  } else if (c === 'fire') {
    block(g, -0.36, -0.26, 0.36, 0.26, 0, 16, '#b03028', '#7a2a24');
    for (let k = 0; k < 3; k++) poly(g, [P(-0.32 + k * 0.23, 0.26, 0), P(-0.14 + k * 0.23, 0.26, 0), P(-0.14 + k * 0.23, 0.26, 11), P(-0.32 + k * 0.23, 0.26, 11)], '#e8e2d2');
    block(g, 0.22, -0.22, 0.34, -0.1, 16, 14, '#8a2a24');
  } else if (c === 'hospital') {
    block(g, -0.38, -0.3, 0.38, 0.3, 0, 26, '#eef0f0', '#9aa0a4');
    winY(g, -0.36, 0.36, 0.3, 3, 24, 7, 3, () => '#9cc2de'); winX(g, -0.28, 0.28, 0.38, 3, 24, 5, 3, () => '#7a9ab8');
    const [cx, cy] = P(0, 0, 26); g.fillStyle = '#d03030'; g.fillRect(cx - 7, cy - 2.2, 14, 4.4); g.fillRect(cx - 2.2, cy - 7, 4.4, 14);
  } else if (c === 'post') { // the post office: a yellow house, a blue sign and a red letter box
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    shadow(g, -0.36, -0.26, 0.36, 0.26); block(g, -0.36, -0.26, 0.36, 0.26, 0, 18, '#e0b84a', '#7a7470');
    winY(g, -0.34, 0.34, 0.26, 3, 16, 4, 2, lit); winX(g, -0.24, 0.24, 0.36, 3, 16, 3, 2, lit);
    poly(g, [P(-0.2, 0.26, 13), P(0.2, 0.26, 13), P(0.2, 0.26, 16), P(-0.2, 0.26, 16)], '#2a5a9a');
    roof(g, -0.38, -0.28, 0.38, 0.28, 18, 9, '#8a3a2a', '#e0b84a', true); block(g, 0.3, 0.32, 0.34, 0.36, 0, 6, '#c8402a', '#e05a40');
  } else if (c === 'library') { // the library: brick, tall lit windows, white columns and a slate roof
    shadow(g, -0.38, -0.28, 0.38, 0.28); block(g, -0.38, -0.28, 0.38, 0.28, 0, 20, '#a8784a', '#6a5040');
    winY(g, -0.36, 0.36, 0.28, 3, 18, 6, 1, () => '#f4e49a'); winX(g, -0.26, 0.26, 0.38, 3, 18, 4, 1, () => '#e0cc7a');
    for (let k = -2; k <= 2; k++) block(g, k * 0.12 - 0.015, 0.28, k * 0.12 + 0.015, 0.32, 0, 18, '#f2ecdc');
    block(g, -0.4, -0.3, 0.4, 0.32, 20, 3, '#e8dcc0'); roof(g, -0.4, -0.3, 0.4, 0.32, 23, 8, '#5e6470', '#e8dcc0', true);
  } else if (c === 'police') { // the police station: grey, a blue light on the roof and two police cars
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    shadow(g, -0.38, -0.3, 0.38, 0.3); block(g, -0.38, -0.3, 0.38, 0.3, 0, 22, '#c8ccd2', '#7a7e84');
    winY(g, -0.36, 0.36, 0.3, 3, 20, 5, 2, lit); winX(g, -0.28, 0.28, 0.38, 3, 20, 4, 2, lit);
    poly(g, [P(-0.22, 0.3, 17), P(0.22, 0.3, 17), P(0.22, 0.3, 20), P(-0.22, 0.3, 20)], '#2a4a8a');
    block(g, -0.04, -0.04, 0.04, 0.04, 22, 6, '#2a4a8a'); const [lx, ly] = P(0, 0, 28); g.fillStyle = '#4ad0ff'; g.fillRect(lx - 2, ly - 3, 4, 3);
    for (const x of [0.12, 0.24]) block(g, x, 0.34, x + 0.08, 0.42, 0, 3, '#e8e8e0', '#2a4a8a');
  } else if (c === 'bank') { // the bank: white stone, columns, a gable and a gold sign
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    shadow(g, -0.36, -0.3, 0.36, 0.3); block(g, -0.36, -0.3, 0.36, 0.3, 0, 26, '#e8e4d8', '#a8a498');
    for (let k = -2; k <= 2; k++) block(g, k * 0.13 - 0.02, 0.3, k * 0.13 + 0.02, 0.34, 2, 20, '#f6f4ec');
    block(g, -0.36, 0.28, 0.36, 0.36, 0, 2, '#c8c4b8'); poly(g, [P(-0.34, 0.34, 22), P(0.34, 0.34, 22), P(0, 0.34, 30)], '#d8d4c8');
    winX(g, -0.26, 0.26, 0.36, 4, 22, 4, 2, lit); const [cx, cy] = P(0, 0.34, 25); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(cx, cy, 2.5, 0, 7); g.fill();
  } else if (c === 'sport') { // the sports ground: a pitch, a running track, two goals and a stand
    poly(g, [P(-0.44, -0.44), P(0.44, -0.44), P(0.44, 0.44), P(-0.44, 0.44)], '#b85a3a');
    poly(g, [P(-0.34, -0.3), P(0.34, -0.3), P(0.34, 0.3), P(-0.34, 0.3)], '#4a9a3a');
    poly(g, [P(-0.005, -0.3), P(0.005, -0.3), P(0.005, 0.3), P(-0.005, 0.3)], '#f4f0e6'); const [cx, cy] = P(0, 0); g.strokeStyle = '#f4f0e6'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, 6, 3, 0, 0, 7); g.stroke();
    for (const x of [-0.34, 0.3]) block(g, x, -0.06, x + 0.04, 0.06, 0, 5, '#ffffff', '#ffffff');
    block(g, -0.44, -0.44, 0.44, -0.36, 0, 8, '#8a8e94', '#c8402a');
  } else if (c === 'hotel') { // the hotel: ten floors, an awning over the door and a sign on the roof
    const lit = (r, k) => (r * 3 + k) % 4 === 1 ? '#f4e49a' : '#56708e';
    shadow(g, -0.34, -0.3, 0.34, 0.3, 0.35); block(g, -0.34, -0.3, 0.34, 0.3, 0, 56, '#d8a070', '#8a6a50');
    winY(g, -0.32, 0.32, 0.3, 12, 54, 5, 6, lit); winX(g, -0.28, 0.28, 0.34, 12, 54, 4, 6, lit);
    poly(g, [P(-0.12, 0.3, 2), P(0.12, 0.3, 2), P(0.12, 0.3, 10), P(-0.12, 0.3, 10)], '#9cc2de'); civAwning(g, -0.16, 0.16, 0.3, 11, '#7a1f2a', false);
    block(g, -0.14, -0.02, 0.14, 0.0, 56, 7, '#7a1f2a', '#5a1a20');
  } else if (c === 'statue') { // the statue garden: hedges, flower beds and a gilt rider at the back
    poly(g, [P(-0.04, -0.45), P(0.04, -0.45), P(0.04, 0.45), P(-0.04, 0.45)], '#d8ccaa');
    poly(g, [P(-0.45, 0.1), P(0.45, 0.1), P(0.45, 0.18), P(-0.45, 0.18)], '#d8ccaa');
    const hedge = (x0, y0, x1, y1) => block(g, x0, y0, x1, y1, 0, 3.5, '#2f6a28', '#24561e');
    hedge(-0.42, -0.42, -0.08, -0.38); hedge(0.08, -0.42, 0.42, -0.38); hedge(-0.42, -0.38, -0.38, 0.08); hedge(0.38, -0.38, 0.42, 0.08);
    civBed(g, -0.3, -0.28, '#e0609a'); civBed(g, 0.14, -0.28, '#a070e0'); civBed(g, -0.3, -0.1, '#f0c040'); civBed(g, 0.14, -0.1, '#e04a4a');
    for (const [a, b] of [[-0.3, 0.32], [0.3, 0.32]]) { const [bx, by] = P(a, b); tree(g, bx, by, 0.5, true, '#2f6a28'); }
    hedge(-0.42, 0.22, -0.08, 0.26); hedge(0.08, 0.22, 0.42, 0.26);
    civStatue(g, 0, -0.2, 20, '#a8842a', '#e8c860', 1.1);
    civLamp(g, -0.1, 0.3); civLamp(g, 0.1, 0.3);
  } else if (c === 'park') {
    poly(g, [P(-0.45, -0.04), P(0.45, -0.04), P(0.45, 0.04), P(-0.45, 0.04)], '#c8b890');
    poly(g, [P(-0.04, -0.45), P(0.04, -0.45), P(0.04, 0.45), P(-0.04, 0.45)], '#c8b890');
    const [fx_, fy] = P(0, 0); g.fillStyle = '#c8c8c0'; g.beginPath(); g.ellipse(fx_, fy, 9, 4.5, 0, 0, 7); g.fill(); g.fillStyle = '#6ab0e0'; g.beginPath(); g.ellipse(fx_, fy - 1, 7, 3.2, 0, 0, 7); g.fill();
    g.fillStyle = '#e8f4ff'; g.fillRect(fx_ - 0.8, fy - 8, 1.6, 7);
    for (const [a, b] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) { const [bx, by] = P(a, b); tree(g, bx, by, 0.6, false, '#3a7a30'); }
  }
}
function townSprite(x, y, t) {
  const i = idx(x, y), c = civicAt(t, i);
  if (c) return sprite('civ_' + c, TW + 8, 150, 150 - TH / 2 - 4, g => civicDraw(g, c));
  const l = levelOf(t, i), v = (hash(x * 7, y * 3) * 8) | 0;
  return sprite('lv' + l + '_' + v, TW + 8, 150, 150 - TH / 2 - 4, g => {
    if (l === 5) return tTower(g, v);
    if (l === 4) { shadow(g, -0.4, -0.42, 0.4, 0.4, 0.3); tApartments(g, 0, -0.25, v); tApartments(g, 0, 0.23, v + 1); return; }
    const fn = l === 1 ? tCottage : l === 2 ? tFamily : tTownhouse;
    for (const [u, w] of QUARTERS) {
      if (l === 1 && hash(v * 5 + u * 10, w * 10 + 3) < 0.15) { const [bx, by] = P(u, w); tree(g, bx, by, 0.45, hash(v, u * 9) < 0.4, '#3a7a30'); continue; } // a garden tree instead of a cottage
      fn(g, u, w - 0.02, v * 4 + (u + 0.5) * 2 + (w + 0.5));
    }
  });
}
// ground under a house tile: paved for apartments, towers and most town buildings, lawn for the rest
function townGround(t, i) { const c = civicAt(t, i); if (c) return c !== 'church' && c !== 'park' && c !== 'sport' && c !== 'statue' ? 'paved' : 'lawn'; return levelOf(t, i) >= 4 ? 'paved' : 'lawn'; }
