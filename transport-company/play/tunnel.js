// ===================== ⛰️ Tunnels =====================
// A tunnel runs straight, one level under the ground, between two portals. Each portal takes one tile: the
// track or road goes down a ramp into the tunnel mouth. Above the tunnel anything may stand – houses,
// trees, water, roads, track – but not factories and other industries. Trains and buses cannot be seen
// while they are inside.
const TUN_COST = { rail: 1400, road: 1000 }, TUN_PORTAL = 3000, TUN_MAX = 20;
const tunnels = () => G.tunnels || (G.tunnels = []);
const tunById = id => tunnels().find(t => t.id === id);
let tunCache = null, tunArr = null, tunLen = -1;
// portal tile -> { t, inward }, and the tiles under which a tunnel runs
function tunMap() {
  const arr = tunnels();
  if (tunCache && arr === tunArr && arr.length === tunLen) return tunCache;
  const portal = new Map(), under = new Set();
  for (const t of arr) {
    portal.set(t.a, { t, inward: t.d }); portal.set(t.b, { t, inward: oppD(t.d) });
    for (const i of tunInner(t)) under.add(i);
  }
  tunCache = { portal, under }; tunArr = arr; tunLen = arr.length; return tunCache;
}
function tunInner(t) { const out = []; for (let i = stepT0(t.a, t.d); i >= 0 && i !== t.b; i = stepT0(i, t.d)) out.push(i); return out; }
const stepT0 = stepT; // the plain neighbour

// Going on from tile t in direction d: from a portal into its tunnel you come out at the other portal,
// and a portal cannot be entered from the tunnel side over the ground.
stepT = function (t, d) {
  const P0 = tunMap().portal;
  if (P0.size) {
    const p = P0.get(t); if (p && p.t.net === 'rail' && p.inward === d) return t === p.t.a ? p.t.b : p.t.a;
    const n = stepT0(t, d), q = n >= 0 ? P0.get(n) : null;
    if (q && q.t.net === 'rail' && q.inward === oppD(d)) return -1;
    return n;
  }
  return stepT0(t, d);
};
// The same for roads (buses and trucks find their way with this).
function roadStep(c, d) {
  const P0 = tunMap().portal, p = P0.get(c);
  if (p && p.t.net === 'road' && p.inward === d) return c === p.t.a ? p.t.b : p.t.a;
  const n = stepT0(c, d), q = n >= 0 ? P0.get(n) : null;
  if (q && q.t.net === 'road' && q.inward === oppD(d)) return -1;
  return n;
}
bfs = function (s, t, net) {
  const arr = net === 'road' ? G.road : G.rail;
  const prev = new Int32Array(N * N).fill(-1), q = new Int32Array(N * N);
  let h = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (h < tl) {
    const c = q[h++]; if (c === t) break;
    for (let d = 0; d < 4; d++) {
      const n = net === 'road' ? roadStep(c, d) : stepT(c, d);
      if (n >= 0 && prev[n] < 0 && arr[n]) { prev[n] = c; q[tl++] = n; }
    }
  }
  if (!(t >= 0 && t < N * N) || prev[t] < 0) return null; // a stop that is not on the map: no way
  const path = []; for (let c = t; c !== s; c = prev[c]) path.push(c);
  return path.reverse();
};
// Is the point x,y (tiles), heading a, inside a tunnel? Gives the tunnel, or null.
function underground(x, y, a) {
  const arr = tunnels(); if (!arr.length) return null;
  for (const t of arr) {
    const [ux, uy] = DIRS[t.d], ax = t.a % N + 0.5, ay = ((t.a / N) | 0) + 0.5, bx = t.b % N + 0.5, by = ((t.b / N) | 0) + 0.5;
    const L = Math.abs(bx - ax) + Math.abs(by - ay), s = (x - ax) * ux + (y - ay) * uy, side = Math.abs((x - ax) * -uy + (y - ay) * ux);
    if (side < 0.2 && s > 0.5 && s < L - 0.5 && (a === undefined || Math.abs(Math.cos(a) * ux + Math.sin(a) * uy) > 0.7)) return t;
  }
  return null;
}
// Roads: no road arm from a portal over the ground on the tunnel side.
const armsBase = arms;
arms = function (x, y, arr, cb) {
  const P0 = tunMap().portal; if (!P0.size) return armsBase(x, y, arr, cb);
  const cx = x * TS + TS / 2, cy = y * TS + TS / 2, me = P0.get(idx(x, y)); let any = false;
  DIRS.forEach(([dx, dy], d) => {
    if (!inb(x + dx, y + dy) || !arr[idx(x + dx, y + dy)]) return;
    if (me && me.inward === d) return;
    const q = P0.get(idx(x + dx, y + dy)); if (q && q.inward === oppD(d)) return;
    any = true; sx.save(); sx.translate(cx, cy); sx.rotate(d * Math.PI / 2); cb(); sx.restore();
  });
  return any;
};

