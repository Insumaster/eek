'use strict';
// ===================== 🌉 Bridges for roads and track =====================
// Road → 🌉 Bridge or Trains → 🔧 Depots & more → 🌉 Bridge: drag from the land on one side of the water to the
// land on the other side, in a straight line. You then pick the kind of bridge (the kinds of the year that are
// long enough). The two land tiles at the ends get ramps up to the deck. Cars, buses, trucks and trains drive
// up onto it. 💥 Demolish on any tile of a bridge takes the whole bridge away.
const BRIDGES = {
  truss:      { n: 'Steel Truss',   i: '🟥', from: 1950, span: 6,  cost: 1500, deck: '#7a2a1e', note: 'red steel girders' },
  beam:       { n: 'Concrete Beam', i: '⬜', from: 1960, span: 10, cost: 1800, deck: '#b8b4a8', note: 'a flat beam on slim pillars' },
  cable:      { n: 'Cable-Stayed',  i: '🗼', from: 1990, span: 14, cost: 3000, deck: '#8a8e94', note: 'white towers with fans of cables' },
  suspension: { n: 'Suspension',    i: '🌉', from: 2000, span: 20, cost: 4000, deck: '#5a5e64', note: 'red towers and a hanging cable' },
};
COST.ramp = 1000;
const BR_Z = 14; // the deck is this high over the water
const bridges = () => G.bridges || (G.bridges = []);
let brMap = null, brArr = null, brLen = -1;
function bridgeAt(i) {
  const a = bridges();
  if (!brMap || a !== brArr || a.length !== brLen) {
    brMap = new Map(); brArr = a; brLen = a.length;
    for (const b of a) for (let u = b.u0; u <= b.u1; u++) brMap.set(b.axis === 'x' ? idx(u, b.fix) : idx(b.fix, u), b);
  }
  return brMap.get(i) || null;
}
const brWater = (b, i) => { const u = b.axis === 'x' ? i % N : (i / N) | 0; return u > b.u0 && u < b.u1; };
// how high the deck is at a point: up the ramp on the first and last tile, flat over the water
function bridgeZ(b, u) { const U0 = b.u0, U1 = b.u1 + 1; return u < U0 + 1 ? BR_Z * Math.max(0, u - U0) : u > U1 - 1 ? BR_Z * Math.max(0, U1 - u) : BR_Z; }
function bridgeZAt(x, y) { if (!G || !G.bridges || !G.bridges.length) return 0; const tx = Math.floor(x), ty = Math.floor(y); if (!inb(tx, ty)) return 0; const b = bridgeAt(idx(tx, ty)); return b ? bridgeZ(b, b.axis === 'x' ? x : y) : 0; }
const brBit = b => b.axis === 'x' ? segBit(1, 3) : segBit(0, 2);
const brTiles = b => { const t = []; for (let u = b.u0; u <= b.u1; u++) t.push(b.axis === 'x' ? idx(u, b.fix) : idx(b.fix, u)); return t; };

