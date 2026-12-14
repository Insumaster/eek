// ===================== 🚌 Bus central =====================
// A bus station on 2 tiles beside a street. Three buses stand in their own bays at one covered platform and
// load at the same time. Behind the platform there is a small waiting hall with a clock. It reaches houses
// 4 tiles away (a bus stop reaches 3).
COST.bcentral = 12000;
const BAY_AT = [-0.18, 0.5, 1.18]; // where the bays are, along the central, from the middle of the first tile

// A tile is free for a central if it is land without road or track, and holds nothing or an ordinary house
// (the people move to another house in town, like when you demolish it).
const isHouseTile = i => { const o = occ[i]; return !!o && o.k === 'h' && !civicAt(G.towns[o.t], i); };
const centralFree = i => G.terrain[i] !== 1 && !G.rail[i] && !G.road[i] && (!occ[i] || isHouseTile(i));
// Where a central fits when you tap tile x,y: both tiles free and both beside the same street.
function centralPlace(x, y) {
  if (!inb(x, y) || !centralFree(idx(x, y))) return null;
  let best = null, bh = 9;
  for (let s = 0; s < 4; s++) {
    const [sx_, sy_] = DIRS[s];
    if (!inb(x + sx_, y + sy_) || !G.road[idx(x + sx_, y + sy_)]) continue;
    for (const p of [(s + 1) % 4, (s + 3) % 4]) {
      const x2 = x + DIRS[p][0], y2 = y + DIRS[p][1];
      if (!inb(x2, y2) || !centralFree(idx(x2, y2))) continue;
      if (!inb(x2 + sx_, y2 + sy_) || !G.road[idx(x2 + sx_, y2 + sy_)]) continue;
      // the first tile is always the one with the smaller x or y, so "along" points +x or +y
      const c = p === 1 || p === 2 ? { x, y, x2, y2, s, p } : { x: x2, y: y2, x2: x, y2: y, s, p: oppD(p) };
      const h = +isHouseTile(idx(x, y)) + +isHouseTile(idx(x2, y2)); // take the way that pulls down the fewest houses
      if (h < bh) { bh = h; best = c; }
    }
  }
  return best;
}
function buildBusCentral(x, y) {
  if (stationAt(x, y)) { openStation(stationAt(x, y)); return; }
  const c = centralPlace(x, y);
  if (!c) return toast('A bus central needs 2 free tiles side by side, both next to the same road');
  const tiles = [idx(c.x, c.y), idx(c.x2, c.y2)], trees = tiles.filter(i => G.terrain[i] === 2).length, houses = tiles.filter(isHouseTile);
  const cost = COST.bcentral + trees * COST.trees + houses.length * COST.rivHouse;
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  if ((trees || houses.length) && !buildBusCentral.ok) {
    const lines = []; if (houses.length) lines.push('🏠 ' + houses.length + (houses.length > 1 ? ' houses – the people move' : ' house – the people move') + ' to another house in town'); if (trees) lines.push('🌲 ' + trees + ' tile' + (trees > 1 ? 's' : '') + ' of trees');
    askConfirm({ title: 'This removes something', lines, cost, ok: 'Build', onOk: () => { buildBusCentral.ok = true; buildBusCentral(x, y); buildBusCentral.ok = false; } });
    return;
  }
  spend(cost);
  for (const i of houses) {
    const o = occ[i], t = G.towns[o.t], hx = i % N, hy = (i / N) | 0;
    moveQueue.push({ from: i, t: t.id, kind: houseKind(hx, hy, t), lv: levelOf(t, i), civic: null });
    t.houses = t.houses.filter(h => h !== i); delete t.lv[i]; occ[i] = null;
  }
  let town = null, bd = 1e9;
  for (const t of G.towns) { const d = Math.abs(t.x - c.x) + Math.abs(t.y - c.y); if (d < bd) { bd = d; town = t; } }
  const st = { id: G.nextId++, name: (town ? town.name : stationName(c.x, c.y, 'road')) + ' Bus Central', x: c.x, y: c.y, net: 'road', kind: 'central', side: c.s, along: c.p, tiles,
    cargo: {}, houses: 0, inds: [], towns: [], lastVisit: -999, want: new Set() };
  for (const i of tiles) { if (G.terrain[i] === 2) G.terrain[i] = 0; G.road[i] = 1; occ[i] = { k: 's', id: st.id }; }
  G.stations.push(st); catchment(st);
  for (const i of tiles) redrawAround(i % N, (i / N) | 0);
  fx(c.x, c.y, '-' + fmt(cost), '#ff9a8a');
  if (houses.length) recalcCatchments();
  openStation(st); askStationName(st);
}
const isCentral = st => !!st && st.kind === 'central';