// ---- building: tap where the tunnel goes down, then where it comes up ----
let tunnelA = null;
const portalFree = i => G.terrain[i] !== 1 && !occ[i] && !G.rail[i] && !G.road[i];
function tunnelPlan(a, b, net) {
  const ax = a % N, ay = (a / N) | 0, bx = b % N, by = (b / N) | 0;
  if (ax !== bx && ay !== by) return { err: 'A tunnel runs in a straight line – tap in the same row as the first portal' };
  const len = Math.abs(bx - ax) + Math.abs(by - ay) - 1;
  if (len < 1) return { err: 'There must be at least one tile between the two portals' };
  if (len > TUN_MAX) return { err: 'A tunnel can be at most ' + TUN_MAX + ' tiles long' };
  if (!portalFree(b)) return { err: 'The tunnel needs a free tile to come up on' };
  const d = dirBetween(a, b), t = { a, b, d }, inner = tunInner(t), M = tunMap();
  for (const i of inner) {
    const o = occ[i];
    if (o && o.k === 'i') return { err: 'Tunnels cannot go under factories and other industries' };
    if (M.under.has(i) || (o && o.k === 't')) return { err: 'Another tunnel is in the way' };
  }
  const trees = [a, b].filter(i => G.terrain[i] === 2).length;
  return { a, b, d, net, len, cost: 2 * TUN_PORTAL + len * TUN_COST[net] + trees * COST.trees, trees };
}
function tunnelTap(x, y, net) {
  const i = idx(x, y);
  if (occ[i] && occ[i].k === 't') { const t = tunById(occ[i].id); return toast('⛰️ Tunnel, ' + tunInner(t).length + ' tiles under the ground'); }
  if (!tunnelA || tunnelA.net !== net) {
    if (!portalFree(i)) return toast('The tunnel needs a free tile to go down on');
    tunnelA = { i, net }; return toast('Now tap where the tunnel should come up – in a straight line', 3500);
  }
  if (i === tunnelA.i) { tunnelA = null; return toast('Tunnel cancelled'); }
  const p = tunnelPlan(tunnelA.i, i, net);
  if (p.err) return toast(p.err, 3500);
  const lines = ['⛰️ ' + p.len + ' tile' + (p.len > 1 ? 's' : '') + ' under the ground, ' + (net === 'rail' ? 'for trains' : 'for buses and trucks')];
  if (p.trees) lines.push('🌲 ' + p.trees + ' tile' + (p.trees > 1 ? 's' : '') + ' of trees');
  askConfirm({ title: 'Build a tunnel', lines, cost: p.cost, ok: 'Build', onOk: () => buildTunnel(p) });
}
function buildTunnel(p) {
  if (G.money < p.cost) return toast('Not enough money! Need ' + fmt(p.cost));
  spend(p.cost);
  const t = { id: G.nextId++, net: p.net, a: p.a, b: p.b, d: p.d };
  for (const i of [p.a, p.b]) {
    if (G.terrain[i] === 2) G.terrain[i] = 0;
    if (p.net === 'rail') G.rail[i] = p.d % 2 === 1 ? SEG_EW : SEG_NS; else G.road[i] = 1;
    occ[i] = { k: 't', id: t.id };
  }
  G.tunnels = tunnels().concat([t]); secOf = null;
  for (const i of [p.a, p.b]) redrawAround(i % N, (i / N) | 0);
  fx(p.a % N, (p.a / N) | 0, '-' + fmt(p.cost), '#ff9a8a');
  tunnelA = null; toast('⛰️ Tunnel built – now lay ' + (p.net === 'rail' ? 'track' : 'road') + ' up to both portals');
}
function removeTunnel(id) {
  const t = tunById(id); if (!t) return;
  G.tunnels = tunnels().filter(u => u.id !== id); secOf = null;
  for (const i of [t.a, t.b]) { occ[i] = null; G.rail[i] = 0; G.road[i] = 0; redrawAround(i % N, (i / N) | 0); }
}
function drawTunnelDraft() {
  if (!tunnelA) return;
  const x = tunnelA.i % N, y = (tunnelA.i / N) | 0;
  // the first portal, and the rows a tunnel from it can run along
  for (let d = 0; d < 4; d++) for (let k = 2; k <= TUN_MAX + 1; k++) {
    const nx = x + DIRS[d][0] * k, ny = y + DIRS[d][1] * k; if (!inb(nx, ny)) break;
    quadPath(nx, ny, nx + 1, ny + 1); ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
  }
  quadPath(x, y, x + 1, y + 1); ctx.fillStyle = 'rgba(255,220,80,.55)'; ctx.fill();
}