// ---------- planning a bridge from a drag ----------
function bridgePlan(tiles, net) {
  if (tiles.length < 3) return { why: 'Drag the bridge from one end to the other – at least 3 tiles' };
  const xs = tiles.map(i => i % N), ys = tiles.map(i => (i / N) | 0);
  const axis = xs.every(x => x === xs[0]) ? 'y' : ys.every(y => y === ys[0]) ? 'x' : null;
  if (!axis) return { why: 'A bridge must be straight' };
  const us = (axis === 'x' ? xs : ys).slice().sort((a, b) => a - b), fix = axis === 'x' ? ys[0] : xs[0];
  const at = u => axis === 'x' ? idx(u, fix) : idx(fix, u), u0 = us[0], u1 = us[us.length - 1], bit = axis === 'x' ? segBit(1, 3) : segBit(0, 2), across = axis === 'x' ? segBit(0, 2) : segBit(1, 3);
  // under it: water, open land, or a road or track running across (not along it, not a switch)
  for (let u = u0 + 1; u < u1; u++) {
    const i = at(u), o = occ[i];
    if (bridgeAt(i) || (typeof magHas === 'function' && magHas(i))) return { why: 'Something is already built up there' };
    if (o) return { why: o.k === 'h' ? 'A bridge cannot go over houses' : o.k === 'i' ? 'A bridge cannot go over an industry' : 'A bridge cannot go over a station, depot or building' };
    if (G.rail[i] && G.rail[i] !== across) return { why: 'A bridge can only cross plain track that runs across it' };
    if (G.road[i] && net === 'road') return { why: 'A road bridge cannot go over a road – build a junction instead' };
  }
  for (const u of [u0, u1]) {
    const i = at(u), o = occ[i];
    if (!inb(axis === 'x' ? u : fix, axis === 'x' ? fix : u) || G.terrain[i] === 1) return { why: 'Start and end the bridge on land' };
    if (o || bridgeAt(i)) return { why: 'The ends of a bridge must be free land (no buildings, stations or depots)' };
    if (net === 'road' && G.rail[i]) return { why: 'A bridge cannot start on a level crossing' };
    if (net === 'rail' && (G.road[i] || (G.rail[i] && G.rail[i] !== bit))) return { why: 'A rail bridge must start on plain land or on straight track the same way' };
  }
  const water = [...Array(u1 - u0 - 1).keys()].filter(k => G.terrain[at(u0 + 1 + k)] === 1).length;
  return { axis, fix, u0, u1, n: u1 - u0 - 1, water, net };
}
const bridgeCost = (p, k) => Math.round((p.n * BRIDGES[k].cost + 2 * COST.ramp) * (typeof staffLv === 'function' ? staffBuildF() : 1));
const bridgeKindsNow = () => Object.keys(BRIDGES).filter(k => BRIDGES[k].from <= curYear());
function askBridge(p) {
  openPanel(() => ({
    html: `<h3>🌉 ${p.net === 'rail' ? 'Rail' : 'Road'} bridge</h3>
    <div class="row muted">${p.n} tile${p.n === 1 ? '' : 's'} to cross${p.water ? ` (${p.water} of water)` : ''}. Pick the kind of bridge:</div>
    ${bridgeKindsNow().map(k => { const B = BRIDGES[k], ok = B.span >= p.n, c = bridgeCost(p, k);
      return `<div class="row"><button class="chip" data-a="b" data-v="${k}" ${!ok || G.money < c ? 'disabled style="opacity:.5"' : ''}>${B.i} ${B.n} – ${fmt(c)}</button> <span class="muted">${B.note}, up to ${B.span} tiles${ok ? '' : ' (too short)'}</span></div>`; }).join('')}
    ${Object.keys(BRIDGES).filter(k => BRIDGES[k].from > curYear()).map(k => `<div class="row muted">${BRIDGES[k].i} ${BRIDGES[k].n} comes in ${BRIDGES[k].from}</div>`).join('')}`,
    h: { b: k => { closePanel(); buildBridge(p, k); } },
  }));
}
function buildBridge(p, kind) {
  const c = bridgeCost(p, kind); if (G.money < c) return toast('Not enough money! Need ' + fmt(c));
  const b = { id: G.nextId++, kind, net: p.net, axis: p.axis, fix: p.fix, u0: p.u0, u1: p.u1, built: G.day };
  spend(c); G.bridges = bridges().concat([b]);
  b.under = {};
  for (const i of brTiles(b)) {
    if (G.terrain[i] === 2) G.terrain[i] = 0;
    if (brWater(b, i) && (G.road[i] || G.rail[i])) b.under[i] = [G.road[i], G.rail[i]]; // a road or track under the bridge stays
    if (p.net === 'road') G.road[i] = 1; else G.rail[i] |= brBit(b);
    redrawAround(i % N, (i / N) | 0);
  }
  const m = brTiles(b)[(brTiles(b).length / 2) | 0]; fx(m % N, (m / N) | 0, '-' + fmt(c), '#ff9a8a');
  toast('🌉 ' + BRIDGES[kind].n + ' built – ' + p.n + ' tiles long');
  recalcCatchments();
}
function removeBridge(b) {
  G.bridges = bridges().filter(q => q.id !== b.id);
  for (const i of brTiles(b)) {
    if (brWater(b, i)) { const u = (b.under || {})[i]; G.road[i] = u ? u[0] : 0; G.rail[i] = u ? u[1] : 0; if (!u) { if (typeof dropWire === 'function') dropWire(i); if (typeof dropSignal === 'function') dropSignal(i); if (typeof dropLane === 'function') dropLane(i); } }
    redrawAround(i % N, (i / N) | 0);
  }
}