// ---- the bays: a bus that arrives takes a free bay and drives into it ----
function bayPoint(st, k) {
  const [ax, ay] = DIRS[st.along], [rx, ry] = DIRS[st.side], g = BAY_AT[k], a = 0.12;
  return [st.x + 0.5 + ax * g + rx * a, st.y + 0.5 + ay * g + ry * a];
}
function freeBay(st, v) {
  const taken = new Set(G.vehicles.filter(u => u !== v && u.at === st.id && u.bay != null).map(u => u.bay));
  for (let k = 0; k < BAY_AT.length; k++) if (!taken.has(k)) return k;
  return null; // all three are taken: this bus loads where it stands
}
const arriveBase = arrive;
arrive = function (v, st) {
  arriveBase(v, st);
  if (!isCentral(st) || v.type === 'tag') return;
  const k = freeBay(st, v); if (k == null) return;
  const [bx, by] = bayPoint(st, k), [ax, ay] = DIRS[st.along];
  // face along the platform, with the bus on the right-hand lane offset taken away so it stands in the bay
  const dir = Math.atan2(ay, ax), r = [-Math.sin(dir), Math.cos(dir)];
  v.bay = k; v.dock = [bx - r[0] * 0.08, by - r[1] * 0.08, dir];
};
const updateVehicleBase = updateVehicle;
updateVehicle = function (v, dt) {
  if (v.state === 'loading' && v.dock) {
    const [tx, ty, dir] = v.dock, dx = tx - v.px, dy = ty - v.py, L = Math.hypot(dx, dy), step = VT[v.type].speed * 0.6 * dt;
    if (L <= step) { v.px = tx; v.py = ty; v.dir = dir; v.dock = null; }
    else { v.px += dx / L * step; v.py += dy / L * step; v.dir = Math.atan2(dy, dx); }
  }
  updateVehicleBase(v, dt);
  if (v.state !== 'loading' && v.bay != null) { v.bay = null; v.dock = null; } // drove out of the bay
};

// ---- the ground: asphalt yard, the platform and the bay lines (drawn in world space like all ground) ----
function drawCentralGround(st, x, y, X, Y) {
  const t = x === st.x && y === st.y ? 0 : 1, [ax, ay] = DIRS[st.along], [rx, ry] = DIRS[st.side];
  // a rectangle from (along u0..u1, across a0..a1) in tile units around the tile middle; across goes towards the road
  const rect = (u0, u1, a0, a1, col) => {
    const xs = [ax * u0 + rx * a0, ax * u1 + rx * a1], ys = [ay * u0 + ry * a0, ay * u1 + ry * a1];
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    sx.fillStyle = col; sx.fillRect(X + (0.5 + x0) * TS, Y + (0.5 + y0) * TS, (x1 - x0) * TS || 0.7, (y1 - y0) * TS || 0.7);
  };
  rect(-0.5, 0.5, -0.5, 0.5, '#5e5e60');                     // asphalt
  rect(-0.5, 0.5, -0.5, -0.1, '#c8c2b4');                    // under the hall and the platform
  rect(-0.5, 0.5, -0.11, -0.09, '#f0e8a0');                  // yellow line at the platform edge
  sx.fillStyle = 'rgba(0,0,0,.08)'; for (let k = -0.45; k < 0.5; k += 0.18) rect(k, k + 0.02, -0.5, -0.11, 'rgba(0,0,0,.08)'); // paving
  for (const g of [0.16, 0.84]) { const u = g - t; if (u > -0.5 && u < 0.5) rect(u - 0.012, u + 0.012, -0.06, 0.3, '#e8e8e0'); } // lines between the bays
  for (let k = 0; k < 3; k++) { const u = BAY_AT[k] - t; if (u > -0.5 && u < 0.5) rect(u - 0.1, u + 0.1, 0.36, 0.38, '#f2c14e'); } // yellow bay marks
}

