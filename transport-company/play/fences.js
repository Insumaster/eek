'use strict';
// ===================== A low blue fence along the railway =====================
// Track out in the open gets a low blue fence on each side, like the one round the airports: along straights,
// round curves and along diagonal runs, so the fences meet without gaps. There is no fence between two tracks
// side by side, at level crossings, stations, depots, tunnels and crossings. A switch or crossover (X) between two
// tracks side by side has it along its outer edges.
const FENCE_OFF = 0.45, FENCE_H = 4;
const railOrStop = (x, y) => { if (!inb(x, y)) return false; const n = idx(x, y); return !!G.rail[n] || !!(occ[n] && occ[n].k === 's'); };
// The fence lines of one tile: each is a list of [x, y] points in tile space.
function fenceLines(i) {
  const m = G.rail[i]; if (!m || G.road[i] || occ[i]) return null;
  const sq = typeof squareAt === 'function' && squareAt(i); if (sq) return fenceSquare(i, sq, m);
  if (segCount(m) !== 1) return null;
  const x = i % N, y = (i / N) | 0, out = [];
  if (isPlainStraight(m)) {
    const ew = m === SEG_EW;
    for (const s of [-1, 1]) {
      if (ew ? railOrStop(x, y + s) : railOrStop(x + s, y)) continue; // a track beside it: no fence in between
      out.push(ew ? [[x, y + 0.5 + s * FENCE_OFF], [x + 1, y + 0.5 + s * FENCE_OFF]] : [[x + 0.5 + s * FENCE_OFF, y], [x + 0.5 + s * FENCE_OFF, y + 1]]);
    }
    return out;
  }
  const k = SEGS.findIndex((p, j) => (m >> j) & 1), [a, b] = SEGS[k];
  if (typeof diagRun === 'function' && diagRun(i, a, b)) {
    // a diagonal run: two fences parallel to the line across the corner. They start and end at the same points
    // on the tile edges as the fences of straight track and curves, so every joint closes.
    const edgePt = (d, s) => { const mx = x + 0.5 + DIRS[d][0] / 2, my = y + 0.5 + DIRS[d][1] / 2; return [mx + Math.abs(DIRS[d][1]) * s * FENCE_OFF, my + Math.abs(DIRS[d][0]) * s * FENCE_OFF]; };
    const chx = DIRS[b][0] - DIRS[a][0], chy = DIRS[b][1] - DIRS[a][1];
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const p = edgePt(a, sa), q = edgePt(b, sb);
      if (Math.abs((q[0] - p[0]) * chy - (q[1] - p[1]) * chx) < 0.01) out.push([p, q]);
    }
    return out;
  }
  // a curve: quarter circles round the tile corner between the two sides it joins
  const cx = (a === 1 || b === 1) ? x + 1 : x, cy = (a === 2 || b === 2) ? y + 1 : y;
  const ux = cx === x ? 1 : -1, uy = cy === y ? 1 : -1;
  const arc = r => { const pts = []; for (let t = 0; t <= 8; t++) { const q = t / 8 * Math.PI / 2; pts.push([cx + ux * r * Math.cos(q), cy + uy * r * Math.sin(q)]); } return pts; };
  const inner = 0.5 - FENCE_OFF, outer = 0.5 + FENCE_OFF;
  if (!railOrStop(x + (cx === x ? -1 : 1), y + (cy === y ? -1 : 1))) out.push(arc(inner)); // the tight fence on the inside
  const ox = cx === x ? 1 : -1, oy = cy === y ? 1 : -1; // the two sides away from the corner
  if (!railOrStop(x + ox, y) && !railOrStop(x, y + oy) && !railOrStop(x + ox, y + oy)) out.push(arc(outer));
  return out;
}
// A tile of a switch or crossover: a fence on the side away from the other track, unless a track or station is there.
function fenceSquare(i, q, m) {
  const x = i % N, y = (i / N) | 0, ew = q.a2 === q.a1 + 1 || q.a2 === q.a1 - 1, out = [];
  for (const s of [-1, 1]) {
    if (ew ? railOrStop(x, y + s) : railOrStop(x + s, y)) continue;
    const d = DIRS.findIndex(e => ew ? e[1] === s : e[0] === s); if (SEGS.some((p, j) => (m >> j) & 1 && p.includes(d))) continue; // a track leaves on this side
    out.push(ew ? [[x, y + 0.5 + s * FENCE_OFF], [x + 1, y + 0.5 + s * FENCE_OFF]] : [[x + 0.5 + s * FENCE_OFF, y], [x + 0.5 + s * FENCE_OFF, y + 1]]);
  }
  return out;
}
function pushFences(D, vis) {
  if (cam.z < 0.45) return;
  const tb = screenTiles(cam.x, cam.y, cam.x + vw / cam.z, cam.y + vh / cam.z);
  for (let y = Math.max(0, tb.y0 - 1); y <= Math.min(N - 1, tb.y1 + 1); y++) for (let x = Math.max(0, tb.x0 - 1); x <= Math.min(N - 1, tb.x1 + 1); x++) {
    const i = idx(x, y); if (!G.rail[i]) continue;
    const ls = fenceLines(i); if (!ls || !ls.length) continue;
    const c = iso(x + 0.5, y + 0.5); if (!vis(c) && !vis(iso(x, y)) && !vis(iso(x + 1, y + 1))) continue;
    for (const pts of ls) {
      let mx = 0, my = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length;
      D.push({ d: depth(mx, my), fn: () => drawFence(pts) });
    }
  }
}
// A fence along a line of points: posts about every quarter tile, a top rail and a middle rail.
function drawFence(pts) {
  ctx.lineWidth = 1;
  let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  const n = Math.max(1, Math.round(len / 0.25)), at = t => { // the point a share t of the way along
    let want = t * len;
    for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (want <= l || k === pts.length - 1) { const f = l ? Math.min(1, want / l) : 0; return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]; } want -= l; }
    return pts[pts.length - 1];
  };
  ctx.strokeStyle = '#2c5aa8'; ctx.beginPath();
  for (let k = 0; k < n; k++) { const [wx, wy] = at(k / n), p = iso(wx, wy), q = iso(wx, wy, FENCE_H + 0.5); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }
  ctx.stroke();
  ctx.strokeStyle = '#3c7ad4'; ctx.beginPath();
  for (const h of [FENCE_H, FENCE_H / 2]) pts.forEach((p, k) => { const q = iso(p[0], p[1], h); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
  ctx.stroke();
}
const pushSignalsFence = pushSignals;
pushSignals = function (D, vis) { pushSignalsFence(D, vis); pushFences(D, vis); };