// ---------- tools ----------
const brBuildCost = buildCost;
buildCost = function (kind, i) {
  if (kind === 'rbridge' || kind === 'tbridge') return G.terrain[i] === 1 ? 1 : 0; // only for the colours while dragging
  if (kind === 'riv') { const b = bridgeAt(i); if (b) return brWater(b, i) ? COST.rivTrack * 2 : brBuildCost(kind, i); }
  if ((kind === 'road' || kind === 'rail') && bridgeAt(i) && brWater(bridgeAt(i), i)) return 0; // already there
  return brBuildCost(kind, i);
};
const brApplyBuild = applyBuild;
applyBuild = function (kind, i) {
  if (kind === 'riv') { const b = bridgeAt(i); if (b && brWater(b, i)) { removeBridge(b); return false; } }
  return brApplyBuild(kind, i);
};
const brPreview = previewCost;
previewCost = function (kind, tiles) { return kind === 'rbridge' || kind === 'tbridge' ? 0 : brPreview(kind, tiles); };
const brCommit = commitBuild;
commitBuild = function (kind, tiles, confirmed) {
  if (kind === 'rbridge' || kind === 'tbridge') {
    if (curYear() < BRIDGES.truss.from) return;
    const p = bridgePlan(tiles, kind === 'tbridge' ? 'rail' : 'road');
    if (p.why) return toast('🌉 ' + p.why, 3200);
    return askBridge(p);
  }
  return brCommit(kind, tiles, confirmed);
};
buildBridge = undoable(buildBridge);
const brCanBranch = canBranch;
canBranch = function (i) { return !bridgeAt(i) && brCanBranch(i); }; // no switches on a bridge
const brSelectTool = selectTool;
selectTool = function (t) {
  brSelectTool(t);
  if (tool === 'rbridge' || tool === 'tbridge') toast(`🌉 Drag a straight ${tool === 'tbridge' ? 'track' : 'road'} bridge over water, land, roads or track (not over houses or industries) – then pick the kind of bridge`, 3500);
};

// ---------- undo also puts bridges and the maglev back ----------
const brTakeSnap = takeUndoSnap;
takeUndoSnap = function () { const s = brTakeSnap(); s.bridges = deepCopy(G.bridges || []); s.magWay = G.mag ? G.mag.way.slice() : null; s.magSt = G.mag ? deepCopy(G.mag.st) : null; s.magLoops = G.mag ? deepCopy(G.mag.loops || []) : null; return s; };
const brDoUndo = doUndo;
doUndo = function () {
  const s = undoSnap, ok = s && G && s.game === G && !undoBlocked(s);
  brDoUndo();
  if (!ok) return;
  G.bridges = s.bridges || [];
  if (G.mag && s.magWay) { G.mag.way = s.magWay; G.mag.st = s.magSt || []; const ids = new Set(G.mag.st.map(q => q.id)); G.mag.loops = s.magLoops || []; G.mag.tr = G.mag.tr.filter(t => (t.orders || [t.a, t.b]).every(id => ids.has(id))); rebuildOcc(); recalcCatchments(); }
  redrawAll();
};
$('#undoBtn').onclick = doUndo;