// ---- the buildings: waiting hall with a glass front, a clock tower, and a canopy over the platform ----
function centralSprites(st, tx, ty, base) {
  const t = tx === st.x && ty === st.y ? 0 : 1, vd = viewDir(oppD(st.side)), [dx, dy] = rotVec(DIRS[st.along][0], DIRS[st.along][1]);
  const sgn = vd % 2 === 0 ? dx : dy, o = t === 0 ? -sgn : sgn, far = vd === 0 || vd === 3;
  return [{ d: base + (far ? -0.4 : 0.45), s: centralHallSprite(vd, o, t) }];
}
function centralHallSprite(vd, o, t) {
  return sprite('bc' + vd + o + t, TW + 16, 140, 140 - TH / 2 - 4, g => {
    const box = (al0, al1, ac0, ac1, z0, h, col, top) => sideBox(g, vd, Math.min(al0, al1), Math.max(al0, al1), ac0, ac1, z0, h, col, top);
    const BR = '#a5543a', SL = '#4a4f5a', ST = '#e8dcc8';
    // the hall at the back: a brick end wall at the outer end, glass towards the middle
    box(o * 0.48, o * 0.16, 0.24, 0.48, 0, 17, BR);
    box(o * 0.16, -o * 0.5, 0.25, 0.47, 0, 13, '#8ab8d8', '#c8c2b4');
    for (const al of [o * 0.02, -o * 0.2, -o * 0.42]) box(al - 0.01, al + 0.01, 0.245, 0.25, 0, 13, '#3a4a5a'); // window bars
    box(o * 0.16, -o * 0.5, 0.24, 0.48, 13, 4, '#d8d0c0');
    box(o * 0.5, -o * 0.5, 0.22, 0.5, 17, 2, SL); // flat slate roof
    if (t === 1) {
      // the doors and a small clock tower on the brick end
      box(-o * 0.1, -o * 0.3, 0.245, 0.25, 0, 8, '#4a3a2a');
      box(o * 0.44, o * 0.22, 0.28, 0.44, 19, 9, BR); box(o * 0.46, o * 0.2, 0.26, 0.46, 28, 2, SL);
      const c = sidePt(vd, o * 0.33, 0.28, 24); g.fillStyle = '#f4f0e0'; g.beginPath(); g.arc(c[0], c[1], 2.2, 0, 7); g.fill();
      g.strokeStyle = '#333'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0], c[1] - 1.5); g.moveTo(c[0], c[1]); g.lineTo(c[0] + 1.1, c[1]); g.stroke();
    } else {
      // the name board on the roof
      box(-0.34, 0.34, 0.22, 0.235, 19, 6, '#2a3a5a');
      const c = sidePt(vd, 0, 0.22, 22); g.fillStyle = '#f2c14e'; g.font = 'bold 4px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BUS CENTRAL', c[0], c[1]);
      // departure board on the platform
      box(-o * 0.05, -o * 0.3, 0.2, 0.215, 0, 9, '#1a1a1a');
    }
    // the canopy over the platform, on thin posts
    for (const al of [-0.3, 0.3]) box(al - 0.012, al + 0.012, 0.1, 0.124, 0, 10, '#555');
    box(-0.5, 0.5, 0.06, 0.24, 10, 1.4, '#3a6ab0', '#5a8ad0');
    // a few people waiting
    const cols = ['#c04848', '#4870c0', '#48a060', '#d0a040'];
    for (let k = 0; k < 3; k++) { const al = -0.35 + k * 0.33 + t * 0.08; box(al - 0.018, al + 0.018, 0.14 + (k % 2) * 0.04, 0.17 + (k % 2) * 0.04, 0, 4, cols[(k + t) % 4], '#e8c0a0'); }
  });
}
