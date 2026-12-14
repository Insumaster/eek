'use strict';
// ===================== 🧵 lines: the line overlay, the 🗺️ metro-style line map and shared stop names =====================
// ---------- 🧵 the line map: every line in its own colour, to see what is joined to what ----------
let showLines = false, lineFocus = null;
const LINE_COLS = ['#ff4a3a', '#3a9aff', '#ffd23a', '#3ad07a', '#c86aff', '#ff8a2a', '#2ad0d0', '#ff5ab0', '#9ad03a', '#ffffff', '#8a6aff', '#d0a070'];
const stopXY = s => { const t = s.tiles; if (t && t.length) { let x = 0, y = 0; for (const i of t) { x += i % N + 0.5; y += ((i / N) | 0) + 0.5; } return [x / t.length, y / t.length]; } return [s.x + 0.5, s.y + 0.5]; };
// the same round of stops is one line, wherever a vehicle starts on it and whichever way round it goes
function lineCanon(o) {
  let best = null;
  for (const s of [o, [...o].reverse()]) for (let k = 0; k < s.length; k++) { const t = s.slice(k).concat(s.slice(0, k)).join(','); if (best === null || t < best) best = t; }
  return best;
}
function lineGroups() {
  const out = [], by = new Map();
  for (const v of G.vehicles) {
    if (v.own || !v.orders || v.orders.length < 2) continue;
    const raw = v.type + ':' + v.orders.join(','), key = v.type + ':' + lineCanon(v.orders); let g = by.get(key);
    if (g && !g.raws.includes(raw)) g.raws.push(raw);
    if (!g) { g = { key, raws: [raw], icon: VT[v.type].i, kind: v.type, stops: v.orders.map(stById).filter(Boolean).map(stopXY), names: v.orders.map(id => (stById(id) || {}).name || '?'), n: 0, profit: 0, first: v }; by.set(key, g); out.push(g); }
    g.n++; g.profit += v.profitThis;
  }
  for (const g of out) if (g.first) g.way = lineWay(g.first);
  if (G.mag) for (const t of G.mag.tr) { const ids = t.orders || [t.a, t.b], key = 'mag:' + ids.join(','); let g = by.get(key); if (!g) { g = { key, icon: '🚝', kind: 'mag', stops: ids.map(id => magStById(id)).filter(Boolean).map(s => [magMid(s) % N + 0.5, ((magMid(s) / N) | 0) + 0.5]), names: ids.map(id => (magStById(id) || {}).name || '?'), n: 0, profit: 0 }; by.set(key, g); out.push(g); } g.n++; g.profit += t.profitThis; }
  for (const L of lines()) {
    const a = hubOf(L.a), b = hubOf(L.b); if (!a || !b) continue;
    const g = { key: 'line:' + L.id, icon: LINE[L.kind].i, kind: L.kind, stops: [[a.x + 1, a.y + 1], [b.x + 1, b.y + 1]], names: [a.name, b.name], n: 1, profit: L.profitThis, L };
    if (L.kind === 'ship' && typeof waterWay === 'function' && !G.world && G.land) { const w = waterWay(a, b, typeof isSmallBoat === 'function' ? !isSmallBoat(lineModelKey(L)) : false); if (!w) g.noWay = true; else g.way = w.filter((_, k) => k % 3 === 0 || k === w.length - 1).map(i => [i % N + 0.5, ((i / N) | 0) + 0.5]); }
    out.push(g);
  }
  out.forEach((g, k) => g.col = LINE_COLS[k % LINE_COLS.length]);
  return out;
}
// The line on the map follows the real track or road from stop to stop (worked out now and then, not every frame).
const wayCache = new Map();
function lineWay(v) {
  const key = v.type + ':' + v.orders.join(',') + ':' + Math.floor(G.day / 15); if (wayCache.has(key)) return wayCache.get(key);
  const sts = v.orders.map(stById).filter(Boolean), net = VT[v.type].net, pts = [];
  for (let k = 0; k < sts.length; k++) {
    if (sts.length === 2 && k === 1) break; // A ⇄ B: one way is enough
    const a = sts[k], b = sts[(k + 1) % sts.length], from = (a.tiles || [idx(a.x, a.y)])[0];
    let path = null;
    try {
      if (net === 'rail') { rrDepth = 0; for (let h = 0; h < 4 && !path; h++) path = railRoute(from, h, b, false, null); }
      else path = bfs(from, idx(b.x, b.y), net);
    } catch (e) { path = null; }
    if (!path) { pts.push(stopXY(a), stopXY(b)); continue; }
    pts.push(stopXY(a)); path.forEach((t, j) => { if (j % 2 === 0 || j === path.length - 1) pts.push([t % N + 0.5, ((t / N) | 0) + 0.5]); });
  }
  if (wayCache.size > 400) wayCache.clear();
  wayCache.set(key, pts.length > 1 ? pts : null); return wayCache.get(key);
}
function drawLineMap() {
  const Gs = lineGroups(), served = new Set();
  for (const s of G.stations) if (!s.own && G.vehicles.some(v => !v.own && v.orders.includes(s.id))) for (const id of s.inds || []) served.add(id);
  for (const L of lines()) { served.add(L.a.id); served.add(L.b.id); }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const d of G.inds) { // industries: a gold ring when something serves them, a grey one when nothing does
    if (G.land && !owned(idx(d.x, d.y))) continue;
    const h = indSz(d) / 2, p = iso(d.x + h, d.y + h, 6); ctx.strokeStyle = served.has(d.id) ? '#ffd23a' : 'rgba(200,200,200,.5)'; ctx.lineWidth = served.has(d.id) ? 3 : 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * h, 13 * h, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const g of Gs) {
    const faded = lineFocus && lineFocus !== g.key, pts = g.way || g.stops.concat(g.stops.length > 2 ? [g.stops[0]] : []);
    ctx.globalAlpha = faded ? 0.18 : 0.9;
    const z = g.kind === 'mag' ? 26 : 8;
    ctx.setLineDash(g.noWay ? [7, 6] : []); // a boat line with no water all the way: dashed, it cannot sail
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = lineFocus === g.key ? 8 : 6; ctx.beginPath(); drawPts(pts, z, g.kind); ctx.stroke();
    ctx.strokeStyle = g.noWay ? '#e05040' : g.col; ctx.lineWidth = lineFocus === g.key ? 5 : 3.5; ctx.beginPath(); drawPts(pts, z, g.kind); ctx.stroke();
    ctx.setLineDash([]);
    for (const [x, y] of g.stops) { const p = iso(x, y, z); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = g.col; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
function drawPts(pts, z, kind) {
  pts.forEach(([x, y], k) => {
    const p = iso(x, y, z);
    if (!k) return ctx.moveTo(p.x, p.y);
    if (kind === 'plane' || kind === 'jet') { const [px, py] = pts[k - 1], q = iso(px, py, z), m = iso((x + px) / 2, (y + py) / 2, z + Math.hypot(x - px, y - py) * 6); ctx.quadraticCurveTo(m.x, m.y, p.x, p.y); } // a flight: an arc through the air
    else ctx.lineTo(p.x, p.y);
  });
}
const lineMapPush = pushSignals;
pushSignals = function (D, vis) { lineMapPush(D, vis); if (showLines) D.push({ d: 1e9, fn: drawLineMap }); };
function openLineList() {
  openPanel(() => {
    const Gs = lineGroups();
    return {
      html: `<h3>🧵 Your lines (${Gs.length})</h3><div class="row muted" style="font-size:12px">Every line in its own colour. 🟡 ring: an industry something serves · grey ring: nothing serves it yet. Tap a line to find it.</div>
      <div class="list">${Gs.map(g => `<button data-a="go" data-v="${esc(g.key)}" style="display:flex;justify-content:space-between;gap:6px;align-items:center${lineFocus === g.key ? ';outline:2px solid #ffd23a' : ''}"><span><b style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${g.col};vertical-align:middle;margin-right:4px"></b>${g.icon} ${esc(g.names.join(' → '))}${g.n > 1 ? ` <small class="muted">×${g.n}</small>` : ''}</span><span class="${g.profit >= 0 ? 'pos' : 'neg'}">${fmt(Math.round(g.profit))}</span></button>`).join('') || '<div class="row muted">No lines yet.</div>'}</div>
      <div class="row grid"><button class="chip" data-a="all">Show all</button><button class="chip" data-a="off">🧵 Hide the lines</button></div>`,
      h: {
        go: k => { const g = lineGroups().find(q => q.key === k); if (!g) return; lineFocus = k; const [x, y] = g.stops[0]; centerOn(Math.floor(x), Math.floor(y)); },
        all: () => { lineFocus = null; },
        off: () => { showLines = false; lineFocus = null; el('lineBtn').classList.remove('on'); closePanel(); },
      },
    };
  }, true);
}
(function lineButton() {
  const b = document.createElement('button'); b.id = 'lineBtn'; b.title = 'Show your lines'; b.textContent = '🧵';
  const rot = document.getElementById('rot'); rot.insertBefore(b, rot.firstChild);
  b.onclick = () => { showLines = !showLines; lineFocus = null; b.classList.toggle('on', showLines); if (showLines) openLineList(); else closePanel(); };
})();

// ---------- 🗺️ the line map (HQ → Line map): your trains, buses and trams drawn like a metro map ----------
// Lines run only straight or at 45°, each in its own colour; stations where lines meet get a big ring,
// and stops with the same name close to each other are drawn as one station.
for (const k of ['lineNames']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);
const tmFreight = g => g.kind === 'tag' && g.first && g.first.cargo !== 'pass';
const TM_TABS = [
  { n: 'Buses', i: '🚌', f: g => g.kind === 'buss' },
  { n: 'Trams', i: '🚋', f: g => g.kind === 'sparv' },
  { n: 'Passenger trains', i: '🚆', f: g => (g.kind === 'tag' && !tmFreight(g)) || g.kind === 'mag' },
  { n: 'Freight trains', i: '🚂', f: tmFreight },
  { n: 'Trucks', i: '🚚', f: g => g.kind === 'lastbil' || g.kind === 'langtradare' },
  { n: 'Boats', i: '🚢', f: g => g.kind === 'ship' },
  { n: 'Planes', i: '✈️', f: g => g.kind === 'plane' || g.kind === 'jet' },
];
const TM_COLS = ['#f7861e', '#38aef0', '#fcc72c', '#3ee6e6', '#cf82d8', '#4ed23e', '#f24848', '#2a5fc0', '#9a6a3a', '#e85aa8', '#808080', '#1f9a6a'];
// which kinds the map shows: tap them on and off (all are on to start with)
let tmSel = null, tmTab = 0, tmFocus = null, tmZoom = 1, tmCache = null;
function tmLineInfo(g) {
  const A = G.lineNames || (G.lineNames = {}); let e = A[g.key];
  if (!e && g.raws) { const r = g.raws.find(k => A[k]); if (r) e = A[g.key] = A[r]; } // a line named before keeps its name and colour
  if (!e) {
    const f = g.kind === 'tag' || g.kind === 'mag' ? 't' : g.kind === 'sparv' ? 'r' : g.kind === 'lastbil' || g.kind === 'langtradare' ? 'k' : g.kind === 'ship' ? 's' : g.kind === 'plane' || g.kind === 'jet' ? 'p' : 'b', n = Object.values(A).filter(q => q.f === f).length;
    e = A[g.key] = { f, name: f === 't' ? 'Line ' + (n < 26 ? String.fromCharCode(65 + n) : n + 1) : f === 'r' ? 'Tram ' + (n + 1) : f === 'k' ? 'Truck route ' + (n + 1) : f === 's' ? 'Sea line ' + (n + 1) : f === 'p' ? 'Flight ' + (n + 1) : 'Line ' + (n + 1), c: Object.keys(A).length % TM_COLS.length };
  }
  return e;
}
const tmOn = i => !tmSel || tmSel.includes(i);
function tmData() {
  const tab = { f: g => TM_TABS.some((t, i) => tmOn(i) && t.f(g)) }, nodes = [], Ls = [];
  for (const g of lineGroups()) {
    if (!tab.f(g)) continue;
    const e = tmLineInfo(g), ids = g.first ? g.first.orders.filter(id => stById(id)) : null, seq = [];
    g.stops.forEach(([x, y], k) => {
      const name = g.names[k], sid = ids ? ids[k] : 'm' + name;
      let j = nodes.findIndex(q => q.name === name && Math.hypot(q.x - x, q.y - y) < 10);
      if (j < 0) { j = nodes.length; nodes.push({ name, x, y, sids: [sid], lines: new Set(), ends: 0 }); }
      else if (!nodes[j].sids.includes(sid)) { const q = nodes[j], c = q.sids.length; q.x = (q.x * c + x) / (c + 1); q.y = (q.y * c + y) / (c + 1); q.sids.push(sid); }
      if (seq[seq.length - 1] !== j) seq.push(j);
    });
    if (seq.length > 2 && seq[0] === seq[seq.length - 1]) seq.pop();
    if (seq.length >= 2) Ls.push({ g, e, seq });
  }
  Ls.forEach((L, i) => { for (const j of L.seq) nodes[j].lines.add(i); nodes[L.seq[0]].ends++; nodes[L.seq[L.seq.length - 1]].ends++; });
  return { nodes, lines: Ls };
}
// from a to b with straight and 45° pieces only: straight, then the diagonal, then straight again
function tmPath(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), d = Math.min(ax, ay), sx = Math.sign(dx), sy = Math.sign(dy), P = [a];
  if (ax >= ay) { const s = (ax - d) / 2; P.push([a[0] + sx * s, a[1]], [a[0] + sx * (s + d), b[1]]); }
  else { const s = (ay - d) / 2; P.push([a[0], a[1] + sy * s], [b[0], a[1] + sy * (s + d)]); }
  P.push(b); return P.filter((p, i) => i === 0 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.5);
}
// fewer points: drop those within tol of the line between their neighbours (Douglas–Peucker)
function tmSimplify(P, tol) {
  if (P.length < 3) return P;
  const [a, b] = [P[0], P[P.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0, at = 0; for (let k = 1; k < P.length - 1; k++) { const p = P[k], dd = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L; if (dd > far) { far = dd; at = k; } }
  return far < tol ? [a, b] : tmSimplify(P.slice(0, at + 1), tol).concat(tmSimplify(P.slice(at), tol).slice(1));
}
function tmOffset(P, o) {
  if (!o) return P;
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  return P.map((p, i) => {
    const n1 = i > 0 ? nrm(P[i - 1], p) : null, n2 = i < P.length - 1 ? nrm(p, P[i + 1]) : null;
    let n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2); const l = Math.hypot(n[0], n[1]) || 1; n = [n[0] / l, n[1] / l];
    const dot = n1 ? n[0] * n1[0] + n[1] * n1[1] : 1; return [p[0] + n[0] * o / Math.max(0.5, dot), p[1] + n[1] * o / Math.max(0.5, dot)];
  });
}
function tmStroke(c, P, r) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) c.arcTo(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], r); c.lineTo(P[P.length - 1][0], P[P.length - 1][1]); c.stroke(); }
function tmDraw() {
  const cv = el('tmCv'), wrap = el('tmWrap'); if (!cv || !wrap || !tmCache) return;
  const { nodes, lines: Ls } = tmCache, W = Math.round((wrap.clientWidth || 360) * tmZoom), dpr = window.devicePixelRatio || 1;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const n of nodes) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y); }
  for (const L of Ls) if (L.g.kind === 'ship' && L.g.way) for (const [x, y] of L.g.way) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } // boats: room for the way over the water
  if (!nodes.length) { x0 = y0 = 0; x1 = y1 = 1; }
  x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
  const H = Math.round(W * Math.max(0.7, Math.min(1.5, (y1 - y0) / (x1 - x0))));
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#f6f3ea'; c.fillRect(0, 0, W, H);
  const pad = 48, sc = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
  const font = getComputedStyle(document.body).fontFamily;
  // the water: sea and rivers as soft light blue
  const wc = 7, cells = new Set(), cw = Math.ceil(W / wc), ch = Math.ceil(H / wc);
  for (let b = 0; b < ch; b++) for (let a = 0; a < cw; a++) { const ix = Math.floor(x0 + (a * wc + wc / 2 - ox) / sc), iy = Math.floor(y0 + (b * wc + wc / 2 - oy) / sc); if (inb(ix, iy) && G.terrain[idx(ix, iy)] === 1) cells.add(b * cw + a); }
  c.fillStyle = '#a6e2f8'; for (const k of cells) { c.beginPath(); c.arc((k % cw) * wc + wc / 2, ((k / cw) | 0) * wc + wc / 2, wc * 0.8, 0, 7); c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!nodes.length) { c.fillStyle = '#555'; c.font = `15px ${font}`; c.fillText(t(tmSel && !tmSel.length ? 'Tap a kind above to show its lines' : 'No lines here yet – buy a vehicle and give it stops'), W / 2, H / 2); return; }
  // the stations on a grid, so the lines come out straight
  const cell = Math.max(22, Math.min(46, W / 15)), taken = new Set();
  for (const n of [...nodes].sort((a, b) => b.lines.size - a.lines.size)) {
    const px = ox + (n.x - x0) * sc, py = oy + (n.y - y0) * sc, gx = Math.round(px / cell), gy = Math.round(py / cell); let best = null;
    for (let r = 0; r < 8 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || taken.has((gx + dx) + ',' + (gy + dy))) continue;
      const d = Math.hypot(gx + dx - px / cell, gy + dy - py / cell); if (!best || d < best.d) best = { d, gx: gx + dx, gy: gy + dy };
    }
    best = best || { gx, gy }; taken.add(best.gx + ',' + best.gy);
    n.px = Math.max(pad / 2, Math.min(W - pad / 2, best.gx * cell)); n.py = Math.max(pad / 2, Math.min(H - pad / 2, best.gy * cell));
  }
  const edges = new Map(), lw = 5 * Math.min(1.4, Math.sqrt(tmZoom));
  Ls.forEach((L, i) => { for (let k = 1; k < L.seq.length; k++) { const a = Math.min(L.seq[k - 1], L.seq[k]), b = Math.max(L.seq[k - 1], L.seq[k]), key = a + '-' + b; const E = edges.get(key) || []; if (!E.includes(i)) E.push(i); edges.set(key, E); } });
  const ticks = [], linePts = [];
  const order = Ls.map((L, i) => i).sort((a, b) => (Ls[a].g.key === tmFocus) - (Ls[b].g.key === tmFocus));
  c.lineCap = 'round'; c.lineJoin = 'round';
  // boats sharing water go side by side
  const shipIs = Ls.map((L, i) => i).filter(i => Ls[i].g.kind === 'ship' && Ls[i].g.way), shipCells = new Map(shipIs.map(i => [i, new Set(Ls[i].g.way.map(([x, y]) => Math.round(x / 3) + ',' + Math.round(y / 3)))]));
  const shipOff = new Map(shipIs.map(i => { const grp = shipIs.filter(j => j === i || [...shipCells.get(j)].some(k => shipCells.get(i).has(k))); return [i, (grp.indexOf(i) - (grp.length - 1) / 2) * lw * 1.4]; })); // a little gap between them
  // every other line: its straight pieces. Where pieces of different lines run along the same stretch (also
  // when they go to different stations) they lie side by side, thinner when many, so they fit into a station
  const fit = 2 * 7 * Math.min(1.3, Math.sqrt(tmZoom)) * 0.8, raw = new Map(), pcs = [];
  Ls.forEach((L, i) => { if (L.g.kind === 'ship') return; for (let k = 1; k < L.seq.length; k++) {
    const A = nodes[L.seq[k - 1]], B = nodes[L.seq[k]], P = tmPath([A.px, A.py], [B.px, B.py]), list = [];
    for (let q = 1; q < P.length; q++) { const a = P[q - 1], b = P[q], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (u[0] < -1e-6 || (Math.abs(u[0]) < 1e-6 && u[1] < 0)) u = [-u[0], -u[1]]; const p = { i, a, b, u, n: [-u[1], u[0]] }; list.push(p); pcs.push(p); }
    raw.set(i + ':' + k, list);
  } });
  const along = (p, q) => Math.abs(p.u[0] * q.u[1] - p.u[1] * q.u[0]) < 0.02 && Math.abs((q.a[0] - p.a[0]) * p.n[0] + (q.a[1] - p.a[1]) * p.n[1]) < 1.5 && (() => { const pr = v => (v[0] - p.a[0]) * p.u[0] + (v[1] - p.a[1]) * p.u[1], p0 = Math.min(0, pr(p.b)), p1 = Math.max(0, pr(p.b)), q0 = Math.min(pr(q.a), pr(q.b)), q1 = Math.max(pr(q.a), pr(q.b)); return Math.min(p1, q1) - Math.max(p0, q0) > 3; })();
  for (const p of pcs) { const S = [...new Set(pcs.filter(q => q.i === p.i || (q.i !== p.i && along(p, q))).map(q => q.i))].sort((x, y) => x - y); p.w = Math.min(lw, fit / (S.length * 1.2)); p.o = (S.indexOf(p.i) - (S.length - 1) / 2) * p.w * 1.2; }
  const hit2 = (a1, a2, b1, b2) => { const d1 = [a2[0] - a1[0], a2[1] - a1[1]], d2 = [b2[0] - b1[0], b2[1] - b1[1]], den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-6) return null; const t = ((b1[0] - a1[0]) * d2[1] - (b1[1] - a1[1]) * d2[0]) / den; return [a1[0] + d1[0] * t, a1[1] + d1[1] * t]; };
  const offSegs = list => { // the pieces moved sideways, joined where they turn: [from, to, width]
    const S = list.map(p => [[p.a[0] + p.n[0] * p.o, p.a[1] + p.n[1] * p.o], [p.b[0] + p.n[0] * p.o, p.b[1] + p.n[1] * p.o], p.w]), out = [];
    for (let k = 0; k < S.length; k++) { if (k > 0) { const j = hit2(S[k - 1][0], S[k - 1][1], S[k][0], S[k][1]); if (j) { out[out.length - 1][1] = j; S[k][0] = j; } else out.push([S[k - 1][1], S[k][0], Math.min(S[k - 1][2], S[k][2])]); } out.push(S[k]); }
    return out;
  };
  for (const i of order) {
    const L = Ls[i]; c.globalAlpha = tmFocus && tmFocus !== L.g.key ? 0.15 : 1; c.strokeStyle = TM_COLS[L.e.c % TM_COLS.length]; c.lineWidth = lw;
    if (L.g.kind !== 'ship') {
      c.setLineDash(L.g.kind === 'plane' || L.g.kind === 'jet' ? [0.01, lw * 1.7] : []); // planes: a dotted line (round caps make the dots)
      for (let k = 1; k < L.seq.length; k++) for (const [p, q, w] of offSegs(raw.get(i + ':' + k))) {
        c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
        const s = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4)); for (let t = 0; t <= s; t++) linePts.push([p[0] + (q[0] - p[0]) * t / s, p[1] + (q[1] - p[1]) * t / s]); // keep the names off the lines
      }
      continue;
    }
    c.setLineDash(L.g.kind === 'ship' ? [lw * 1.6, lw * 1.2] : L.g.kind === 'plane' || L.g.kind === 'jet' ? [0.01, lw * 1.7] : []); // boats: a dashed line, planes: a dotted line (round caps make the dots)
    for (let k = 1; k < L.seq.length; k++) {
      // lines on the same stretch lie side by side with a small gap; with many they get thinner, so together
      // they are never wider than the station they run into
      const a = Math.min(L.seq[k - 1], L.seq[k]), b = Math.max(L.seq[k - 1], L.seq[k]), E = edges.get(a + '-' + b);
      const wE = Math.min(lw, (2 * 7 * Math.min(1.3, Math.sqrt(tmZoom)) * 0.8) / (E.length * 1.2)), o = (E.indexOf(i) - (E.length - 1) / 2) * wE * 1.2;
      c.lineWidth = L.g.kind === 'ship' ? lw : wE;
      let P;
      if (L.g.kind === 'ship' && L.g.way && L.g.way.length > 1 && L.seq.length === 2) { // a boat goes along its real way over the water
        let w = L.g.way.map(([x, y]) => [ox + (x - x0) * sc, oy + (y - y0) * sc]);
        const A = [nodes[a].px, nodes[a].py], B = [nodes[b].px, nodes[b].py], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d(w[0], A) + d(w[w.length - 1], B) > d(w[0], B) + d(w[w.length - 1], A)) w = w.reverse();
        // straight like a metro map: keep only the big turns, put them on a half-cell grid (so lines on the same
        // water share corners), and join them with straight and 45° pieces
        // bend the whole way a little so it starts and ends right at the stations (they sit on a grid): no spikes
        // at the ends, and the line looks the same on the small and the big map
        const cum = [0]; for (let k = 1; k < w.length; k++) cum.push(cum[k - 1] + d(w[k], w[k - 1]));
        const tot = cum[cum.length - 1] || 1, dA = [A[0] - w[0][0], A[1] - w[0][1]], dB = [B[0] - w[w.length - 1][0], B[1] - w[w.length - 1][1]];
        w = w.map((p, k) => { const t = cum[k] / tot; return [p[0] + dA[0] * (1 - t) + dB[0] * t, p[1] + dA[1] * (1 - t) + dB[1] * t]; });
        const keep = tmSimplify(w, cell * 0.45), g2 = cell / 2;
        const pts = keep.map((p, k) => k === 0 || k === keep.length - 1 ? p : [Math.round(p[0] / g2) * g2, Math.round(p[1] / g2) * g2]);
        let Q = [pts[0]]; for (let k = 1; k < pts.length; k++) Q = Q.concat(tmPath(pts[k - 1], pts[k]).slice(1));
        Q = Q.filter((p, k) => k === 0 || d(p, Q[k - 1]) > 1);
        P = tmOffset(Q, shipOff.has(i) ? shipOff.get(i) : o); tmStroke(c, P, 8);
      } else { P = tmOffset(tmPath([nodes[a].px, nodes[a].py], [nodes[b].px, nodes[b].py]), o); tmStroke(c, P, 12); }
      for (let q = 1; q < P.length; q++) { const [x1, y1] = P[q - 1], [x2, y2] = P[q], s = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 4)); for (let t = 0; t <= s; t++) linePts.push([x1 + (x2 - x1) * t / s, y1 + (y2 - y1) * t / s]); } // for the names: keep them off the lines
      if (k === 1 || true) for (const [j, p0, p1] of [[a, P[0], P[1]], [b, P[P.length - 1], P[P.length - 2]]]) if (!ticks[j]) ticks[j] = { col: c.strokeStyle, x: p0[0], y: p0[1], dx: p1[0] - p0[0], dy: p1[1] - p0[1], a: c.globalAlpha };
    }
  }
  c.globalAlpha = 1; c.setLineDash([]);
  // stations: a small ring, and a square where lines meet (you can change there). A bus or tram stop is a
  // square only where you can change to a train: a train station close by
  const road = n => [...n.lines].every(i => ['buss', 'sparv'].includes(Ls[i].g.kind));
  const nearRail = n => n.rail != null ? n.rail : (n.rail = G.stations.some(s => s.net === 'rail' && (([x, y]) => Math.hypot(x - n.x, y - n.y) < 4)(stopXY(s))));
  const big = n => road(n) ? nearRail(n) : n.lines.size > 1 || n.sids.length > 1, R = n => (big(n) ? 7 : 5) * Math.min(1.3, Math.sqrt(tmZoom));
  nodes.forEach(n => {
    const r = R(n); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 2.5; c.beginPath();
    if (big(n)) { if (c.roundRect) c.roundRect(n.px - r, n.py - r, r * 2, r * 2, 2); else c.rect(n.px - r, n.py - r, r * 2, r * 2); } else c.arc(n.px, n.py, r, 0, 7);
    c.fill(); c.stroke();
  });
  // names, put where they do not cover each other
  const boxes = nodes.map(n => [n.px - R(n) - 2, n.py - R(n) - 2, n.px + R(n) + 2, n.py + R(n) + 2]), fs = 11 * Math.min(1.35, tmZoom);
  const lm = lw / 2 + 1, onLine = b => linePts.some(([x, y]) => x > b[0] - lm && x < b[2] + lm && y > b[1] - lm && y < b[3] + lm);
  const hit = (b) => boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) || b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2;
  const short = s => s.replace(/\bCentral\b/g, 'C.').replace(/\bStation\b/g, 'St.').replace(/\bTerminal\b/g, 'T.').replace(/\bJunction\b/g, 'Jct.').replace(/\bHarbour\b/g, 'Hbr.').replace(/\bAirport\b/g, 'Apt.').replace(/\bFreight\b/g, 'Fr.');
  nodes.forEach(n => {
    const r = Math.max(5, R(n)); c.font = `bold ${fs}px ${font}`; // every name in the same bold type
    const st0 = typeof stationShortName === 'function' ? n.sids.filter(s => typeof s === 'number').map(stById).find(Boolean) : null;
    const name = short(st0 ? stationShortName(st0) : n.name), w = c.measureText(name).width, h = fs + 2; // at an industry: "Rimini Apples"
    // above or below the station first, then to the side, further out if need be – never on a line
    const opts = [];
    for (const g of [3, 10, 18]) opts.push([n.px - w / 2, n.py - r - g - h], [n.px - w / 2, n.py + r + g], [n.px + r + g, n.py - r - h], [n.px + r + g, n.py + r], [n.px - r - g - w, n.py - r - h], [n.px - r - g - w, n.py + r], [n.px + r + g + 1, n.py - h / 2], [n.px - r - g - 1 - w, n.py - h / 2]);
    // the best free spot: never outside the map, rather not on a line, rather not on another name
    const out = b => b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2, names = b => boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const cost = ([x, y], k) => { const b = [x, y, x + w, y + h]; return (out(b) ? 1000 : 0) + (onLine(b) ? 100 : 0) + (names(b) ? 10 : 0) + k * 0.01; };
    let at = opts.map((o, k) => [o, cost(o, k)]).sort((a, b) => a[1] - b[1])[0][0];
    at = [Math.max(2, Math.min(W - 2 - w, at[0])), Math.max(2, Math.min(H - 2 - h, at[1]))]; boxes.push([at[0], at[1], at[0] + w, at[1] + h]);
    c.textAlign = 'left'; c.textBaseline = 'top'; c.globalAlpha = tmFocus && ![...n.lines].some(i => Ls[i].g.key === tmFocus) ? 0.3 : 1;
    c.lineWidth = 3; c.strokeStyle = 'rgba(246,243,234,.9)'; c.strokeText(name, at[0], at[1]); c.fillStyle = '#151515'; c.fillText(name, at[0], at[1]); c.globalAlpha = 1;
  });
  cv.onclick = e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const n = nodes.filter(n => Math.hypot(n.px - x, n.py - y) < 20).sort((p, q) => Math.hypot(p.px - x, p.py - y) - Math.hypot(q.px - x, q.py - y))[0]; if (!n) return;
    const st = n.sids.filter(s => typeof s === 'number').map(stById).find(Boolean); if (!st) return;
    closePageAll(); centerOn(st.x, st.y); openStation(st);
  };
}
let tmSaveMsg = "";
// 📥 the line map as it is now (the tab, the picked line, the size) as a JPG with a title and the lines' names
function tmSaveJpg() {
  const cv = el('tmCv'); if (!cv || !tmCache) return;
  const Ls = tmCache.lines.filter(L => !tmFocus || L.g.key === tmFocus), W = cv.width, s = W / 400, font = getComputedStyle(document.body).fontFamily;
  // the legend: each kind you picked that has lines, with its lines under it (kinds with no lines are left out)
  const groups = TM_TABS.map((t, i) => ({ t, ls: tmOn(i) ? Ls.filter(L => t.f(L.g)) : [] })).filter(q => q.ls.length);
  const per = Math.max(1, Math.floor((W - 24 * s) / (130 * s))), rowH = 22 * s, headH = 24 * s;
  const legH = groups.reduce((h, q) => h + headH + Math.ceil(q.ls.length / per) * rowH + 6 * s, 0), top = 56 * s + legH + 6 * s, foot = 24 * s;
  const out = document.createElement('canvas'); out.width = W; out.height = cv.height + top + foot; const g = out.getContext('2d');
  g.fillStyle = '#14211a'; g.fillRect(0, 0, W, out.height);
  g.fillStyle = '#ffd84a'; g.font = `bold ${20 * s}px ${font}`; g.textBaseline = 'top'; g.fillText('🗺️ ' + (G.company || t('Line map')), 12 * s, 10 * s);
  g.fillStyle = '#cfd8d0'; g.font = `${13 * s}px ${font}`; g.fillText(t('Line map') + ' · ' + ((el('date') || {}).textContent || ''), 12 * s, 36 * s);
  let y = 56 * s;
  for (const q of groups) {
    g.fillStyle = '#ffd84a'; g.font = `bold ${14 * s}px ${font}`; g.fillText(`${q.t.i} ${t(q.t.n)}`, 12 * s, y + 2 * s); y += headH;
    q.ls.forEach((L, k) => { const x = 24 * s + (k % per) * 130 * s, yy = y + Math.floor(k / per) * rowH; g.fillStyle = TM_COLS[L.e.c % TM_COLS.length]; g.fillRect(x, yy + 5 * s, 22 * s, 7 * s); g.fillStyle = '#fff'; g.font = `bold ${12 * s}px ${font}`; g.fillText(L.e.name, x + 28 * s, yy + 2 * s); });
    y += Math.ceil(q.ls.length / per) * rowH + 6 * s;
  }
  const tab = { n: groups.length === TM_TABS.length || !tmSel ? 'All lines' : groups.map(q => q.t.n).join(' ') };
  g.drawImage(cv, 0, top);
  g.fillStyle = '#8a9a8e'; g.font = `${11 * s}px ${font}`; g.fillText('Pixel Transport Company · PIXEL GAMES by EEK', 12 * s, top + cv.height + 6 * s);
  const url = out.toDataURL('image/jpeg', 0.92), name = (() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`; })() + '-' + ('Line map ' + (G.company || '') + ' ' + tab.n).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.jpg'; // the real date and time first: sorted by time, never saved over
  let msg;
  if (window.AndroidApp && AndroidApp.saveImage) { const err = AndroidApp.saveImage(url.split(',')[1], name); msg = err ? '⚠️ Could not save the picture: ' + err : '✅ Saved in your Pictures, in the folder Pixel Transport Company'; }
  else { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); msg = '✅ The line map is downloaded as a JPG'; }
  tmSaveMsg = msg; clearTimeout(tmSaveJpg.h); tmSaveJpg.h = setTimeout(() => { tmSaveMsg = ''; if (!el('pg').classList.contains('hide') && el('tmCv')) drawPage(); }, 6000); // shown on the page, right under the button
  toast(msg, 4000);
}
function openTransitMap() {
  openPage('🗺️ Line map', () => {
    tmCache = tmData(); setTimeout(tmDraw, 0);
    const Ls = tmCache.lines, col = L => TM_COLS[L.e.c % TM_COLS.length], sw = L => `<span style="display:inline-block;width:24px;height:8px;border-radius:4px;background:${col(L)};flex-shrink:0"></span>`;
    return {
      html: `<div class="row grid">${TM_TABS.map((t, i) => `<button class="chip ${tmOn(i) ? 'on' : ''}" data-a="tab" data-v="${i}">${t.i} ${t.n}</button>`).join('')}</div>
      <div class="row muted" style="font-size:12px">Tap the kinds on and off – show just the ones you want.</div>
      ${Ls.length ? `<div class="row" style="display:flex;flex-wrap:wrap;gap:6px">${Ls.map((L, i) => `<button class="chip ${tmFocus === L.g.key ? 'on' : ''}" data-a="foc" data-v="${i}" style="display:inline-flex;gap:6px;align-items:center">${sw(L)}${esc(L.e.name)}</button>`).join('')}</div>
      <div class="row muted" style="font-size:12px">Tap a line to pick it out, a station to go there.</div>` : ''}
      <div id="tmWrap" style="flex-shrink:0;overflow:auto;border:3px solid #111;border-radius:6px;background:#f6f3ea;margin:6px 0"><canvas id="tmCv" style="display:block"></canvas></div>
      <div class="row">${[[1, 'Small'], [2, 'Medium'], [3, 'Large']].map(([z, n]) => `<button class="chip ${tmZoom === z ? 'on' : ''}" data-a="zoom" data-v="${z}">🔍 ${n}</button>`).join(' ')} <button class="chip" data-a="jpg">📥 Save as JPG</button></div>${tmSaveMsg ? `<div class="row" style="font-size:13px;color:#9fe07a">${tmSaveMsg}</div>` : ""}
      ${Ls.map((L, i) => `<div class="box"><div class="row" style="display:flex;gap:8px;align-items:center">${sw(L)}<b>${L.g.icon} ${esc(L.e.name)}</b> <span class="muted">· ${L.g.n} ${L.g.n === 1 ? 'vehicle' : 'vehicles'}</span></div>
        <div class="row muted" style="font-size:13px">${L.seq.map(j => esc(tmCache.nodes[j].name)).join(' → ')}</div>
        <div class="row"><button class="chip" data-a="ren" data-v="${i}">✏️ Rename</button> <button class="chip" data-a="col" data-v="${i}">🎨 Colour</button></div></div>`).join('')}`,
      h: {
        tab: v => { const all = TM_TABS.map((_, i) => i); let S = tmSel || all; S = S.includes(+v) ? S.filter(i => i !== +v) : S.concat(+v).sort((a, b) => a - b); tmSel = S.length === all.length ? null : S; tmFocus = null; }, jpg: () => tmSaveJpg(),
        foc: v => { const L = tmCache.lines[+v]; if (L) tmFocus = tmFocus === L.g.key ? null : L.g.key; },
        zoom: v => { tmZoom = +v; }, // three sizes: small, medium and large
        col: v => { const L = tmCache.lines[+v]; if (L) L.e.c = (L.e.c + 1) % TM_COLS.length; },
        ren: v => {
          const L = tmCache.lines[+v]; if (!L) return; const e = L.e, ends = [tmCache.nodes[L.seq[0]].name, tmCache.nodes[L.seq[L.seq.length - 1]].name];
          askName({ get name() { return e.name; }, set name(s) { e.name = s; setTimeout(drawPage, 0); } }, 'Name the line',
            () => [ends[0] + ' Line', ends[1] + ' Express', 'Coast Line', 'Valley Line', 'Circle Line', 'Red Line', 'Blue Line', 'Green Line']);
        },
      },
    };
  });
}

// ---------- 🔗 a new stop close to another one: give it the same name? (close = 4 tiles or less) ----------
const STOP_NEAR = 4;
function nearStops(st) {
  const T = s => (s.tiles && s.tiles.length ? s.tiles : [idx(s.x, s.y)]).map(i => [i % N, (i / N) | 0]), mine = T(st);
  const dist = s => Math.min(...T(s).map(([x, y]) => Math.min(...mine.map(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y))))));
  return G.stations.filter(s => s !== st && s.name !== st.name && dist(s) <= STOP_NEAR).sort((p, q) => dist(p) - dist(q));
}
const askStationNameBase = askStationName;
askStationName = function (st) {
  const fresh = !st._named && G.stations[G.stations.length - 1] === st; st._named = true;
  const near = fresh ? nearStops(st) : []; if (!near.length) return askStationNameBase(st);
  const own = st.name, names = [...new Set(near.map(s => s.name))], s0 = near[0], what = s0.net === 'rail' ? '🚉 station' : s0.net === 'tram' ? '🚋 stop' : s0.kind === 'goods' ? '🏗️ goods yard' : '🚏 stop';
  askName(st, `Same name as the ${what} ${s0.name} close by?`, () => [...names, own, ...nameIdeas(st).filter(n => n !== own && !names.includes(n))]);
  $('#nmInput').value = s0.name;
};