// ---------- the ground under a bridge is water, not road or track ----------
const brDrawTileRaw = drawTileRaw;
drawTileRaw = function (x, y) {
  const i = inb(x, y) ? idx(x, y) : -1, b = i >= 0 && G.bridges && G.bridges.length ? bridgeAt(i) : null;
  if (!b || !brWater(b, i)) return brDrawTileRaw(x, y);
  const r = G.road[i], t = G.rail[i], u = (b.under || {})[i]; G.road[i] = u ? u[0] : 0; G.rail[i] = u ? u[1] : 0;
  try { brDrawTileRaw(x, y); } finally { G.road[i] = r; G.rail[i] = t; }
};
// no railway fence down by the water (or on the ramps) of a bridge
const brFenceLines = fenceLines;
fenceLines = function (i) { return G.bridges && G.bridges.length && bridgeAt(i) ? null : brFenceLines(i); };
// vehicles on a bridge are drawn up on the deck
const brPitDraw = pitDraw;
pitDraw = function (cx, cy, draw0, a) {
  const draw = () => { ISO_ROUND = true; try { draw0(); } finally { ISO_ROUND = false; } }; // vehicles: rounder boxes
  let z = bridgeZAt(cx, cy);
  if (z > 0 && a != null) { const b = bridgeAt(idx(Math.floor(cx), Math.floor(cy))); if (b && (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))) !== (b.axis === 'x')) z = 0; }
  if (z <= 0) return brPitDraw(cx, cy, draw, a);
  ctx.save(); ctx.translate(0, -z); try { draw(); } finally { ctx.restore(); }
};