// ---- the look: an open cutting that slopes down to the tunnel mouth, with a low stone wall round the edge ----
const PIT_D = 12, PIT_HW = 0.3, PIT_ST = '#9a9288', PIT_TOP = '#c9c1b1';
function drawPortalGround(t, x, y, X, Y) {} // the cutting sprite covers the middle of the tile
// For a point on a portal tile: how far down the cutting it is (pixels), and the tile's layout.
function pitAt(cx, cy) {
  const tx = Math.floor(cx), ty = Math.floor(cy); if (!inb(tx, ty)) return null;
  const i = idx(tx, ty), o = occ[i]; if (!o || o.k !== 't') return null;
  const t = tunById(o.id); if (!t) return null;
  const [ux, uy] = DIRS[i === t.a ? t.d : oppD(t.d)], s = (cx - tx - 0.5) * ux + (cy - ty - 0.5) * uy;
  return { sink: PIT_D * Math.max(0, s + 0.5), tx, ty, ux, uy };
}
// Draw a vehicle lower down in the cutting; the edge of the cutting in front hides what is below the ground.
function pitDraw(cx, cy, draw) {
  const p = pitAt(cx, cy); if (!p || p.sink < 0.3) return draw();
  const px = -p.uy, py = p.ux, pts = [];
  for (const s of [-1.5, 0.5]) for (const c of [-PIT_HW, PIT_HW]) {
    const q = iso(p.tx + 0.5 + p.ux * s + px * c, p.ty + 0.5 + p.uy * s + py * c); pts.push([q.x, q.y], [q.x, q.y - 400]);
  }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
  for (const q of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of pts.slice().reverse()) { while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  const hull = lo.slice(0, -1).concat(hi.slice(0, -1));
  ctx.save(); ctx.beginPath(); hull.forEach((q, k) => k ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.closePath(); ctx.clip();
  ctx.translate(0, p.sink); draw(); ctx.restore();
}
// c across the cutting, s along it towards the mouth (−0.5 at the top, 0.5 at the mouth).
const pitF = vd => (c, s, z) => sidePt(vd, c, s, z), pitZ = s => -PIT_D * (s + 0.5);
const pitFarC = f => f(PIT_HW, 0, 0)[1] < f(-PIT_HW, 0, 0)[1] ? PIT_HW : -PIT_HW;
const pitMouthFar = f => f(0, 0.5, 0)[1] < f(0, -0.5, 0)[1];
function pitWall(g, vd, c, end) { // one low stone wall along the edge
  const hw = PIT_HW, w = 0.06;
  if (end) sideBox(g, vd, -hw - w, hw + w, 0.5, 0.5 + w, 0, 3, PIT_ST, PIT_TOP);
  else sideBox(g, vd, c > 0 ? hw : -hw - w, c > 0 ? hw + w : -hw, -0.5, 0.5, 0, 3, PIT_ST, PIT_TOP);
}
function portalSprite(vd, net) {
  return sprite('tq' + vd + net, TW + 16, 80, 80 - TH / 2 - 6 - PIT_D, g => {
    const f = pitF(vd), hw = PIT_HW, farC = pitFarC(f), mFar = pitMouthFar(f);
    const rim = [f(-hw, -0.5, 0), f(hw, -0.5, 0), f(hw, 0.5, 0), f(-hw, 0.5, 0)];
    g.save(); g.beginPath(); rim.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.clip();
    poly(g, rim, '#15110d');
    for (let k = 0; k < 8; k++) { // the floor goes down and gets darker
      const s0 = -0.5 + k / 8, s1 = s0 + 1 / 8;
      poly(g, [f(-hw, s0, pitZ(s0)), f(hw, s0, pitZ(s0)), f(hw, s1, pitZ(s1)), f(-hw, s1, pitZ(s1))], shade(net === 'rail' ? '#7c6e5c' : '#5a5a5c', 1 - k * 0.07));
    }
    if (net === 'rail') {
      for (let s = -0.45; s < 0.5; s += 0.1) poly(g, [f(-0.14, s - 0.02, pitZ(s)), f(0.14, s - 0.02, pitZ(s)), f(0.14, s + 0.02, pitZ(s)), f(-0.14, s + 0.02, pitZ(s))], '#5a3e26');
      g.strokeStyle = '#b8bcc0'; g.lineWidth = 1;
      for (const c of [-0.08, 0.08]) { g.beginPath(); g.moveTo(...f(c, -0.5, 0)); g.lineTo(...f(c, 0.5, pitZ(0.5))); g.stroke(); }
    } else for (let s = -0.4; s < 0.5; s += 0.25) poly(g, [f(-0.012, s, pitZ(s)), f(0.012, s, pitZ(s)), f(0.012, s + 0.1, pitZ(s + 0.1)), f(-0.012, s + 0.1, pitZ(s + 0.1))], '#e8e6d4');
    // the stone side wall you can see, getting higher towards the mouth
    poly(g, [f(farC, -0.5, 0), f(farC, 0.5, 0), f(farC, 0.5, pitZ(0.5))], PIT_ST);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.6;
    for (let z = -3; z > -PIT_D; z -= 3) { const s = -z / PIT_D - 0.5; g.beginPath(); g.moveTo(...f(farC, s, z)); g.lineTo(...f(farC, 0.5, z)); g.stroke(); }
    if (mFar) { // the mouth faces you: a stone face with the dark arch
      const m = (u, z) => f(u, 0.5, z);
      poly(g, [m(-hw, 0), m(hw, 0), m(hw, -PIT_D), m(-hw, -PIT_D)], '#a39b90');
      poly(g, archPts(m, 0, hw - 0.07, -PIT_D + 4, 5.5, -PIT_D), '#0e0b08');
      archRing(g, m, 0, hw - 0.07, -PIT_D + 4, 5.5, PIT_TOP);
    }
    g.restore();
    pitWall(g, vd, farC, false); if (mFar) pitWall(g, vd, 0, true); // the walls behind the cutting
  });
}
function portalNearSprite(vd, net) { // the walls in front, drawn over the vehicles in the cutting
  return sprite('tr' + vd, TW + 16, 80, 80 - TH / 2 - 6 - PIT_D, g => {
    const f = pitF(vd); pitWall(g, vd, -pitFarC(f), false); if (!pitMouthFar(f)) pitWall(g, vd, 0, true);
  });
}
function portalSprites(t, x, y) {
  const i = idx(x, y), vd = viewDir(i === t.a ? t.d : oppD(t.d)), d = depth(x + 0.5, y + 0.5);
  return [{ d: d - 0.98, s: portalSprite(vd, t.net) }, { d: d + 0.6, s: portalNearSprite(vd, t.net) }];
}