// ---------- 🧵 the station panel: the lines that stop here (in all parts of a connected station) ----------
// Tap a line: it is picked out on the map in its own colour, with its stops and vehicles in the panel.
let stLine = null; // { key, col, was } while a line from a station panel is shown on the map
const stLineSw = e => `<b style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${TM_COLS[e.c % TM_COLS.length]};vertical-align:middle;margin-right:5px"></b>`;
function stIds(s) { const h = stHub(s); return new Set(h ? h.m.map(q => q.id) : [s.id]); }
function stLines(ids) {
  const by = new Map();
  for (const v of G.vehicles) {
    if (v.own || !v.orders || v.orders.length < 2 || (ids && !v.orders.some(o => ids.has(o)))) continue;
    const raw = v.type + ':' + v.orders.join(','), key = v.type + ':' + lineCanon(v.orders);
    let g = by.get(key); if (!g) by.set(key, g = { key, raws: [], icon: VT[v.type].i, kind: v.type, vs: [], profit: 0, orders: v.orders });
    if (!g.raws.includes(raw)) g.raws.push(raw);
    g.vs.push(v); g.profit += v.profitThis;
  }
  return [...by.values()];
}
function stLinesRow(s) {
  const ids = stIds(s), L = stLines(ids), inL = new Set(L.flatMap(g => g.vs)), rest = G.vehicles.filter(v => v.orders.includes(s.id) && !inL.has(v));
  const row = g => {
    const e = tmLineInfo(g), to = [...new Set(g.orders.filter(o => !ids.has(o)).map(o => (stById(o) || {}).name).filter(Boolean))];
    return `<button data-a="line" data-v="${esc(g.key)}" style="display:flex;justify-content:space-between;gap:6px;align-items:center;text-align:left"><span>${stLineSw(e)}${g.icon} <b>${esc(e.name)}</b> <small class="muted">×${g.vs.length}</small>${to.length ? `<br><small class="muted">→ ${esc(to.slice(0, 3).join(', '))}${to.length > 3 ? ' +' + (to.length - 3) : ''}</small>` : ''}</span><span class="${g.profit >= 0 ? 'pos' : 'neg'}">${fmt(g.profit)}</span></button>`;
  };
  return `<div class="row">🧵 <b>${t('Lines that stop here: {n}', { n: L.length })}</b>${L.length ? ` <small class="muted">· ${t('Profit this year')}</small>` : ''}</div>${L.length ? `<div class="list">${L.map(row).join('')}</div>` : ''}`
    + (rest.length ? `<div class="row"><b>${t('Other vehicles: {n}', { n: rest.length })}</b> ${rest.map(v => `<button class="chip" data-a="v" data-v="${v.id}">${VT[v.type].i} ${esc(v.name)}</button>`).join('')}</div>` : '');
}
function stLineOff() { if (!stLine) return; showLines = showLines && stLine.was; lineFocus = null; stLine = null; }
const stLinePanel = openPanel;
openPanel = function (fn, live) { stLineOff(); return stLinePanel(fn, live); };
const stLineClose = closePanel;
closePanel = function () { stLineOff(); return stLineClose(); };
const stLineGroups = lineGroups; // the picked line has the same colour on the map as in the panel
lineGroups = function () { const L = stLineGroups(); if (stLine) for (const g of L) if (g.key === stLine.key) g.col = stLine.col; return L; };
function openStLine(key, st) {
  const find = () => stLines(null).find(g => g.key === key);
  if (!find()) return;
  selSt = null; selVeh = null;
  openPanel(() => {
    const g = find(); if (!g) return null;
    const e = tmLineInfo(g), stops = [...new Set(g.orders)].map(stById).filter(Boolean);
    return {
      html: `<h3>${stLineSw(e)}${g.icon} ${esc(e.name)}</h3>
      <div class="row">${t('Profit this year')}: <b class="${g.profit >= 0 ? 'pos' : 'neg'}">${fmt(g.profit)}</b></div>
      <div class="row"><b>${t('Stops: {n}', { n: stops.length })}</b> ${stops.map(q => `<button class="chip" data-a="stop" data-v="${q.id}">📍 ${esc(q.name)}</button>`).join('')}</div>
      <div class="row"><b>${t('Vehicles: {n}', { n: g.vs.length })}</b> ${g.vs.map(v => `<button class="chip" data-a="v" data-v="${v.id}">${g.icon} ${esc(v.name)}</button>`).join('')}</div>
      ${stById(st.id) ? `<button class="big" data-a="back">← ${esc(st.name)}</button>` : ''}`,
      h: { stop: id => { const q = stById(+id); if (q) centerOn(q.x, q.y); }, v: id => { const v = vById(+id); if (v) openVehicle(v); }, back: () => { const q = stById(st.id); if (q) { centerOn(q.x, q.y); openStation(q); } } },
    };
  }, true);
  stLine = { key, col: TM_COLS[tmLineInfo(find()).c % TM_COLS.length], was: showLines }; showLines = true; lineFocus = key;
}