// ---------- drawing ----------
function brGeo(b) { // where things are: along the bridge (u), across it (s) and how high (z)
  const n = b.axis === 'x' ? [0, 1] : [1, 0], rv = rotVec(n[0], n[1]), near = rv[0] + rv[1] > 0 ? 1 : -1;
  const pt = (u, s, z) => b.axis === 'x' ? iso(u, b.fix + 0.5 + s, z) : iso(b.fix + 0.5 + s, u, z);
  const at = (u, s) => b.axis === 'x' ? [u, b.fix + 0.5 + s] : [b.fix + 0.5 + s, u];
  return { near, pt, at, a: b.axis === 'x' ? 0 : Math.PI / 2, W0: b.u0 + 1, W1: b.u1 };
}
const brLine = (p, q, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
const brPoly = (ps, c) => { ctx.fillStyle = c; ctx.beginPath(); ps.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill(); };
// The lines and boxes of the bridge's steelwork, worked out once per bridge.
const brCache = new Map();
function brParts(b) {
  const key = b.id + '|' + b.u0 + '|' + b.u1 + '|' + b.kind; let P = brCache.get(b.id);
  if (P && P.key === key) return P;
  const W0 = b.u0 + 1, W1 = b.u1, len = W1 - W0, segs = [], boxes = [], piers = [];
  const seg = (side, u1, z1, u2, z2, col, w) => segs.push({ side, u1, z1, u2, z2, col, w });
  if (b.kind === 'truss') {
    const spans = Math.max(1, Math.ceil(len / 3)), H = 13;
    for (let k = 0; k < spans; k++) {
      const a = W0 + len * k / spans, c = W0 + len * (k + 1) / spans, n = Math.max(2, Math.round((c - a) * 2));
      for (const s of [-1, 1]) {
        seg(s, a, BR_Z + H, c, BR_Z + H, '#b8402a', 1.6); seg(s, a, BR_Z, a, BR_Z + H, '#b8402a', 1.4); seg(s, c, BR_Z, c, BR_Z + H, '#b8402a', 1.4);
        for (let q = 0; q < n; q++) seg(s, a + (c - a) * q / n, q % 2 ? BR_Z + H : BR_Z, a + (c - a) * (q + 1) / n, q % 2 ? BR_Z : BR_Z + H, '#a83a26', 1);
      }
      for (let q = 0; q <= n; q += 2) seg(0, a + (c - a) * q / n, BR_Z + H, a + (c - a) * q / n, BR_Z + H, '#8a2a1e', 0.8); // cross bars (drawn across)
      if (k > 0) piers.push({ u: a, w: 0.3, h: BR_Z - 3, col: '#7a7a74' });
    }
  } else if (b.kind === 'beam') {
    for (let u = W0 + 1; u < W1; u += 2) piers.push({ u, w: 0.16, h: BR_Z - 5, col: '#9a968c' });
  } else if (b.kind === 'cable') {
    const top = BR_Z + 34, ts = len >= 6 ? [W0 + len * 0.3, W0 + len * 0.7] : [W0 + len / 2];
    for (const t of ts) {
      for (const s of [-1, 1]) {
        boxes.push({ u: t, side: s, z0: 0, h: top, w: 0.12, col: '#e0e2e4', top: '#ffffff' });
        for (let k = 1; k <= 5; k++) for (const d of [-1, 1]) { const u = t + d * k * 0.32; if (u > W0 - 0.3 && u < W1 + 0.3) seg(s, t, top - 8 + k * 1.5, u, BR_Z, '#c8ccd0', 0.7); }
      }
    }
  } else if (b.kind === 'suspension') {
    const top = BR_Z + 34, t1 = len >= 5 ? W0 + 1.2 : W0 + len * 0.25, t2 = len >= 5 ? W1 - 1.2 : W0 + len * 0.75, U0 = b.u0, U1 = b.u1 + 1;
    const cz = u => u < t1 ? BR_Z + (top - BR_Z) * (u - U0) / (t1 - U0) : u > t2 ? BR_Z + (top - BR_Z) * (U1 - u) / (U1 - t2) : top - Math.min(26, (t2 - t1) * 4) * Math.sin((u - t1) / (t2 - t1) * Math.PI);
    for (const s of [-1, 1]) {
      for (let u = U0 + 0.5; u < U1 - 0.5; u += 0.1) seg(s, u, cz(u), u + 0.1, cz(u + 0.1), '#c8402a', 1.4);
      for (let u = t1 + 0.3; u < t2 - 0.1; u += 0.3) seg(s, u, cz(u), u, BR_Z, '#9a9aa0', 0.5);
      for (const t of [t1, t2]) boxes.push({ u: t, side: s, z0: 0, h: top + 1, w: 0.1, col: '#c8402a', top: '#e0583e' });
    }
    for (const t of [t1, t2]) for (const z of [top - 2, top - 14]) boxes.push({ u: t, side: 0, z0: z, h: 1.5, w: 0.08, across: 0.64, col: '#a8301e', top: '#c8402a' });
  }
  P = { key, segs, boxes, piers }; brCache.set(b.id, P); return P;
}
function drawBridgeDeck(b, u0, u1) { // the deck, its surface and (on the ramps) the bank under it, from u0 to u1
  const g = brGeo(b), B = BRIDGES[b.kind], col = B.deck, th = b.kind === 'beam' ? 5 : 3, w = 0.28, steps = 4;
  for (let k = 0; k < steps; k++) {
    const ua = u0 + (u1 - u0) * k / steps, ub = u0 + (u1 - u0) * (k + 1) / steps, za = bridgeZ(b, ua), zb = bridgeZ(b, ub);
    if (ua < g.W0 || ub > g.W1) brPoly([g.pt(ua, g.near * w, 0), g.pt(ub, g.near * w, 0), g.pt(ub, g.near * w, zb), g.pt(ua, g.near * w, za)], '#8a7a5a'); // the bank on a ramp
    brPoly([g.pt(ua, g.near * w, za), g.pt(ub, g.near * w, zb), g.pt(ub, g.near * w, Math.max(0, zb - th)), g.pt(ua, g.near * w, Math.max(0, za - th))], col);
    brPoly([g.pt(ua, -w, za), g.pt(ub, -w, zb), g.pt(ub, w, zb), g.pt(ua, w, za)], shade(col, 1.15));
    if (b.net === 'road') {
      brPoly([g.pt(ua, -0.24, za + 0.3), g.pt(ub, -0.24, zb + 0.3), g.pt(ub, 0.24, zb + 0.3), g.pt(ua, 0.24, za + 0.3)], '#4a4a4e');
      if (k % 2 === 0) brLine(g.pt(ua + 0.03, 0, za + 0.4), g.pt(ub - 0.03, 0, zb + 0.4), '#e8e8e0', 1);
    } else {
      for (let q = 0; q < 2; q++) { const u = ua + (ub - ua) * (q + 0.5) / 2, z = bridgeZ(b, u); brLine(g.pt(u, -0.17, z + 0.4), g.pt(u, 0.17, z + 0.4), '#6a4c30', 1.6); }
      for (const s of [-0.1, 0.1]) brLine(g.pt(ua, s, za + 1), g.pt(ub, s, zb + 1), '#d8d8d8', 0.8);
    }
  }
  if (b.kind === 'beam') for (const s of [-1, 1]) { const y = s * 0.27, za = bridgeZ(b, u0), zb = bridgeZ(b, u1); brLine(g.pt(u0, y, za + 2.5), g.pt(u1, y, zb + 2.5), '#9a9a9a', 0.9); for (let u = u0; u < u1; u += 0.25) brLine(g.pt(u, y, bridgeZ(b, u)), g.pt(u, y, bridgeZ(b, u) + 2.5), '#9a9a9a', 0.6); }
}
function drawBridgeSide(b, u0, u1, side) { // the steelwork on one side (or across the middle when side is 0) from u0 to u1
  const g = brGeo(b), P = brParts(b);
  for (const p of P.segs) {
    const m = (p.u1 + p.u2) / 2; if (m < u0 || m >= u1) continue;
    if (p.side === 0 ? side !== -1 : p.side * g.near !== side) continue; // bars across go with the far side
    if (p.side === 0) brLine(g.pt(p.u1, -0.27, p.z1), g.pt(p.u1, 0.27, p.z1), p.col, p.w);
    else brLine(g.pt(p.u1, p.side * 0.27, p.z1), g.pt(p.u2, p.side * 0.27, p.z2), p.col, p.w);
  }
  for (const q of P.boxes) {
    if (q.u < u0 || q.u >= u1) continue;
    if (q.side === 0 ? side !== -1 : q.side * g.near !== side) continue;
    const [x, y] = g.at(q.u, q.side * 0.32); isoBox(x, y, g.a, q.w, q.across || q.w, q.z0, q.h, q.col, q.top);
  }
}
function drawBridgePiers(b, u0, u1) {
  const g = brGeo(b); for (const p of brParts(b).piers) if (p.u >= u0 && p.u < u1) { const [x, y] = g.at(p.u, 0); isoBox(x, y, g.a, p.w, 0.5, 0, p.h, p.col, shade(p.col, 1.2)); }
}
function pushBridges(D, vis) {
  if (!G.bridges || !G.bridges.length) return;
  for (const b of G.bridges) {
    const g = brGeo(b);
    for (let u = b.u0; u <= b.u1; u++) {
      const [x, y] = g.at(u + 0.5, 0), p = iso(x, y); if (!vis(p)) continue;
      const d = depth(x, y);
      D.push({ d: d - 0.35, fn: () => { drawBridgePiers(b, u, u + 1); drawBridgeSide(b, u, u + 1, -1); drawBridgeDeck(b, u, u + 1); } });
      D.push({ d: d + 0.5, fn: () => drawBridgeSide(b, u, u + 1, 1) });
    }
  }
}
const brPushSignals = pushSignals;
pushSignals = function (D, vis) { brPushSignals(D, vis); try { pushBridges(D, vis); } catch (e) { gameError(e, 'drawing a bridge'); } };
