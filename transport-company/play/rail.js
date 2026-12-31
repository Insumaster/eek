'use strict';
// ===================== Railway: track pieces, junctions, signals, stations =====================
// Every rail tile stores which track pieces it has as a bit mask of "segments". A segment joins two
// sides of the tile (0 = north, 1 = east, 2 = south, 3 = west). One straight or one curve is plain
// track; more than one segment is a junction (switch, crossover or crossing). Signals are put up by the player.
// Tracks only join where you draw them: a track laid next to another runs alongside it.

const SEGS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const STATION_LEN = 3;      // a train station is 3 tiles long ...
const MAX_WAGONS = 8;       // ... so an engine and 8 wagons fit at the platform (7 behind a tender: see maxWagonsOf)
const MAX_WIDTH = { pass: 4, freight: 2 };
const RAIL_COST = { switch: 1500, xover: 3000, crossing: 800 };
const SEG_NS = 1 << 1, SEG_EW = 1 << 4;

const segBit = (a, b) => { if (a > b) [a, b] = [b, a]; return 1 << SEGS.findIndex(s => s[0] === a && s[1] === b); };
const hasSeg = (m, a, b) => !!(m & segBit(a, b));
const touches = (m, side) => SEGS.some((s, k) => (m >> k) & 1 && (s[0] === side || s[1] === side));
const segCount = m => { let n = 0; for (let k = 0; k < 6; k++) if ((m >> k) & 1) n++; return n; };
const oppD = d => (d + 2) % 4;
const straightBit = d => d % 2 === 0 ? SEG_NS : SEG_EW;
const isStraightBit = bit => bit === SEG_NS || bit === SEG_EW;
function stepT(t, d) { const x = t % N + DIRS[d][0], y = ((t / N) | 0) + DIRS[d][1]; return inb(x, y) ? idx(x, y) : -1; }
function dirBetween(a, b) { const dx = b % N - a % N, dy = ((b / N) | 0) - ((a / N) | 0); return dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3; }
const linked = (t, d) => { const n = stepT(t, d); return n >= 0 && touches(G.rail[t], d) && touches(G.rail[n], oppD(d)); };
// Switches and crossovers cover a square of 2 x 2 tiles: A1 A2 on the first track, B1 B2 beside it.
// The long diagonals run from the back edge of A1 to the far edge of B2 (and, for a crossover, from B1 to A2),
// so the tracks change over in a long flat X like real points. Trains drive the same diagonals.
//   switch: A1 gets the branch, B1 only a hidden link, B2 starts the new parallel track
//   xover : A1 and B1 both get two branches, so trains can change track either way
const isDiag = i => !!(G.diag && G.diag[i]);
const squareAt = i => (G.sqIndex && G.sqIndex[i]) || null;
function rebuildSquares() {
  G.squares = G.squares || []; G.sqIndex = {}; G.diag = {};
  for (const q of G.squares) for (const t of [q.a1, q.a2, q.b1, q.b2]) { G.sqIndex[t] = q; G.diag[t] = 1; }
}
const tileC = t => [t % N + 0.5, ((t / N) | 0) + 0.5];
function squareLines(q) { // the diagonals in tile units
  const [gx, gy] = DIRS[q.go], L = [];
  const line = (from, to) => { const [ax, ay] = tileC(from), [bx, by] = tileC(to); L.push([ax - gx / 2, ay - gy / 2, bx + gx / 2, by + gy / 2]); };
  line(q.a1, q.b2); if (q.type === 'xover') line(q.b1, q.a2);
  return L;
}
function squareBits(q) {
  const { go, sd } = q;
  if (q.type === 'switch') return { a1: segBit(oppD(go), sd), b1: segBit(oppD(sd), go) };
  return { a1: segBit(oppD(go), sd) | segBit(sd, go), b1: segBit(oppD(sd), go) | segBit(oppD(sd), oppD(go)) };
}
function makeSquare(a1, go, sd) { const a2 = stepT(a1, go), b1 = stepT(a1, sd), b2 = b1 >= 0 ? stepT(b1, go) : -1; return a2 < 0 || b1 < 0 || b2 < 0 ? null : { a1, a2, b1, b2, go, sd }; }
function removeSquare(q) {
  const bits = squareBits(q);
  G.rail[q.a1] &= ~bits.a1; G.rail[q.b1] &= ~bits.b1;
  G.squares = G.squares.filter(s => s !== q); rebuildSquares();
  for (const t of [q.a1, q.a2, q.b1, q.b2]) redrawAround(t % N, (t / N) | 0);
}
// Path points through a square: one long straight diagonal instead of zig-zagging over the tiles.
function squarePath(path, k, prev, pts) {
  const q = squareAt(path[k]); if (!q) return null;
  let j = k; const run = [];
  while (j < path.length && squareAt(path[j]) === q) run.push(path[j++]);
  const first = run[0], last = run[run.length - 1];
  const opposite = (first === q.a1 && last === q.b2) || (first === q.b2 && last === q.a1) || (first === q.b1 && last === q.a2) || (first === q.a2 && last === q.b1);
  if (run.length < 2 || !opposite) return null;
  const din = dirBetween(prev, first), [fx, fy] = tileC(first), [lx, ly] = tileC(last), [dx, dy] = DIRS[din];
  pts.push([fx - dx / 2, fy - dy / 2, first]);
  pts.push([(fx + lx) / 2, (fy + ly) / 2, run[1]]);
  pts.push([lx + dx / 2, ly + dy / 2, last]);
  return { k: j - 1, prev: last };
}
const isJunction = i => (segCount(G.rail[i]) >= 2 || isDiag(i)) && !(occ[i] && occ[i].k === 's');
// All junction tiles that touch each other form one block: a train may only enter when the whole block is free.
function junctionBlock(i) {
  const out = new Set([i]), q = [i];
  while (q.length) { const t = q.pop(); for (let d = 0; d < 4; d++) { const n = stepT(t, d); if (n >= 0 && !out.has(n) && isJunction(n) && linked(t, d)) { out.add(n); q.push(n); } } }
  return out;
}
// ---------- 🚦 signals you place yourself ----------
// A signal stands on a plain straight track tile and works both ways. The signals cut the track into blocks.
// A train that comes to a signal waits at red until the block behind it is empty. Where there is no signal,
// trains do not stop. A block with a switch in it is only entered when the train can drive right through
// it, so a waiting train never stands among the switches. At a signal or switch a train takes the free
// track of a passing loop if one comes the other way, and it does not drive out onto single track
// towards a train coming the other way.
let sigCache = null, sigArr = null, sigLen = -1;
function sigSet() {
  const a = G.signals || (G.signals = []);
  if (sigCache && a === sigArr && a.length === sigLen) return sigCache;
  sigCache = new Set(a); sigArr = a; sigLen = a.length; return sigCache;
}
const sigOk = i => isPlainStraight(G.rail[i]) && !squareAt(i) && !(occ[i] && (occ[i].k === 's' || occ[i].k === 'd' || occ[i].k === 't'));
const isSignal = i => sigSet().has(i) && sigOk(i);
function dropSignal(i) { if (sigSet().has(i)) { G.signals = G.signals.filter(j => j !== i); secOf = null; } if (G.sigDir) delete G.sigDir[i]; }
let secOf = null, secSize = null, secJ = null;
function sections() {
  if (secOf) return secOf;
  secOf = new Int32Array(N * N).fill(-1); secSize = []; secJ = []; let id = 0;
  for (let i = 0; i < N * N; i++) {
    if (!G.rail[i] || secOf[i] >= 0 || isSignal(i)) continue;
    const q = [i]; secOf[i] = id; let n0 = 1, j = isJunction(i);
    while (q.length) { const t = q.pop(); for (let d = 0; d < 4; d++) { const n = stepT(t, d); if (n >= 0 && secOf[n] < 0 && G.rail[n] && !isSignal(n) && linked(t, d)) { secOf[n] = id; q.push(n); n0++; if (isJunction(n)) j = true; } } }
    secSize[id] = n0; secJ[id] = j; id++;
  }
  return secOf;
}
const resList = u => u.resSec == null ? [] : Array.isArray(u.resSec) ? u.resSec : [u.resSec];
// the blocks a train stands in: kept until it has moved or the blocks have changed (trainTiles gives a new set then)
const trainSecsMemo = new WeakMap();
function trainSecs(u) {
  const tt = trainTiles(u), s = sections(); let c = trainSecsMemo.get(tt);
  if (!c || c.s !== s) { const a = []; for (const t of tt) if (s[t] >= 0 && !a.includes(s[t])) a.push(s[t]); c = { s, a }; trainSecsMemo.set(tt, c); }
  return c.a;
}
function busySections(self) {
  const s = sections(), out = new Set();
  for (const u of G.vehicles) {
    if (u === self || u.type !== 'tag') continue;
    for (const b of trainSecs(u)) out.add(b);
    for (const r of resList(u)) out.add(r);
    // the tile the train has driven onto counts even before its nose is past the tile edge (short trains)
    if (u.state !== 'depot' && u.lastT >= 0 && s[u.lastT] >= 0) out.add(s[u.lastT]);
  }
  return out;
}
// The block a train drives into after the signal at path index k (and where in the path it leaves it).
function sectionAfter(v, k) {
  const s = sections();
  for (let j = k; j < v.pts.length; j++) { const t = v.pts[j][2]; if (!isSignal(t)) return s[t]; }
  return -1;
}
// The tiles other trains stand on or have reserved for their way through a junction area.
function tilesTakenByOthers(v) {
  const out = new Set();
  for (const u of G.vehicles) {
    if (u === v || u.type !== 'tag' || u.state === 'depot') continue;
    for (const t of trainTiles(u)) out.add(t);
    if (u.lastT >= 0) out.add(u.lastT);
    if (u.resT && u.resTpts === u.pts) for (const t of u.resT) out.add(t);
  }
  return out;
}
// A train keeps its reserved tiles only until it has driven over them.
function pruneResT(v) {
  if (!v.resT) return;
  if (v.resTpts !== v.pts || !v.pts) { v.resT = null; return; }
  const keep = new Set(trainTiles(v)); for (let j = v.pi || 0; j < v.pts.length; j++) keep.add(v.pts[j][2]);
  for (const t of [...v.resT]) if (!keep.has(t)) v.resT.delete(t);
  if (!v.resT.size) v.resT = null;
}
// At a signal: may the train go on? Plain track is taken block by block. Where the way leads through switches,
// crossovers or a station with more tracks (a junction area), the train only needs the very tiles it drives
// over – so two trains can go through an X-over or a station at the same time on their own tracks. It must
// also be able to get right through and into the plain block after, so it never stops in among the switches.
function canEnterBlock(v, ti, k) {
  const s = sections(), busy = busySections(v), want = [], tiles = new Set();
  let j = k; while (j < v.pts.length && isSignal(v.pts[j][2])) j++;
  if (j >= v.pts.length || s[v.pts[j][2]] < 0) return true;
  let plain = -1;
  while (j < v.pts.length) {
    const sec = s[v.pts[j][2]];
    if (sec < 0) { j++; continue; } // a signal between two blocks
    if (!secJ[sec]) { plain = sec; break; }
    want.push(sec);
    const squares = new Map();
    while (j < v.pts.length && s[v.pts[j][2]] === sec) {
      const t = v.pts[j][2]; tiles.add(t);
      const q = squareAt(t); if (q) { const m = squares.get(q) || 0; squares.set(q, m | (t === q.a1 || t === q.a2 ? 1 : 2)); }
      j++;
    }
    // a train that changes track in a switch or X-over takes the whole square: the diagonals cross it
    for (const [q, m] of squares) if (m === 3) for (const t of [q.a1, q.a2, q.b1, q.b2]) tiles.add(t);
  }
  if (plain >= 0) { if (busy.has(plain)) return false; want.push(plain); }
  if (tiles.size) { const taken = tilesTakenByOthers(v); for (const t of tiles) if (taken.has(t)) return false; }
  if (singleTrackMeet(v, k, want) || headOnYield(v, k, want)) return false;
  v.resSec = want; // kept for this train until it is inside
  v.resT = tiles.size ? tiles : null; v.resTpts = v.pts;
  return true;
}

// Head on: another train is on its way into the plain block this train wants, coming from the side this train
// is heading for. If they both went in they would meet nose to nose with no way past, so one waits at its signal:
// a train already on the move goes first; of two that wait, the one bought first.
function blockSeq(u, from, max) {
  const s = sections(), out = []; let last = -2;
  for (let j = from; j < u.pts.length && out.length < max; j++) { const b = s[u.pts[j][2]]; if (b < 0 || b === last) continue; last = b; out.push(b); }
  return out;
}
// 🔓 Trains that wait for each other for ever (each one holds what the other needs) – a lock. When every train
// in the way of this one has stood at a red light for a long time too, the one that has waited longest squeezes
// past, so the line never stays stuck. Normal waiting (a train ahead that is still moving) is not touched.
// Where the trains wait for each other in a ring, and none of them for a train that is moving or loading, nothing
// can ever change: then it takes only a few days.
const LOCK_DAYS = 20, RING_DAYS = 3;
function waitsFor(v) { // the trains that keep this one at its red light
  const s = sections(), k = v.pi, want = [], tiles = new Set(); if (!v.pts) return [];
  let j = k; while (j < v.pts.length && isSignal(v.pts[j][2])) j++;
  for (; j < v.pts.length; j++) {
    const t = v.pts[j][2], sec = s[t]; if (sec < 0) continue;
    if (!want.includes(sec)) want.push(sec);
    if (!secJ[sec]) break;
    tiles.add(t);
    const q = squareAt(t), p = j > 0 ? v.pts[j - 1][2] : -1; // a train that changes track takes the whole square
    if (q && p >= 0 && squareAt(p) === q && dirBetween(p, t) % 2 !== q.go % 2) for (const x of [q.a1, q.a2, q.b1, q.b2]) tiles.add(x);
  }
  const plain = want.length && !secJ[want[want.length - 1]] ? want[want.length - 1] : -1;
  return G.vehicles.filter(u => {
    if (u === v || u.type !== 'tag' || u.state === 'depot') return false;
    if (plain >= 0 && (trainSecs(u).includes(plain) || resList(u).includes(plain) || (u.lastT >= 0 && s[u.lastT] === plain))) return true;
    for (const t of trainTiles(u)) if (tiles.has(t)) return true;
    if (tiles.has(u.lastT)) return true;
    if (u.resT && u.resTpts === u.pts) for (const t of u.resT) if (tiles.has(t)) return true;
    return singleTrackMeet(v, k, want, [u]) || headOnYield(v, k, want, [u]);
  });
}
const ringLook = new WeakMap();
function ringLock(v) {
  if (v.redSince == null || G.day - v.redSince < RING_DAYS || G.day - orElse(ringLook.get(v), -9) < 0.5) return false;
  ringLook.set(v, G.day);
  const next = new Map(), q = [v];
  while (q.length) { const u = q.pop(); if (next.has(u)) continue; if (u.redSince == null || u.broken > G.day) return false; const w = waitsFor(u); if (!w.length) return false; next.set(u, w); q.push(...w); }
  const reaches = u => { const seen = new Set(), z = [u]; while (z.length) for (const w of next.get(z.pop())) { if (w === v) return true; if (!seen.has(w)) { seen.add(w); z.push(w); } } return false; };
  if (!reaches(v)) return false; // it only stands behind the ring
  for (const u of next.keys()) if (u !== v && (u.redSince < v.redSince || (u.redSince === v.redSince && u.id < v.id)) && reaches(u)) return false; // the one that has waited longest goes
  return true;
}
function deadlockGo(v, k) {
  if (ringLock(v)) return squeezePast(v);
  if (v.redSince == null || G.day - v.redSince < LOCK_DAYS) return false;
  const s = sections(), want = new Set(), tiles = new Set();
  let j = k; while (j < v.pts.length && isSignal(v.pts[j][2])) j++;
  for (; j < v.pts.length; j++) { const t = v.pts[j][2], sec = s[t]; if (sec < 0) continue; tiles.add(t); want.add(sec); if (!secJ[sec]) break; }
  const blockers = G.vehicles.filter(u => u !== v && u.type === 'tag' && u.state !== 'depot' && ([...trainTiles(u)].some(t => tiles.has(t) || want.has(s[t])) || resList(u).some(r => want.has(r)) || (u.lastT >= 0 && tiles.has(u.lastT))));
  if (!blockers.length) return false;
  if (!blockers.every(u => u.redSince != null && G.day - u.redSince >= LOCK_DAYS)) return false; // someone ahead is still moving: just wait
  if (blockers.some(u => u.redSince < v.redSince || (u.redSince === v.redSince && u.id < v.id))) return false; // the one that has waited longest goes first
  return squeezePast(v);
}
function squeezePast(v) {
  v.redSince = null; v.resSec = null; v.resT = null;
  if (!v.lockNote) { v.lockNote = true; toast(`🔓 ${esc(v.name)} and other trains were waiting for each other – ${esc(v.name)} squeezes past. Tip: give trains room – a signal at least a train length after an X-over or switch.`, 7000, [vehGo(v)]); }
  return true;
}
// A train that has waited more than FAIR_DAYS goes before one that is still on its way, as long as that one has
// not reached the track they share: otherwise trains far away could keep it waiting for months.
const FAIR_DAYS = 10;
const waitedLong = u => u.redAt != null && u.redSince != null && G.day - u.redSince > FAIR_DAYS;
function headOnYield(v, k, want, list) {
  const s = sections(), X = new Set(want.filter(b => !secJ[b])); if (!X.size) return false;
  const mine = blockSeq(v, k, 12); let li = -1; mine.forEach((b, i) => { if (X.has(b)) li = i; });
  const after = new Set(mine.slice(li + 1)); if (!after.size) return false;
  for (const u of list || G.vehicles) {
    if (u === v || u.type !== 'tag' || u.state === 'depot' || !u.pts) continue;
    const seq = [...new Set([...trainTiles(u)].map(t => s[t]).filter(b => b >= 0))].concat(blockSeq(u, u.pi || 0, 12));
    const xi = seq.findIndex(b => X.has(b)); if (xi <= 0) continue;
    if (!seq.slice(0, xi).some(b => after.has(b))) continue;
    const uWaits = u.redAt != null, iWait = v.redAt != null, uL = waitedLong(u), vL = waitedLong(v);
    if (uL && !vL) return true;
    if (vL && !uL && !trainSecs(u).concat(resList(u), u.lastT >= 0 ? [s[u.lastT]] : []).some(b => b >= 0 && !secJ[b] && after.has(b))) continue;
    if (!uWaits || (iWait && (orElse(u.redSince, 1e9) < orElse(v.redSince, 1e9) || (u.redSince === v.redSince && u.id < v.id)))) return true; // the one that has waited longest goes first
  }
  return false;
}
// Single track: the blocks after the ones a train wants, up to the next switch (where trains can pass).
// If a train in them comes the other way – or stands at a station there and will turn back – the two would
// meet between signals with no way past, so this train waits where it is.
function singleTrackMeet(v, k, want, list) {
  const s = sections(), ahead = new Set(), W = new Set(want); let last = -2;
  for (let j = k; j < v.pts.length && ahead.size < 8; j++) {
    const sec = s[v.pts[j][2]]; if (sec < 0 || sec === last) continue; last = sec;
    if (W.has(sec)) continue;
    if (secJ[sec]) break;
    ahead.add(sec);
  }
  if (!ahead.size) return false;
  for (const u of list || G.vehicles) {
    if (u === v || u.type !== 'tag' || u.state === 'depot') continue;
    const mine = new Set(resList(u)); for (const t of trainTiles(u)) if (s[t] >= 0) mine.add(s[t]);
    if (u.lastT >= 0 && s[u.lastT] >= 0) mine.add(s[u.lastT]);
    if (![...mine].some(x => ahead.has(x))) continue;
    if (!u.pts || u.state !== 'moving') return true; // standing at a station: it will come back out this way
    const ut = u.goDepot ? null : stById(u.orders[u.ord]); // going the same way, but to a station out there: it will come back
    if (ut && (ut.tiles || [idx(ut.x, ut.y)]).some(t => s[t] >= 0 && (ahead.has(s[t]) || W.has(s[t])))) return true;
    for (let j = u.pi || 0; j < Math.min(u.pts.length, (u.pi || 0) + 80); j++) { const sec = s[u.pts[j][2]]; if (sec >= 0 && W.has(sec)) return true; }
  }
  return false;
}
// The blocks just ahead on the train's way (the next three) that another train has taken, or null.
function busyAhead(v, k) {
  const s = sections(), busy = busySections(v), out = new Set(); let last = -2, n = 0;
  for (let j = k; j < v.pts.length && n < 3; j++) {
    const sec = s[v.pts[j][2]]; if (sec < 0 || sec === last) continue;
    last = sec; n++; if (busy.has(sec)) out.add(sec);
  }
  return out.size ? out : null;
}
// Of those, the blocks taken by a train coming towards this one (one going the same way is just followed –
// taking the other track of a passing loop for it would leave no room for a train coming the other way).
function oncomingAhead(v, k) {
  const X = busyAhead(v, k); if (!X) return null;
  const s = sections(), before = new Set(), out = new Set();
  if (v.lastT >= 0 && s[v.lastT] >= 0) before.add(s[v.lastT]);
  for (let j = k; j < v.pts.length; j++) { const sec = s[v.pts[j][2]]; if (sec < 0) continue; if (X.has(sec)) break; before.add(sec); }
  for (const u of G.vehicles) {
    if (u === v || u.type !== 'tag' || !u.pts) continue;
    const mine = new Set(resList(u)); for (const t of trainTiles(u)) if (s[t] >= 0) mine.add(s[t]);
    if (u.lastT >= 0 && s[u.lastT] >= 0) mine.add(s[u.lastT]);
    const hit = [...mine].filter(x => X.has(x)); if (!hit.length) continue;
    for (let j = u.pi || 0; j < Math.min(u.pts.length, (u.pi || 0) + 60); j++) { const sec = s[u.pts[j][2]]; if (sec >= 0 && before.has(sec)) { hit.forEach(x => out.add(x)); break; } }
  }
  return out.size ? out : null;
}
// A way to the stop that keeps out of the blocks just ahead where a train comes the other way.
function wayAround(v, tgt) {
  const X = tgt && v.pts ? oncomingAhead(v, v.pi) : null; if (!X) return null;
  rrDepth = 0;
  const p = railRoute(v.lastT >= 0 ? v.lastT : idx(Math.floor(v.px), Math.floor(v.py)), v.hd, tgt, false, v, false, nextStop(v), X);
  return p && p.length ? p : null;
}
// The platform the train is heading for is taken: if another platform of the station is free, go there instead.
function freePlatformWay(v, tgt) {
  if (!tgt || v.goDepot || !v.pts || !v.pts.length || !tgt.tiles) return null;
  const s = sections(), end = v.pts[v.pts.length - 1][2]; if (s[end] < 0 || !busySections(v).has(s[end])) return null;
  rrDepth = 0;
  const p = railRoute(v.lastT >= 0 ? v.lastT : idx(Math.floor(v.px), Math.floor(v.py)), v.hd, tgt, true, v, false, nextStop(v));
  return p && p.length && p[p.length - 1] !== end ? p : null;
}
// At a signal or a switch: if the way ahead is taken, take a free way round instead (the other track of a
// passing loop) – as long as it is not a much longer way.
function freeWayAtSignal(v, tgt) {
  const p = freePlatformWay(v, tgt) || wayAround(v, tgt); if (!p) return false;
  const rem = new Set(v.pts.slice(v.pi).map(q => q[2])).size;
  if (p.length > rem * 1.25 + 6) return false;
  const old = v.pts.slice(v.pi).map(q => q[2]).join(), pts = pathPts(v, p);
  if (pts.map(q => q[2]).join() === old) return false;
  // the new way must lead into a free block, and not towards a train coming the other way
  const s = sections(), busy = busySections(v), here = s[v.lastT];
  const exit = pts.map(q => s[q[2]]).find(b => b >= 0 && b !== here && !secJ[b]);
  if (exit !== undefined && busy.has(exit)) return false;
  const keep = { pts: v.pts, pi: v.pi }; v.pts = pts; v.pi = 0;
  const bad = exit !== undefined && headOnYield(v, 0, [exit]);
  if (bad) { v.pts = keep.pts; v.pi = keep.pi; return false; }
  v.shunt = false; v.path = p; v.resT = null;
  return true;
}

// ---------- old saves: tracks used to join every neighbour ----------
function migrateRail() {
  if (G.railV === 2) return;
  const old = G.rail, m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (!old[i]) continue;
    const nb = [0, 1, 2, 3].filter(d => { const n = stepT(i, d); return n >= 0 && old[n]; });
    if (!nb.length) m[i] = SEG_EW;
    else if (nb.length === 1) m[i] = straightBit(nb[0]);
    else for (let a = 0; a < nb.length; a++) for (let b = a + 1; b < nb.length; b++) m[i] |= segBit(nb[a], nb[b]);
  }
  G.rail = m; G.railV = 2;
}
function railDefaults() { rebuildSquares(); }
function migrateRailThings() {
  for (const s of G.stations) if (s.net === 'rail' && !s.tiles) { s.tiles = [idx(s.x, s.y)]; s.len = 1; s.w = 1; s.dir = G.rail[idx(s.x, s.y)] & SEG_NS && !(G.rail[idx(s.x, s.y)] & SEG_EW) ? 1 : 0; }
  for (const v of G.vehicles) if (v.type === 'tag') {
    v.wagons = Math.min(v.wagons, maxWagonsOf(modelOf(v)) || v.wagons);
    if (v.hd === undefined) { const c = Math.cos(v.dir), s = Math.sin(v.dir); v.hd = Math.abs(c) > Math.abs(s) ? (c > 0 ? 1 : 3) : (s > 0 ? 2 : 0); }
    v.lastT = idx(Math.floor(v.px), Math.floor(v.py));
  }
}

// ---------- drawing track on the ground layer ----------
// Track is drawn at half size: a narrow bed of ballast, short sleepers and two thin rails.
function railArmAt() {
  sx.fillStyle = '#958771'; sx.fillRect(-3.4, -16, 6.8, 16);
  sx.fillStyle = '#5a3e22'; for (let k = -15.5; k < 0; k += 2.6) sx.fillRect(-3.8, k, 7.6, 1.2);
  sx.fillStyle = '#e4e4e4'; sx.fillRect(-2.4, -16, 1, 16); sx.fillRect(1.4, -16, 1, 16);
}
function railCurveAt() { // local frame: joins the north side and the east side
  const cx = 16, cy = -16, a0 = Math.PI / 2, a1 = Math.PI;
  sx.fillStyle = '#958771'; sx.beginPath(); sx.arc(cx, cy, 19.4, a0, a1); sx.arc(cx, cy, 12.6, a1, a0, true); sx.closePath(); sx.fill();
  sx.strokeStyle = '#5a3e22'; sx.lineWidth = 1.2;
  for (let t = a0 + 0.06; t < a1; t += 0.16) { sx.beginPath(); sx.moveTo(cx + Math.cos(t) * 12.2, cy + Math.sin(t) * 12.2); sx.lineTo(cx + Math.cos(t) * 19.8, cy + Math.sin(t) * 19.8); sx.stroke(); }
  sx.strokeStyle = '#e4e4e4'; sx.lineWidth = 1;
  for (const r of [14.1, 17.9]) { sx.beginPath(); sx.arc(cx, cy, r, a0, a1); sx.stroke(); }
}
// A straight piece of track between two points in tile units (drawn clipped to the current tile).
function railLineAbs(x0, y0, x1, y1) {
  const ax = x0 * TS, ay = y0 * TS, bx = x1 * TS, by = y1 * TS, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
  const P2 = (s, o) => [ax + ux * s + nx * o, ay + uy * s + ny * o];
  sx.fillStyle = '#958771'; sx.beginPath(); [[0, -3.4], [L, -3.4], [L, 3.4], [0, 3.4]].forEach(([s, o], k) => { const [px, py] = P2(s, o); k ? sx.lineTo(px, py) : sx.moveTo(px, py); }); sx.closePath(); sx.fill();
  sx.strokeStyle = '#5a3e22'; sx.lineWidth = 1.2;
  for (let s = 1; s < L; s += 2.6) { const [p1x, p1y] = P2(s, -3.8), [p2x, p2y] = P2(s, 3.8); sx.beginPath(); sx.moveTo(p1x, p1y); sx.lineTo(p2x, p2y); sx.stroke(); }
  sx.strokeStyle = '#e4e4e4'; sx.lineWidth = 1;
  for (const o of [-1.9, 1.9]) { const [p1x, p1y] = P2(0, o), [p2x, p2y] = P2(L, o); sx.beginPath(); sx.moveTo(p1x, p1y); sx.lineTo(p2x, p2y); sx.stroke(); }
}
function drawRailSegments(x, y, X, Y) {
  const i0 = idx(x, y), m = G.rail[i0]; if (!m) return;
  const cx = X + 16, cy = Y + 16, sq = squareAt(i0), diag = !!sq;
  // plain curves first and straights on top; on a switch or crossover the diagonals go on top so the X is clear
  const drawStraights = () => SEGS.forEach(([a, b], k) => {
    if (!((m >> k) & 1) || b - a !== 2) return;
    for (const d of [a, b]) {
      if (sq && sq.type === 'switch' && i0 === sq.b2 && stepT(i0, d) === sq.b1) continue; // the new track starts where the diagonal ends
      sx.save(); sx.translate(cx, cy); sx.rotate(d * Math.PI / 2); railArmAt(); sx.restore();
    }
  });
  if (diag) drawStraights();
  SEGS.forEach(([a, b], k) => {
    if (!((m >> k) & 1) || b - a === 2) return;
    if (diag) return; // turning links in a square are hidden: the long diagonals show the way
    if (diagRun(i0, a, b)) { // part of a diagonal: straight across the corner, a little longer so the joints close
      const ax = x + 0.5 + DIRS[a][0] / 2, ay = y + 0.5 + DIRS[a][1] / 2, bx = x + 0.5 + DIRS[b][0] / 2, by = y + 0.5 + DIRS[b][1] / 2, e = 0.12 / Math.SQRT2;
      const ux = Math.sign(bx - ax) * e, uy = Math.sign(by - ay) * e;
      railLineAbs(ax - ux, ay - uy, bx + ux, by + uy); return;
    }
    const rot = a === 0 && b === 1 ? 0 : a === 1 && b === 2 ? 1 : a === 2 && b === 3 ? 2 : 3; // NE, ES, SW, WN
    sx.save(); sx.translate(cx, cy); sx.rotate(rot * Math.PI / 2); railCurveAt(); sx.restore();
  });
  if (!diag) drawStraights();
  else for (const [x0, y0, x1, y1] of squareLines(sq)) railLineAbs(x0, y0, x1, y1);
}

// ---------- laying track by dragging ----------
// Drawing on from the open end of a track continues it (with a bend if you turn). Drawing off the side of a
// straight track, or into the side of one, puts in a switch there by itself. Straight over straight is a crossing.
const isPlainStraight = m => m === SEG_NS || m === SEG_EW;
const isCurveBit = bit => segCount(bit) === 1 && !isStraightBit(bit);
// The sides of a track tile that lead nowhere yet.
function openSides(i) {
  const m = G.rail[i], out = [];
  for (let d = 0; d < 4; d++) if (touches(m, d) && !linked(i, d)) out.push(d);
  return out;
}
// Can a switch be put into this tile? Only on plain track, not in a station, depot, switch or X-over.
function canBranch(i) { const o = occ[i]; return !(o && (o.k === 's' || o.k === 'd')) && !squareAt(i); }
// Which side along the track the branch should lean to, so a train flows on smoothly.
function branchSide(m, tiles, k, lateral) {
  const along = m === SEG_EW ? [1, 3] : [0, 2], t0 = tiles[k], x0 = t0 % N, y0 = (t0 / N) | 0;
  for (let j = 0; j < tiles.length; j++) {
    const t = tiles[lateral ? tiles.length - 1 - j : j], dx = t % N - x0, dy = ((t / N) | 0) - y0, v = m === SEG_EW ? dx : dy;
    if (v) { const toward = m === SEG_EW ? (v > 0 ? 1 : 3) : (v > 0 ? 2 : 0); return lateral ? oppD(toward) : oppD(toward); }
  }
  return orElse(along.find(d => linked(t0, d)), along[0]);
}
// For every tile on the drawn line: which pieces get added, what it costs, and whether it can be built.
function railPlan(tiles) {
  const plan = [];
  if (tiles.length < 2) return plan;
  for (let k = 0; k < tiles.length; k++) {
    const i = tiles[k], inS = k > 0 ? oppD(dirBetween(tiles[k - 1], i)) : null, outS = k < tiles.length - 1 ? dirBetween(i, tiles[k + 1]) : null;
    const m = G.rail[i], t = G.terrain[i], o = occ[i], st = o && o.k === 's' ? stById(o.id) : null, dep = o && o.k === 'd' ? depById(o.id) : null;
    let add = 0, set = 0, ok = true, extra = 0, junction = false;
    const end = inS === null ? outS : outS === null ? inS : null; // the drag starts or ends here
    if (end !== null) {
      if (!m) add = straightBit(end);
      else if (dep && dep.net === 'rail' && !touches(m, end) && ![0, 1, 2, 3].some(d => linked(i, d))) set = straightBit(end); // a depot with no track yet turns to face the new track
      else if (!touches(m, end)) {
        const open = openSides(i);
        if (isPlainStraight(m) && canBranch(i) && open.length >= 1) {
          // an open track end: bend it round towards the new track
          const keep = [0, 1, 2, 3].find(d => touches(m, d) && linked(i, d));
          set = keep === undefined ? straightBit(end) : segBit(keep, end);
        } else if (isPlainStraight(m) && canBranch(i)) {
          // the side of a track: a switch – from a train depot it turns both ways, so trains can go either way
          const far = tiles[k === 0 ? tiles.length - 1 : 0], fo = occ[far], fromDepot = fo && fo.k === 'd' && (depById(fo.id) || {}).net === 'rail';
          if (fromDepot) { const along = m === SEG_EW ? [1, 3] : [0, 2]; add = segBit(along[0], end) | segBit(along[1], end); extra = RAIL_COST.switch * 2; }
          else add = segBit(branchSide(m, tiles, k, inS === null ? false : true), end), extra = RAIL_COST.switch;
          junction = true;
        } else ok = false;
      }
    } else {
      const bit = segBit(inS, outS);
      if (m & bit) add = 0;
      else if (!m) add = bit;
      else if (isStraightBit(bit) && segCount(m) === 1 && isStraightBit(m) && m !== bit && !st && !dep) { add = bit; extra = RAIL_COST.crossing; }
      else if (segCount(m) === 1 && canBranch(i) && (isPlainStraight(m) ? isCurveBit(bit) : isStraightBit(bit)) && (touches(m, inS) || touches(m, outS))) { add = bit; extra = RAIL_COST.switch; junction = true; }
      else ok = false;
    }
    if (add) {
      if (t === 1) ok = false;
      if (st || dep || (o && o.k !== 'h')) ok = false;
      if (G.road[i] && !(isStraightBit(add) && !m)) ok = false;
    }
    if (set && G.road[i]) ok = false;
    let cost = 0;
    if (ok && (add || set)) {
      cost = COST.rail + extra + (t === 2 ? COST.trees : 0) + (G.road[i] && add ? COST.crossing : 0);
      if (o && o.k === 'h') cost += HOUSE_MOVE[houseKind(i % N, (i / N) | 0, G.towns[o.t])].cost;
    }
    plan.push({ i, add, set, ok, cost, house: !!(o && o.k === 'h' && add), trees: t === 2 && !!add, cross: !!extra && !junction, junction });
  }
  return plan;
}
// Green rings show where new track can join: open track ends, station ends and depots.
function railRings() {
  const out = [];
  for (let i = 0; i < N * N; i++) if (G.rail[i] && !squareAt(i)) { const o = openSides(i); if (o.length) out.push([i, o]); }
  return out;
}
// Starting or ending a drag just beyond an open end counts as starting or ending on that end.
function snapRail(t) {
  if (!inb(t.x, t.y)) return t;
  const i = idx(t.x, t.y); if (G.rail[i]) return t;
  for (let d = 0; d < 4; d++) { const n = stepT(i, d); if (n >= 0 && G.rail[n] && !squareAt(n) && openSides(n).includes(oppD(d))) return { x: n % N, y: (n / N) | 0 }; }
  return t;
}
function drawRailRings() {
  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 260);
  ctx.lineWidth = 3 / Math.min(1, cam.z);
  for (const [i, sides] of railRings()) {
    const x = i % N + 0.5, y = ((i / N) | 0) + 0.5, c = iso(x, y);
    ctx.strokeStyle = `rgba(110,255,120,${0.5 + 0.5 * pulse})`;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 15, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
    for (const d of sides) { const e = iso(x + DIRS[d][0] * 0.62, y + DIRS[d][1] * 0.62); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.beginPath(); ctx.arc(e.x, e.y, 2.4, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); }
  }
}
// Of the two L-shaped ways between two tiles, take the one that joins up best.
function railLine(a, b) {
  const A = lineTiles(a, b, true), B = lineTiles(a, b, false);
  const bad = ts => { const p = railPlan(ts); return p.filter(q => !q.ok).length * 100 + p.filter(q => q.junction).length; };
  return bad(B) < bad(A) ? B : A;
}
function railCommit(tiles, confirmed, quiet) {
  const plan = railPlan(tiles), cost = plan.reduce((a, p) => a + p.cost, 0);
  if (!plan.length) { toast('Drag from tile to tile to lay track'); return; }
  if (!cost) { if (plan.some(p => !p.ok)) toast('The track cannot join here – start from a track end or the side of a straight track'); return; }
  if (cost > G.money) { toast('Not enough money! Need ' + fmt(cost)); return; }
  const houses = plan.filter(p => p.house).length, trees = plan.filter(p => p.trees).length;
  if (!confirmed && (houses || trees)) {
    const lines = []; if (houses) lines.push(`🏠 ${houses} ${houses === 1 ? 'building' : 'buildings'} (moved)`); if (trees) lines.push(`🌲 ${trees} ${trees === 1 ? 'tile' : 'tiles'} of trees`);
    askConfirm({ title: 'This removes something', lines, note: houses ? `Houses are moved to a new spot nearby (within ${MOVE_RADIUS} tiles).` : '', cost, ok: 'Build', onOk: () => railCommit(tiles, true) });
    return;
  }
  let hc = false;
  for (const p of plan) {
    if (!p.ok || !(p.add || p.set)) continue;
    const i = p.i, x = i % N, y = (i / N) | 0, o = occ[i];
    if (o && o.k === 'h') {
      const t = G.towns[o.t], hk = houseKind(x, y, t);
      t.houses = t.houses.filter(h => h !== i); if (t.kinds) delete t.kinds[i]; occ[i] = null; hc = true;
      moveQueue.push({ from: i, t: t.id, kind: hk });
    }
    if (G.terrain[i] === 2) G.terrain[i] = 0;
    if (p.set) G.rail[i] = p.set; else G.rail[i] |= p.add;
    redrawAround(x, y);
  }
  spend(cost); if (hc) recalcCatchments();
  const last = plan[plan.length - 1].i; fx(last % N, (last / N) | 0, '-' + fmt(cost), '#ff9a8a');
  if (quiet) {}
  else if (plan.some(p => !p.ok)) toast('Some tiles could not be built');
  else if (plan.some(p => p.junction)) toast('🔀 Switch put in – 🚦 signals make trains wait for each other');
  else if (plan.some(p => p.cross)) toast('➕ Crossing built – 🚦 signals make trains wait for each other');
  nextMove();
}

// ---------- switch and crossover tools ----------
// Switch: on a straight track, a long diagonal leads over to a new track beside it (one track becomes two).
// Tap again to turn it another way; after the last way it is removed.
function squareWays(i) {
  const m = G.rail[i], along = m === SEG_EW ? [1, 3] : [0, 2], sides = m === SEG_EW ? [2, 0] : [1, 3], out = [];
  for (const sd of sides) for (const go of along) out.push({ sd, go });
  return out;
}
const plainStraight = (t, axisBit) => t >= 0 && G.rail[t] === axisBit && !squareAt(t) && !(occ[t] && occ[t].k !== 'h' ? true : false);
function freeLand(t) { return t >= 0 && G.terrain[t] !== 1 && !G.road[t] && !occ[t] && !G.rail[t]; }
function railSwitchTap(x, y) {
  const i = idx(x, y), o = occ[i];
  if (o && (o.k === 's' || o.k === 'd')) return toast('Switches cannot be built in stations or depots');
  let old = squareAt(i), k0 = -1;
  if (old && old.type !== 'switch') return toast('This is an X-over – use X-over to change it');
  const a1 = old ? old.a1 : i;
  if (old) { k0 = squareWays(old.a1).findIndex(w => w.sd === old.sd && w.go === old.go); removeSquare(old); }
  const base = G.rail[a1];
  if (base !== SEG_EW && base !== SEG_NS) return toast(old ? 'Switch removed' : 'Tap a straight piece of track to build a switch');
  const ways = squareWays(a1);
  for (let k = k0 + 1; k < ways.length; k++) {
    const q = makeSquare(a1, ways[k].go, ways[k].sd); if (!q) continue;
    if (!plainStraight(q.a2, base) || !freeLand(q.b1) || !(freeLand(q.b2) || plainStraight(q.b2, base))) continue;
    if (!old) { if (G.money < RAIL_COST.switch) return toast('Not enough money! Need ' + fmt(RAIL_COST.switch)); spend(RAIL_COST.switch); fx(x, y, '-' + fmt(RAIL_COST.switch), '#ff9a8a'); }
    q.type = 'switch';
    const bits = squareBits(q);
    for (const t of [q.b1, q.b2]) if (G.terrain[t] === 2) G.terrain[t] = 0;
    G.rail[q.a1] |= bits.a1; G.rail[q.b1] = bits.b1; G.rail[q.b2] |= base;
    G.squares.push(q); rebuildSquares();
    for (const t of [q.a1, q.a2, q.b1, q.b2]) redrawAround(t % N, (t / N) | 0);
    toast('Switch built – draw the second track on from the end of the diagonal. Tap again to turn it');
    return;
  }
  toast(old ? 'Switch removed – plain track again' : 'No room for a switch here (it needs 2 tiles of straight track and free land beside it)');
}
// X-over: joins two parallel straight tracks (2 tiles long) with a long X, so trains can change track both ways.
function railXoverTap(x, y) {
  const i = idx(x, y);
  let old = squareAt(i), k0 = -1;
  if (old && old.type !== 'xover') return toast('This is a switch – use Switch to change it');
  const a1 = old ? old.a1 : i;
  if (old) { k0 = squareWays(old.a1).findIndex(w => w.sd === old.sd && w.go === old.go); removeSquare(old); }
  const base = G.rail[a1];
  if (base !== SEG_EW && base !== SEG_NS) return toast(old ? 'X-over removed' : 'Tap one of two parallel straight tracks');
  const ways = squareWays(a1);
  for (let k = k0 + 1; k < ways.length; k++) {
    const q = makeSquare(a1, ways[k].go, ways[k].sd); if (!q) continue;
    if (![q.a2, q.b1, q.b2].every(t => plainStraight(t, base))) continue;
    if (!old) { if (G.money < RAIL_COST.xover) return toast('Not enough money! Need ' + fmt(RAIL_COST.xover)); spend(RAIL_COST.xover); fx(x, y, '-' + fmt(RAIL_COST.xover), '#ff9a8a'); }
    q.type = 'xover';
    const bits = squareBits(q);
    G.rail[q.a1] |= bits.a1; G.rail[q.b1] |= bits.b1;
    G.squares.push(q); rebuildSquares();
    for (const t of [q.a1, q.a2, q.b1, q.b2]) redrawAround(t % N, (t / N) | 0);
    toast('X-over built – trains can change track here. Tap again to move it');
    return;
  }
  toast(old ? 'X-over removed' : 'No room for an X-over here (it needs two parallel straight tracks, 2 tiles long)');
}

// ---------- stations: 3 tiles long, 1-4 tracks wide (freight 1-2) ----------
let stationDraft = null;
function draftTiles(d) {
  const out = [];
  for (let a = 0; a < STATION_LEN; a++) for (let b = 0; b < d.w; b++) {
    const x = d.dir === 0 ? d.x + a : d.x + b, y = d.dir === 0 ? d.y + b : d.y + a;
    out.push(inb(x, y) ? idx(x, y) : -1);
  }
  return out;
}
function draftOkTile(i, d) {
  if (i < 0 || G.terrain[i] === 1 || occ[i] || G.road[i]) return false;
  const m = G.rail[i]; return !m || m === (d.dir === 0 ? SEG_EW : SEG_NS);
}
const draftCost = d => (d.kind === 'freight' ? COST.fstation : COST.tstation) * d.w + draftTiles(d).filter(i => i >= 0 && G.terrain[i] === 2).length * COST.trees;
function stationDraftTap(x, y, kind) {
  const i = idx(x, y), m = G.rail[i];
  if (stationDraft && stationDraft.kind === kind) { stationDraft.x = x; stationDraft.y = y; }
  else stationDraft = { kind, x, y, dir: m === SEG_NS ? 1 : 0, w: 1 };
  openStationDraft();
}
function openStationDraft() {
  openPanel(() => {
    const d = stationDraft; if (!d) return null;
    const tiles = draftTiles(d), ok = tiles.every(i => draftOkTile(i, d)), cost = draftCost(d), name = d.kind === 'freight' ? 'Freight station' : 'Passenger station';
    return {
      html: `<h3>${d.kind === 'freight' ? '🏗️' : '🚉'} New ${name.toLowerCase()}</h3>
      <div class="row muted">${d.kind === 'freight' ? 'Loads and unloads coal, timber, grain and goods. No passengers.' : 'For passenger trains. No freight.'} ${STATION_LEN} tiles long – a train with up to ${MAX_WAGONS} wagons (7 behind a steam engine with a tender) fits at the platform. Tap the map to move it.</div>
      <div class="row"><b>Tracks:</b> <button class="chip" data-a="wm">−</button> ${d.w} <button class="chip" data-a="wp">+</button> <span class="muted">(1–${MAX_WIDTH[d.kind]})</span>
      <button class="chip" data-a="turn">↻ Turn</button></div>
      <div class="row">Cost: <b class="acc">${fmt(cost)}</b>${ok ? '' : ' · <span class="neg">does not fit here (needs free land or straight track)</span>'}</div>
      <div class="row grid"><button class="chip" data-a="cancel">Cancel</button><button class="chip on" data-a="ok" ${ok && G.money >= cost ? '' : 'disabled style="opacity:.5"'}>Build station</button></div>`,
      h: {
        wm: () => { d.w = Math.max(1, d.w - 1); }, wp: () => { d.w = Math.min(MAX_WIDTH[d.kind], d.w + 1); },
        turn: () => { d.dir = 1 - d.dir; }, cancel: () => { stationDraft = null; closePanel(); }, ok: () => buildRailStation(),
      },
    };
  }, true);
}
function buildRailStation() {
  const d = stationDraft; if (!d) return;
  const tiles = draftTiles(d), cost = draftCost(d);
  if (!tiles.every(i => draftOkTile(i, d))) return toast('The station does not fit here');
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  spend(cost);
  const st = { id: G.nextId++, name: stationName(d.x, d.y, 'rail') + (d.kind === 'freight' ? ' Freight' : ''), x: d.x, y: d.y, net: 'rail', kind: d.kind, dir: d.dir, w: d.w, len: STATION_LEN, tiles, cargo: {}, houses: 0, inds: [], towns: [], lastVisit: -999, want: new Set() };
  for (const i of tiles) { if (G.terrain[i] === 2) G.terrain[i] = 0; G.rail[i] = d.dir === 0 ? SEG_EW : SEG_NS; occ[i] = { k: 's', id: st.id }; }
  G.stations.push(st); catchment(st);
  for (const i of tiles) redrawAround(i % N, (i / N) | 0);
  fx(d.x, d.y, '-' + fmt(cost), '#ff9a8a');
  stationDraft = null; openStation(st); askStationName(st); if (st.kind === 'pass') maybeVillage(st);
}
const stationTileSet = st => new Set(st.tiles || [idx(st.x, st.y)]);
// Road: bus stops and the bus central take passengers, goods yards take freight (old stops that trucks used take both).
const stationFor = (st, cargo) => st.net === 'rail' ? (!st.kind || (cargo === 'pass') === (st.kind === 'pass')) : st.mix ? true : (cargo === 'pass') === (st.kind !== 'goods');

// ---------- trains: routes that respect the track pieces, and signals ----------
function trainLen(v) { const look = TRAIN_LOOKS[v.style || TRAIN_STYLE] || TRAIN_LOOKS.classic; return (look.tender ? TENDER_GAP : 1.5) + v.wagons * WAGON_GAP + 5; } // in TS pixels from the engine
const trainTilesMemo = new WeakMap();
function trainTiles(v) {
  if (v.state === 'depot') return new Set(); // still waiting inside the depot
  // a part of the train inside a tunnel counts as standing at the tunnel's first portal, not on the tiles above
  const at = (x, y, a) => { const tn = underground(x, y, a); return tn ? tn.a : idx(Math.floor(x), Math.floor(y)); };
  // asked for again and again by every other train: kept until the train has moved (read only – copy it to change it)
  const tr = v.trail, tu = tunnels(), len = trainLen(v), c = trainTilesMemo.get(v);
  if (c && c.px === v.px && c.py === v.py && c.dir === v.dir && c.tr === tr && c.n === tr.length && c.len === len && c.tu === tu && c.tn === tu.length) return c.out;
  const out = new Set([at(v.px, v.py, v.dir)]);
  // the same points as trailPoint(v, d) for every 5 px, in one walk along the trail
  let x = v.px * TS, y = v.py * TS, acc = 0, i = tr.length - 1;
  for (let d = 0; d <= len; d += 5) {
    let p = null;
    while (i >= 0) {
      const q = tr[i], L = Math.hypot(x - q.x, y - q.y);
      if (L > 0 && acc + L >= d) { const f = (d - acc) / L; p = { x: x + (q.x - x) * f, y: y + (q.y - y) * f, a: Math.atan2(y - q.y, x - q.x) }; break; }
      acc += L; x = q.x; y = q.y; i--;
    }
    if (!p) p = { x, y, a: v.dir };
    out.add(at(p.x / TS, p.y / TS, p.a));
  }
  trainTilesMemo.set(v, { px: v.px, py: v.py, dir: v.dir, tr, n: tr.length, len, tu, tn: tu.length, out });
  return out;
}
function tileTakenByOther(i, v) {
  for (const u of G.vehicles) if (u !== v && u.type === 'tag' && trainTiles(u).has(i)) return true;
  return false;
}
// Route searches reuse the same big arrays (one set for each search running inside another) instead of making
// new ones every time – on a 128 x 128 map that saves a lot of work.
const RR_POOL = []; let rrDepth = 0;
function rrBuf() {
  let b = RR_POOL[rrDepth]; if (!b) b = RR_POOL[rrDepth] = { seen: new Uint32Array(N * N * 4), prev: new Int32Array(N * N * 4), dist: new Uint32Array(N * N * 4), hop: new Uint32Array(N * N * 4), via: new Int32Array(N * N * 4), stamp: 0 };
  rrDepth++; b.stamp++; if (b.stamp > 4e9) { b.seen.fill(0); b.hop.fill(0); b.stamp = 1; }
  return b;
}
// Keep right on double track: a train going the "wrong" way along one of two side-by-side tracks (the left one,
// as seen in its direction) pays extra in the route search, so trains each way keep to their own track and do
// not meet head on. It is only a preference: where there is no other way, a train still uses the left track.
let WRONG_WAY = 6;
const parTrack = (n, side) => { const m = stepT(n, side); return m >= 0 && G.rail[m] === G.rail[n]; };
function wrongWay(n, e) {
  const m = G.rail[n]; if (m !== SEG_EW && m !== SEG_NS) return false;
  if (occ[n] && occ[n].k === 's') return false; // any free platform is fine in a station
  return parTrack(n, (e + 1) % 4) && !parTrack(n, (e + 3) % 4);
}
// Search over (tile, heading), cheapest first (each tile costs 1, more on the left track). Returns the tiles to
// drive through, ending at the far end of a platform. With next (the stop after st) the train picks a platform
// it can leave towards next – going on, or turned round.
// In a switch or X-over a train changes track and goes on the same way. It never turns back inside it (it used
// to, and came back through the station it had just left: two trains doing that from either side locked each
// other). It turns round at the platform instead. Only when there is no other way at all is HAIRPIN set.
let HAIRPIN = false;
function railRoute(start, hd, st, needFree, self, strict, next, avoid) {
  const set = stationTileSet(st), buf = rrBuf(), hop = buf.hop, via = buf.via, seen = buf.seen, stamp = buf.stamp, prev = buf.prev, dist = buf.dist;
  const goal = (t, d) => set.has(t) && !(set.has(stepT(t, d)) && linked(t, d));
  const busy = needFree || strict ? busySections(self) : null, sec = busy || avoid ? sections() : null;
  const free = t => !needFree || !(sec[t] >= 0 ? busy.has(sec[t]) : tileTakenByOther(t, self));
  const blocked = t => (strict && (sec[t] >= 0 ? sec[t] !== sec[start] && busy.has(sec[t]) : tileTakenByOther(t, self)))
    || (!!avoid && sec[t] >= 0 && sec[t] !== sec[start] && avoid.has(sec[t])); // keep out of these blocks
  const needW = !!(self && self.type === 'tag' && needsWire(self)); // electric trains only go under wires
  const look = next && next !== st ? next : null; let spare = null;
  const noWrong = WRONG_WAY > 0 && (strict || !!avoid); // a way round a train never goes along the left track, towards trains coming the other way
  const s0 = start * 4 + hd; seen[s0] = stamp; dist[s0] = 0; const bk = [[s0]];
  for (let c = 0; c < bk.length; c++) {
    const B = bk[c]; if (!B) continue;
    for (let h = 0; h < B.length; h++) {
      const s = B[h]; if (dist[s] !== c) continue; // found again later at a lower cost
      const t = s >> 2, d = s & 3;
      if (s !== s0 && goal(t, d) && free(t)) {
        const path = []; for (let q = s; q !== s0; q = prev[q]) { path.push(q >> 2); if (hop[q] === stamp) path.push(via[q]); } path.reverse();
        if (!look || canLeave(t, d, set, look, self)) { path.leaves = true; rrDepth--; return path; }
        if (!spare) spare = path; // this platform is a dead end for the next stop; keep looking for a better one
      }
      for (let e = 0; e < 4; e++) {
        if (e === oppD(d) || !hasSeg(G.rail[t], oppD(d), e)) continue;
        const n = stepT(t, e); if (n < 0 || !touches(G.rail[n], oppD(e)) || blocked(n) || (needW && !wired(n))) continue;
        const q = !HAIRPIN && e !== d ? squareAt(t) : null;
        if (q && squareAt(n) === q && d % 2 === q.go % 2) { // over to the other track of the square, and on the same way
          if (!hasSeg(G.rail[n], oppD(e), d)) continue;
          const m = stepT(n, d); if (m < 0 || !touches(G.rail[m], oppD(d)) || blocked(m) || (needW && !wired(m))) continue;
          const w2 = wrongWay(m, d); if (w2 && noWrong) continue;
          const ms = m * 4 + d, md = c + 2 + (w2 ? WRONG_WAY : 0); if (seen[ms] === stamp && dist[ms] <= md) continue;
          seen[ms] = stamp; dist[ms] = md; prev[ms] = s; hop[ms] = stamp; via[ms] = n; (bk[md] || (bk[md] = [])).push(ms); continue;
        }
        const ww = wrongWay(n, e); if (ww && noWrong) continue;
        const ns = n * 4 + e, nd = c + 1 + (ww ? WRONG_WAY : 0);
        if (seen[ns] === stamp && dist[ns] <= nd) continue;
        seen[ns] = stamp; hop[ns] = 0; dist[ns] = nd; prev[ns] = s; (bk[nd] || (bk[nd] = [])).push(ns);
      }
    }
  }
  rrDepth--;
  return spare;
}
// From the end of a platform (tile t, heading d) can a train get to station nx – straight on, or after turning round?
function canLeave(t, d, set, nx, self) {
  if (railRoute(t, d, nx, false, self)) return true;
  let b = t; while (set.has(stepT(b, oppD(d))) && linked(b, oppD(d))) b = stepT(b, oppD(d)); // the other end of the platform
  return !!railRoute(b, oppD(d), nx, false, self);
}
const nextStop = v => { if (!v.orders || v.orders.length < 2) return null; return stById(v.orders[(v.ord + 1) % v.orders.length]) || null; };
// Shunting: a train that cannot get to its stop from where it stands (say it is on a platform whose far end has
// no track) drives out onto plain track clear of the switches, turns round there and tries again.
function shuntPath(v, tgt, nx) {
  const start = idx(Math.floor(v.px), Math.floor(v.py)), L = Math.ceil(trainLen(v) / TS) + 1;
  const needW = needsWire(v), seen = new Uint8Array(N * N * 4), prev = new Int32Array(N * N * 4).fill(-1), dist = new Uint16Array(N * N * 4);
  const s0 = start * 4 + v.hd, q = [s0]; seen[s0] = 1; let checks = 0;
  for (let h = 0; h < q.length && checks < 80; h++) {
    const s = q[h], t = s >> 2, d = s & 3; if (dist[s] > 40) continue;
    for (let e = 0; e < 4; e++) {
      if (e === oppD(d) || !hasSeg(G.rail[t], oppD(d), e)) continue;
      const n = stepT(t, e); if (n < 0 || !touches(G.rail[n], oppD(e)) || (needW && !wired(n))) continue;
      const ns = n * 4 + e; if (seen[ns]) continue;
      seen[ns] = 1; prev[ns] = s; dist[ns] = dist[s] + 1; q.push(ns);
      if (dist[ns] <= L) continue;
      const path = []; for (let c = ns; c !== s0; c = prev[c]) path.push(c >> 2); path.reverse();
      const tail = path.slice(-L - 1); if (tail.some(i => isJunction(i) || isDiag(i))) continue; // the whole train must be clear of the switches
      checks++;
      const back = tail[0], hdBack = oppD(e); // after turning round the last wagon, standing here, leads
      const p2 = railRoute(back, hdBack, tgt, false, v, false, nx);
      if (p2) return path;
    }
  }
  return null;
}
// A train in the depot only drives out when the first tiles outside are free, so trains leave one at a time.
function depotExitFree(v) {
  const dep = depById(v.inDepot); if (!dep) return true;
  let t = idx(dep.x, dep.y), d = v.hd != null && linked(t, v.hd) ? v.hd : depotExit(dep); const tiles = [t];
  for (let k = 0; k < 4; k++) { if (!linked(t, d)) break; t = stepT(t, d); tiles.push(t); }
  if (tiles.some(i => tileTakenByOther(i, v))) return false;
  // the plain track outside must be empty too, or the new train would meet a train already running there
  const s = sections(), busy = busySections(v);
  return !tiles.some(i => s[i] >= 0 && busy.has(s[i]));
}
// A depot can have track on both sides: a train leaves by the side where the way to its stop is shortest.
function pickDepotExit(v) {
  const dep = depById(v.inDepot); if (!dep) return;
  const i = idx(dep.x, dep.y), sides = [0, 1, 2, 3].filter(d => linked(i, d));
  if (sides.length < 2) { if (sides.length) v.hd = sides[0]; return; }
  if (v._exitDay === (G.day | 0) && sides.includes(v.hd)) return; // worked out once a day while it waits
  v._exitDay = G.day | 0;
  const tgt = v.goDepot ? depById(v.goDepot) : stById(v.orders[v.ord]); if (!tgt) return;
  let best = null;
  for (const d of sides) { rrDepth = 0; const p = railRoute(i, d, tgt, false, v, false, nextStop(v)); if (p && (!best || p.length < best.len)) best = { d, len: p.length }; }
  if (best) v.hd = best.d;
  v.dir = Math.atan2(DIRS[v.hd][1], DIRS[v.hd][0]); v.lastT = i;
}
// The way out of a depot: the side where track continues.
function depotExit(dep) { const i = idx(dep.x, dep.y); for (let d = 0; d < 4; d++) if (linked(i, d)) return d; return G.rail[i] & SEG_NS ? 0 : 1; }
function trainPath(v, tgt, strict) {
  rrDepth = 0; // a fresh start for the route searches
  let here = idx(Math.floor(v.px), Math.floor(v.py));
  // inside a tunnel there is no track under the train: find the way from the tunnel mouth in front of it
  if (!G.rail[here] && typeof underground === 'function') { const tn = underground(v.px, v.py, v.dir); if (tn) { const fwd = Math.cos(v.dir) * DIRS[tn.d][0] + Math.sin(v.dir) * DIRS[tn.d][1] > 0; here = fwd ? tn.b : tn.a; v.hd = fwd ? tn.d : oppD(tn.d); v.lastT = here; } }
  if (strict) return railRoute(v.lastT >= 0 ? v.lastT : here, v.hd, tgt, true, v, true); // only a way round busy track, never turn round
  v.resSec = null;
  const nx = nextStop(v), find = h => { const a = railRoute(h, v.hd, tgt, true, v, false, nx); if (a && a.leaves) return a; const b = railRoute(h, v.hd, tgt, false, v, false, nx); return b && b.leaves ? b : a || b; };
  let p = find(here);
  if (!p && v.trail.length > 2) { // turn round: the last wagon becomes the front
    reverseTrain(v);
    const c = Math.cos(v.dir), s = Math.sin(v.dir); v.hd = Math.abs(c) > Math.abs(s) ? (c > 0 ? 1 : 3) : (s > 0 ? 2 : 0);
    const h2 = idx(Math.floor(v.px), Math.floor(v.py)); v.lastT = h2;
    p = find(h2);
  }
  if (!p && v.trail.length > 2) { const sp = shuntPath(v, tgt, nx); if (sp) { v.shunt = true; v.status = 'Shunting to turn round'; return sp; } }
  if (!p) { HAIRPIN = true; try { p = find(v.lastT >= 0 ? v.lastT : here); } finally { HAIRPIN = false; } } // no other way: turn in a switch after all
  return p;
}

// ---------- 🚦 the signals you placed: red when the block behind is taken or a train waits there ----------
function pushSignals(D, vis) {
  const sg = sigSet(); if (!sg.size) return;
  const s = sections(), busy = busySections(null), waiting = new Set();
  for (const u of G.vehicles) if (u.redAt != null) waiting.add(u.redAt);
  for (const S of sg) {
    if (!isSignal(S)) continue;
    const one = typeof sigFaces === 'function' ? sigFaces(S) : null, along = one != null ? [one] : G.rail[S] === SEG_EW ? [1, 3] : [0, 2];
    for (const go of along) {
      const fx_ = DIRS[go][0], fy = DIRS[go][1], rx = -fy, ry = fx_;
      const px = S % N + 0.5 - fx_ * 0.3 + rx * 0.22, py = ((S / N) | 0) + 0.5 - fy * 0.3 + ry * 0.22;
      if (!vis(iso(px, py))) continue;
      const ahead = stepT(S, go), from = stepT(S, oppD(go)), sec = ahead >= 0 ? s[ahead] : -1;
      const red = (sec >= 0 && !secJ[sec] && busy.has(sec)) || waiting.has(from);
      // the lights face the trains coming in (against go): turned away from us, only the back shows
      const [u0, v0] = rotPt(px, py), [u1, v1] = rotPt(px - fx_, py - fy), back = (u1 - u0) + (v1 - v0) < 0;
      D.push({ d: depth(px, py), fn: () => drawSignal(px, py, red, back) });
    }
  }
}
function drawSignal(px, py, red, back) {
  const b = iso(px, py), top = iso(px, py, 16);
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(top.x, top.y); ctx.stroke();
  ctx.fillStyle = '#141414'; ctx.fillRect(top.x - 2.5, top.y - 7, 5, 9);
  if (back) { ctx.fillStyle = '#3a3a3a'; ctx.fillRect(top.x - 1.8, top.y - 6.3, 3.6, 7.6); return; } // the back of the signal box: no lights
  ctx.fillStyle = red ? '#ff4a3a' : '#3a2a2a'; ctx.beginPath(); ctx.arc(top.x, top.y - 4.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = red ? '#2a3a2a' : '#5aff6a'; ctx.beginPath(); ctx.arc(top.x, top.y - 0.5, 1.7, 0, Math.PI * 2); ctx.fill();
  if (!red) { ctx.fillStyle = 'rgba(90,255,106,.25)'; ctx.beginPath(); ctx.arc(top.x, top.y - 0.5, 4, 0, Math.PI * 2); ctx.fill(); }
}

// ---------- level crossings: barriers come down and lights flash when a train is near ----------
// A train that has stood still for a day – at a station, at a red signal – only shuts the crossings it stands on:
// otherwise trams, buses and trucks could wait there for months.
const crossStill = new WeakMap();
function crossStands(u) {
  const c = crossStill.get(u); if (!c || c.x !== u.px || c.y !== u.py || c.d > G.day) { crossStill.set(u, { x: u.px, y: u.py, d: G.day }); return false; }
  return G.day - c.d > 1;
}
function closedCrossings() {
  const out = new Set(), near = new Set();
  // barriers close when a train is within two tiles, so cars already on the crossing get off in time
  for (const u of G.vehicles) if (u.type === 'tag') for (const t of trainTiles(u)) { near.add(t); if (crossStands(u)) continue; for (let d = 0; d < 4; d++) { const n = stepT(t, d); if (n >= 0) { near.add(n); const n2 = stepT(n, d); if (n2 >= 0) near.add(n2); } } }
  for (const t of near) if (G.road[t] && G.rail[t] && !(G.bridges && G.bridges.length && bridgeAt(t))) out.add(t); // under a bridge nobody waits
  return out;
}
const barrierAnim = {}; let crossList = [], crossAt = 0, crossG = null;
function pushCrossings(D, vis, dt) {
  const closed = G._closed instanceof Set ? G._closed : new Set(), blink = Math.floor(performance.now() / 400) % 2;
  const now = performance.now(); // the whole map is only searched twice a second
  if (crossG !== G || now - crossAt > 500) { crossG = G; crossAt = now; crossList = []; for (let i = 0; i < N * N; i++) if (G.road[i] && G.rail[i]) crossList.push(i); }
  for (const i of crossList) {
    if (!G.road[i] || !G.rail[i] || (G.bridges && G.bridges.length && bridgeAt(i))) continue;
    const x = i % N, y = (i / N) | 0; if (!vis(iso(x + 0.5, y + 0.5))) continue;
    const shut = closed.has(i), a = barrierAnim[i] === undefined ? (shut ? 1 : 0) : barrierAnim[i];
    barrierAnim[i] = Math.max(0, Math.min(1, a + (shut ? 1 : -1) * dt * 1.6));
    const roadAlongX = !!(G.rail[i] & SEG_NS); // the road runs across the track
    // one barrier on each side of the track, standing at the right-hand edge of the road
    const posts = roadAlongX ? [[0.18, 0.8, 0, -1], [0.82, 0.2, 0, 1]] : [[0.2, 0.18, 1, 0], [0.8, 0.82, -1, 0]];
    for (const [u, v, ax, ay] of posts) {
      const px = x + u, py = y + v;
      D.push({ d: depth(px, py), fn: () => drawBarrier(px, py, ax, ay, barrierAnim[i], shut, blink) });
    }
  }
}
function drawBarrier(px, py, ax, ay, down, shut, blink) {
  const base = iso(px, py), top = iso(px, py, 12);
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
  // warning lights on the post
  for (const k of [0, 1]) { ctx.fillStyle = shut && blink === k ? '#ff3a2a' : '#4a2020'; ctx.beginPath(); ctx.arc(top.x + (k ? 2.5 : -2.5), top.y + 2, 1.6, 0, Math.PI * 2); ctx.fill(); }
  // the arm: 0.6 tiles long, swings from straight up to across the road
  const ang = (1 - down) * Math.PI / 2, L = 0.6, hz = Math.cos(ang) * L, up = Math.sin(ang) * L * 32;
  const p0 = iso(px, py, 9), p1 = iso(px + ax * hz, py + ay * hz, 9 + up);
  const n = 6; ctx.lineWidth = 2.5;
  for (let k = 0; k < n; k++) {
    ctx.strokeStyle = k % 2 ? '#ffffff' : '#e03a2a'; ctx.beginPath();
    ctx.moveTo(p0.x + (p1.x - p0.x) * k / n, p0.y + (p1.y - p0.y) * k / n); ctx.lineTo(p0.x + (p1.x - p0.x) * (k + 1) / n, p0.y + (p1.y - p0.y) * (k + 1) / n); ctx.stroke();
  }
}

// ---------- freight station look: loading platforms, crates and a gantry crane ----------
function freightSprite(hz, crane) {
  return sprite('fr' + (hz ? 1 : 0) + (crane ? 1 : 0), TW + 12, 120, 120 - TH / 2 - 4, g => {
    if (crane) {
      const legs = hz ? [[-0.05, -0.46], [-0.05, 0.46]] : [[-0.46, -0.05], [0.46, -0.05]];
      for (const [u, v] of legs) block(g, u - 0.025, v - 0.025, u + 0.025, v + 0.025, 0, 26, '#f2c14e');
      if (hz) block(g, -0.08, -0.48, -0.02, 0.48, 26, 3, '#f2c14e'); else block(g, -0.48, -0.08, 0.48, -0.02, 26, 3, '#f2c14e');
      block(g, -0.06, -0.06, 0.0, 0.0, 14, 12, '#555');
    }
  });
}

// ---------- freight waiting to be picked up, or just delivered, stands in heaps beside the station ----------
// The more there is, the more tiles of the station get a heap: coal heaps, stacked logs, grain sacks, goods crates.
function freightPileAt(st, x, y) {
  const amt = {};
  for (const c in CARGO) if (c !== 'pass') { const n = Math.max(st.cargo[c] || 0, (st.got && st.got[c]) || 0); if (n >= 1) amt[c] = n; }
  const list = Object.keys(amt).sort((a, b) => amt[b] - amt[a]); if (!list.length) return null;
  const slots = [];
  for (const c of list) { const lv = amt[c] >= 80 ? 3 : amt[c] >= 30 ? 2 : 1; for (let k = 0; k < lv; k++) slots.push(c); }
  const L = stationLayout(st, x, y);
  if (L.b !== L.w - 1) return null; // the heaps stand along the outer side of the station
  const c = slots[L.a]; if (!c) return null;
  const vd = viewDir(st.dir === 1 ? 1 : 2); // the outer side, as seen in the turned view
  return { c, vd, far: vd === 0 || vd === 3 };
}
function cargoPileSprite(vd, c) {
  return sprite('cp' + vd + c, TW + 12, 120, 120 - TH / 2 - 4, g => {
    const box = (al0, al1, ac0, ac1, z0, h, col, top) => sideBox(g, vd, al0, al1, ac0, ac1, z0, h, col, top);
    if (c === 'kol') { // a black heap
      box(-0.4, 0.4, 0.26, 0.49, 0, 3, '#2b2b2b'); box(-0.3, 0.3, 0.29, 0.47, 3, 3, '#333'); box(-0.18, 0.18, 0.32, 0.44, 6, 2.5, '#3c3c3c');
    } else if (c === 'timmer') { // stacked logs
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { const ac = 0.29 + k * 0.065 + r * 0.032; box(-0.4, 0.4, ac, ac + 0.055, r * 3, 3, '#8b5a2b', '#d8b07a'); }
    } else if (c === 'spannmal') { // grain sacks
      for (let r = 0; r < 2; r++) for (let k = 0; k < 4 - r; k++) { const al = -0.33 + k * 0.2 + r * 0.1; box(al - 0.08, al + 0.08, 0.3, 0.46, r * 4, 4, '#e0c070'); }
    } else { // goods crates
      const cols = ['#a0703a', '#6a7a8a', '#c0603a', '#5a8a5a'];
      for (let k = 0; k < 3; k++) { const al = -0.3 + k * 0.3; box(al - 0.1, al + 0.1, 0.28, 0.47, 0, 7, cols[k]); }
      box(-0.12, 0.08, 0.3, 0.45, 7, 6, cols[3]);
    }
  });
}

// ---------- 🧭 Connect: the game finds a way for new track between two stations ----------
let connectA = null, routeDraft = null;
// Where new track may leave a station: the platform ends that lead nowhere yet.
function stationEnds(st) {
  const out = [];
  for (const t of st.tiles || []) for (const d of openSides(t)) { const n = stepT(t, d); if (n >= 0) out.push({ pe: t, side: d, n }); }
  return out;
}
// How dear it is to lay one tile of new track entering by side inS and leaving by side outS (-1 = not possible).
function layCost(i, inS, outS) {
  if (i < 0 || G.terrain[i] === 1 || occ[i]) return -1;
  const straight = inS === oppD(outS), m = G.rail[i];
  if (m) return straight && isPlainStraight(m) && !touches(m, inS) && !G.road[i] ? 4 : -1; // crossing straight over
  if (G.road[i]) return straight ? 3 : -1; // level crossing
  return 1 + (G.terrain[i] === 2 ? 0.6 : 0) + (straight ? 0 : 0.9);
}
function connectRoute(A, B) {
  const S = N * N * 4, dist = new Float64Array(S).fill(Infinity), prev = new Int32Array(S).fill(-1), heap = [];
  const push = (c, s) => { heap.push([c, s]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const starts = new Map();
  for (const e of stationEnds(A)) { const s = e.n * 4 + e.side; if (dist[s] > 0) { dist[s] = 0; starts.set(s, e.pe); push(0, s); } }
  let best = null;
  while (heap.length) {
    const [c, s] = pop(); if (c > dist[s]) continue;
    if (best && c >= best.c) break;
    const t = s >> 2, h = s & 3;
    for (const out of [h, (h + 1) % 4, (h + 3) % 4]) {
      const k = layCost(t, oppD(h), out); if (k < 0) continue;
      const n = stepT(t, out); if (n < 0) continue;
      const nc = c + k, ns = n * 4 + out;
      if (B.tiles.includes(n) && openSides(n).includes(oppD(out))) { if (!best || nc < best.c) best = { c: nc, s, end: n }; continue; }
      if (nc < dist[ns]) { dist[ns] = nc; prev[ns] = s; push(nc, ns); }
    }
  }
  if (!best) return null;
  const tiles = [best.end]; let s = best.s;
  while (s >= 0) { tiles.push(s >> 2); if (starts.has(s)) { tiles.push(starts.get(s)); break; } s = prev[s]; }
  tiles.reverse();
  if (new Set(tiles).size !== tiles.length) return null; // the way would cross itself
  return tiles;
}
function connectTap(x, y) {
  const st = stationAt(x, y);
  if (!st || st.net !== 'rail') return toast('Tap a train station 🚉 or freight station 🏗️');
  if (!connectA || connectA === st) { connectA = st; routeDraft = null; return toast(`From <b>${esc(st.name)}</b> – now tap the station to join it to`, 3500); }
  const A = connectA, B = st; connectA = null;
  if (!stationEnds(A).length || !stationEnds(B).length) return toast('All ends of ' + (stationEnds(A).length ? B.name : A.name) + ' already have track – lay this one yourself', 4000);
  const tiles = connectRoute(A, B);
  if (!tiles) return toast('No free way found between ' + A.name + ' and ' + B.name + ' – water, houses or other things are in the way', 4500);
  const plan = railPlan(tiles), cost = plan.reduce((a, p) => a + p.cost, 0);
  routeDraft = { tiles, a: A, b: B, cost, len: tiles.length - 2 };
  centerOn(Math.round((A.x + B.x) / 2), Math.round((A.y + B.y) / 2));
  openPanel(() => {
    const r = routeDraft; if (!r) return null;
    return {
      html: `<h3>🧭 New track</h3>
      <div class="row"><b>${esc(r.a.name)}</b> → <b>${esc(r.b.name)}</b></div>
      <div class="row">${r.len} tiles of track · Cost: <b class="acc">${fmt(r.cost)}</b>${G.money < r.cost ? ' · <span class="neg">not enough money</span>' : ''}</div>
      <div class="row muted">The green line shows the way. It goes round water and houses and only crosses roads and other track straight over.</div>
      <div class="row grid"><button class="chip" data-a="cancel">Cancel</button><button class="chip on" data-a="ok">Build track</button></div>`,
      h: { cancel: () => { routeDraft = null; closePanel(); }, ok: () => { const t = routeDraft.tiles; routeDraft = null; closePanel(); railCommit(t); } },
    };
  }, true);
}
function drawConnect() {
  if (connectA) for (const i of connectA.tiles || []) { quadPath(i % N, (i / N) | 0, i % N + 1, ((i / N) | 0) + 1); ctx.fillStyle = 'rgba(255,220,80,.45)'; ctx.fill(); }
  if (routeDraft) for (const i of routeDraft.tiles) { quadPath(i % N, (i / N) | 0, i % N + 1, ((i / N) | 0) + 1); ctx.fillStyle = 'rgba(90,255,90,.45)'; ctx.fill(); }
}

// ---------- 2️⃣ Double track: one drag lays two tracks side by side ----------
// The second track runs on the tiles beside the first (on whichever side fits best). Near both ends an
// X-over joins them, so trains can change track before a station and meet without waiting.
function railDouble(A) {
  if (A.length < 2) return null;
  const d0 = dirBetween(A[0], A[1]), d1 = dirBetween(A[A.length - 2], A[A.length - 1]), xFirst = A[0] % N !== A[1] % N;
  const pos = i => ({ x: i % N, y: (i / N) | 0 });
  let best = null;
  for (const turn of [1, 3]) { // 1 = right of the drag, 3 = left
    const n0 = DIRS[(d0 + turn) % 4], n1 = DIRS[(d1 + turn) % 4], a = pos(A[0]), b = pos(A[A.length - 1]);
    const s = { x: a.x + n0[0], y: a.y + n0[1] }, e = { x: b.x + n1[0], y: b.y + n1[1] };
    if (!inb(s.x, s.y) || !inb(e.x, e.y)) continue;
    const B = lineTiles(s, e, xFirst);
    if (B.some(i => A.includes(i))) continue;
    const bad = railPlan(B).filter(p => !p.ok).length;
    if (!best || bad < best.bad) best = { B, bad, side: (d0 + turn) % 4 };
  }
  return best;
}
// The 2 x 2 spots near each end where an X-over can join the two tracks once they are laid.
function doubleXovers(A, side, laid) {
  const out = [], len = A.length; if (len < 6) return out;
  const fits = k => {
    const a1 = A[k], a2 = A[k + 1]; if (a1 == null || a2 == null) return null;
    const go = dirBetween(a1, a2), axis = straightBit(go);
    if (go % 2 === side % 2) return null; // only where the tracks run straight side by side
    if (k > 0 && dirBetween(A[k - 1], a1) !== go) return null;
    if (k + 2 < len && dirBetween(a2, A[k + 2]) !== go) return null;
    const q = makeSquare(a1, go, side); if (!q) return null;
    if (laid && ![q.a1, q.a2, q.b1, q.b2].every(t => plainStraight(t, axis))) return null;
    return q;
  };
  const tryFrom = ks => { for (const k of ks) { const q = fits(k); if (q) return q; } return null; };
  const first = tryFrom([2, 3, 4, 1]), last = len >= 12 ? tryFrom([len - 4, len - 5, len - 6, len - 3]) : null;
  if (first) out.push(first);
  if (last && !(first && Math.abs(A.indexOf(last.a1) - A.indexOf(first.a1)) < 3)) out.push(last);
  return out;
}
function doublePreview(A) {
  const D = railDouble(A); if (!D) return null;
  const pA = railPlan(A), pB = railPlan(D.B), x = doubleXovers(A, D.side, false).length * RAIL_COST.xover;
  return { D, pA, pB, cost: pA.reduce((s, p) => s + p.cost, 0) + pB.reduce((s, p) => s + p.cost, 0) + x };
}
function railCommit2(A, confirmed) {
  const P = doublePreview(A);
  if (!P) { toast('Drag from tile to tile to lay double track'); return; }
  if (P.cost > G.money) { toast('Not enough money! Need ' + fmt(P.cost)); return; }
  const all = [...P.pA, ...P.pB], houses = all.filter(p => p.house).length, trees = all.filter(p => p.trees).length;
  if (!confirmed && (houses || trees)) {
    const lines = []; if (houses) lines.push(`🏠 ${houses} ${houses === 1 ? 'building' : 'buildings'} (moved)`); if (trees) lines.push(`🌲 ${trees} ${trees === 1 ? 'tile' : 'tiles'} of trees`);
    askConfirm({ title: 'This removes something', lines, note: houses ? `Houses are moved to a new spot nearby (within ${MOVE_RADIUS} tiles).` : '', cost: P.cost, ok: 'Build', onOk: () => railCommit2(A, true) });
    return;
  }
  railCommit(A, true, true); railCommit(P.D.B, true, true);
  let xo = 0;
  for (const q of doubleXovers(A, P.D.side, true)) {
    if (G.money < RAIL_COST.xover) break;
    spend(RAIL_COST.xover); q.type = 'xover';
    const bits = squareBits(q); G.rail[q.a1] |= bits.a1; G.rail[q.b1] |= bits.b1;
    G.squares.push(q); rebuildSquares(); xo++;
    for (const t of [q.a1, q.a2, q.b1, q.b2]) redrawAround(t % N, (t / N) | 0);
  }
  secOf = null;
  toast(`2️⃣ Double track built${xo ? ` with ${xo} X-over${xo > 1 ? 's' : ''} so trains can change track` : ''}`);
}

// ---------- passenger station look, by how many tracks it has ----------
//  1 track : one platform on one side, lamps, no house
//  2 tracks: a platform on each outer side and a small wooden station house
//  3 tracks: a side platform with a big brick station house, and an island platform between the other two tracks
//  4 tracks: two island platforms under a glass train shed, with an office building over the station
const PLAT_EDGES = { 1: [1], 2: [0, 2], 3: [0, 2], 4: [1, 3] }; // edge k lies between track k-1 and track k
function stationLayout(st, x, y) {
  const dir = st.dir || 0, a = dir === 0 ? x - st.x : y - st.y, b = dir === 0 ? y - st.y : x - st.x, w = st.w || 1, E = PLAT_EDGES[w] || [1];
  const mDir = dir === 0 ? 0 : 3, pDir = dir === 0 ? 2 : 1, sides = [];
  if (E.includes(b)) sides.push({ d: mDir, edge: b });
  if (E.includes(b + 1)) sides.push({ d: pDir, edge: b + 1 });
  return { a, b, w, sides, len: st.len || STATION_LEN };
}
// The ground of a passenger station tile: the whole tile is paved, the track runs in a gravel bed
// with a yellow safety line on both sides – no grass left between the platforms.
function drawStationBed(st, x, y, X, Y) {
  const hz = railHoriz(x, y);
  sx.fillStyle = '#c4beb0'; sx.fillRect(X, Y, TS, TS);
  sx.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 4; k < TS; k += 6) { sx.fillRect(X + k, Y, 0.7, TS); sx.fillRect(X, Y + k, TS, 0.7); } // paving slabs
  const bw = 12, b0 = 16 - bw / 2, bed = hz ? [X, Y + b0, TS, bw] : [X + b0, Y, bw, TS];
  sx.fillStyle = '#8a8070'; sx.fillRect(...bed);
  for (let k = 0; k < 16; k++) { const u = hash(x * 13 + k, y * 7 + 2), v = hash(x * 5 + 2, y * 11 + k); sx.fillStyle = k % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.18)'; sx.fillRect(bed[0] + u * (bed[2] - 1), bed[1] + v * (bed[3] - 1), 1, 1); } // gravel
  sx.fillStyle = '#f0d84a';
  if (hz) { sx.fillRect(X, Y + b0 - 1.2, TS, 1.2); sx.fillRect(X, Y + b0 + bw, TS, 1.2); } else { sx.fillRect(X + b0 - 1.2, Y, 1.2, TS); sx.fillRect(X + b0 + bw, Y, 1.2, TS); }
}
// Platforms on the ground layer.
function drawPlatforms(st, x, y, X, Y) {
  drawStationBed(st, x, y, X, Y);
}
const viewDir = d => { const [dx, dy] = rotVec(DIRS[d][0], DIRS[d][1]); return DIRS.findIndex(([a, b]) => a === dx && b === dy); };
// A box on platform side vd: along = along the track, across = from the tile middle out towards that side.
function sideBox(g, vd, al0, al1, ac0, ac1, z0, h, col, top) {
  let u0, u1, v0, v1;
  if (vd % 2 === 0) { u0 = al0; u1 = al1; const s = vd === 0 ? -1 : 1; v0 = Math.min(s * ac0, s * ac1); v1 = Math.max(s * ac0, s * ac1); }
  else { v0 = al0; v1 = al1; const s = vd === 3 ? -1 : 1; u0 = Math.min(s * ac0, s * ac1); u1 = Math.max(s * ac0, s * ac1); }
  block(g, u0, v0, u1, v1, z0, h, col, top);
}
const SPR = [TW + 16, 130, 130 - TH / 2 - 4];
function lampsSprite(vd) {
  return sprite('pl' + vd, ...SPR, g => {
    for (const al of [-0.3, 0.3]) { sideBox(g, vd, al - 0.015, al + 0.015, 0.36, 0.39, 0, 13, '#4a4a4a'); sideBox(g, vd, al - 0.04, al + 0.04, 0.33, 0.42, 13, 2.5, '#f6dc7a'); }
    sideBox(g, vd, -0.08, 0.08, 0.38, 0.45, 0, 4, '#7a5a3a'); // a bench
  });
}
function canopySprite(vd, col = '#a0322a') {
  return sprite('pc' + vd + col, ...SPR, g => {
    for (const al of [-0.35, 0.35]) sideBox(g, vd, al - 0.015, al + 0.015, 0.4, 0.43, 0, 13, '#555');
    sideBox(g, vd, -0.5, 0.5, 0.22, 0.5, 13, 2.5, col);
  });
}
function smallHouseSprite(vd) {
  return sprite('ph' + vd, ...SPR, g => {
    sideBox(g, vd, -0.34, 0.34, 0.25, 0.49, 0, 11, '#e2cf9e');
    sideBox(g, vd, -0.06, 0.06, 0.245, 0.25, 0, 7, '#6a4a2a'); // door
    for (const al of [-0.22, 0.2]) sideBox(g, vd, al - 0.05, al + 0.05, 0.245, 0.25, 4, 4, '#8ab0d0');
    sideBox(g, vd, -0.38, 0.38, 0.22, 0.5, 11, 2, '#7a3b2a'); // roof
    sideBox(g, vd, -0.36, 0.36, 0.3, 0.44, 13, 2.5, '#6a3022');
    sideBox(g, vd, 0.2, 0.26, 0.38, 0.44, 13, 6, '#8a4a3a'); // chimney
  });
}
function brickHouseSprite(vd) {
  return sprite('pb' + vd, ...SPR, g => {
    sideBox(g, vd, -0.48, 0.48, 0.23, 0.5, 0, 17, '#a5543a');
    sideBox(g, vd, -0.48, 0.48, 0.225, 0.23, 7.5, 1.2, '#e8dcc8'); // stone band
    for (let al = -0.36; al <= 0.37; al += 0.18) { sideBox(g, vd, al - 0.04, al + 0.04, 0.225, 0.23, 2, 4.5, '#f0d080'); sideBox(g, vd, al - 0.04, al + 0.04, 0.225, 0.23, 10.5, 4.5, '#f0d080'); }
    sideBox(g, vd, -0.08, 0.08, 0.225, 0.23, 0, 6, '#4a2a1a'); // door
    sideBox(g, vd, -0.5, 0.5, 0.21, 0.5, 17, 2, '#4a4f5a'); // slate roof
    sideBox(g, vd, -0.46, 0.46, 0.3, 0.42, 19, 3, '#3e434d');
    sideBox(g, vd, -0.07, 0.07, 0.21, 0.27, 17, 9, '#a5543a'); // clock gable
    sideBox(g, vd, -0.045, 0.045, 0.205, 0.21, 20, 4, '#f4f0e0');
  });
}
// The glass shed: every track gets its own glass gable on steel frames.
function glassRoofSprite(hz) {
  return sprite('pg' + (hz ? 1 : 0), ...SPR, g => {
    const p = hz ? (al, ac, z) => P(al, ac, z) : (al, ac, z) => P(ac, al, z), Z = 24, R = 30;
    for (const al of [-0.45, 0.45]) for (const ac of [-0.48, 0.48]) { const [a, b] = hz ? [al, ac] : [ac, al]; block(g, a - 0.02, b - 0.02, a + 0.02, b + 0.02, 0, Z, '#5a6470'); }
    poly(g, [p(-0.5, -0.5, Z), p(0.5, -0.5, Z), p(0.5, 0, R), p(-0.5, 0, R)], 'rgba(185,215,235,.42)');
    poly(g, [p(-0.5, 0, R), p(0.5, 0, R), p(0.5, 0.5, Z), p(-0.5, 0.5, Z)], 'rgba(160,195,220,.5)');
    g.strokeStyle = 'rgba(70,80,95,.9)'; g.lineWidth = 1;
    for (let al = -0.5; al <= 0.51; al += 0.25) { g.beginPath(); const a = p(al, -0.5, Z), b = p(al, 0, R), c = p(al, 0.5, Z); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.stroke(); }
    g.beginPath(); g.moveTo(...p(-0.5, 0, R)); g.lineTo(...p(0.5, 0, R)); g.stroke();
  });
}
// ---------- brick arches for the big station ----------
// f(u, z) gives a point on a flat wall: u across the wall, z up. An arch is centred on c with half width hw,
// straight sides up to zs and a round top that rises rise more.
function archPts(f, c, hw, zs, rise, z0 = 0) {
  const pts = [f(c - hw, z0)];
  for (let k = 0; k <= 12; k++) { const t = Math.PI - k * Math.PI / 12; pts.push(f(c + hw * Math.cos(t), zs + rise * Math.sin(t))); }
  pts.push(f(c + hw, z0)); return pts;
}
function archHole(g, f, c, hw, zs, rise, col) { poly(g, archPts(f, c, hw, zs, rise), col); }
function archRing(g, f, c, hw, zs, rise, col) {
  const p = archPts(f, c, hw, zs, rise).slice(1, -1);
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(...p[0]); for (const q of p) g.lineTo(...q); g.stroke();
  const k = f(c, zs + rise); g.fillStyle = col; g.fillRect(k[0] - 1.2, k[1] - 1.6, 2.4, 3); // keystone
}
// A flat brick wall from u0 to u1 with open arches in it (you see through them).
function archWall(g, f, u0, u1, zTop, arches, col) {
  g.beginPath(); const out = [f(u0, 0), f(u1, 0), f(u1, zTop), f(u0, zTop)];
  g.moveTo(...out[0]); for (const q of out) g.lineTo(...q); g.closePath();
  for (const a of arches) { const p = archPts(f, ...a); g.moveTo(...p[0]); for (const q of p) g.lineTo(...q); g.closePath(); }
  g.fillStyle = col; g.fill('evenodd');
}
// A point on a wall standing on platform side vd, like sideBox: al along the track, ac out towards that side.
const sidePt = (vd, al, ac, z) => vd % 2 === 0 ? P(al, (vd === 0 ? -1 : 1) * ac, z) : P((vd === 3 ? -1 : 1) * ac, al, z);
// The brick side wall of the train shed: a row of open arches under the glass roof.
function shedWallSprite(vd) {
  return sprite('sw' + vd, ...SPR, g => {
    const f = (u, z) => sidePt(vd, u, 0.5, z), BR = '#a8402c', ST = '#efe6d2';
    poly(g, [f(-0.5, 0), f(0.5, 0), f(0.5, 2), f(-0.5, 2)], '#8a7a66');
    archWall(g, f, -0.5, 0.5, 24, [[0, 0.36, 9, 10, 2]], BR);
    archRing(g, f, 0, 0.36, 9, 10, ST);
    poly(g, [f(-0.5, 22), f(0.5, 22), f(0.5, 24), f(-0.5, 24)], ST); // stone coping under the glass
  });
}
// The station building over the tracks at one end of the big station: red brick in the English style of the
// early 1900s – white stone bands, tall arched windows, gables with chimneys at both ends and a clock tower.
function overBuildingSprite(hz, row, w, glass) {
  return sprite('po4' + (hz ? 1 : 0) + row + w + (glass ? 'g' : 't'), TW + 16, 170, 170 - TH / 2 - 4, g => {
    const box = (al0, al1, ac0, ac1, z0, h, col, top) => hz ? block(g, al0, ac0, al1, ac1, z0, h, col, top) : block(g, ac0, al0, ac1, al1, z0, h, col, top);
    const BR = '#a8402c', BR2 = '#94372a', ST = '#efe6d2', SL = '#4a4f5a', WIN = '#2e3a4a', LIT = '#f2d488';
    const Z = 31, H = 22, end = row === 0 || row === w - 1, outer = row === 0 ? -1 : 1;
    // brick all the way down: the trains run into the building through a tunnel arch, one for every track
    box(-0.5, 0.5, -0.5, 0.5, 0, 2, '#8a7a66');                   // stone plinth
    box(-0.5, 0.5, -0.5, 0.5, 2, Z - 2, BR);
    box(-0.505, 0.505, -0.505, 0.505, Z - 6, 1.2, ST);             // stone band over the arches
    const front = hz ? (u, z) => P(0.5, u, z) : (u, z) => P(u, 0.5, z), side = hz ? (u, z) => P(u, 0.5, z) : (u, z) => P(0.5, u, z);
    if (glass) glassEntrance(g, front, ST); // no track goes out here: a big glass entrance with doors
    else { archHole(g, front, 0, 0.32, 11, 11, '#1a1512'); archRing(g, front, 0, 0.32, 11, 11, ST); }
    for (const u of [-0.47, 0.47]) for (let z = 3; z < Z - 7; z += 5) poly(g, [front(u - 0.03, z), front(u + 0.03, z), front(u + 0.03, z + 2.5), front(u - 0.03, z + 2.5)], ST); // stone corners
    for (const u of [-0.25, 0.25]) { archHole(g, side, u, 0.07, 8, 3, WIN); archRing(g, side, u, 0.07, 8, 3, ST); }
    box(-0.5, 0.5, -0.5, 0.5, Z, 2.5, ST);                        // stone deck over the glass roof
    box(-0.5, 0.5, -0.5, 0.5, Z + 2.5, 9, BR);                    // red brick, ground floor
    box(-0.505, 0.505, -0.505, 0.505, Z + 11.5, 1.2, ST);         // stone band between the floors
    box(-0.5, 0.5, -0.5, 0.5, Z + 12.7, H - 10.2, BR);            // red brick, upper floor
    box(-0.51, 0.51, -0.51, 0.51, Z + 2.5 + H, 1.8, ST);          // cornice
    // tall windows with a white arch on top: two floors on every face
    const win = (al, ac, onAlong, z) => {
      const [a0, a1, c0, c1] = onAlong ? [al - 0.055, al + 0.055, ac, ac + Math.sign(ac) * 0.006] : [ac, ac + Math.sign(ac) * 0.006, al - 0.055, al + 0.055];
      box(Math.min(a0, a1), Math.max(a0, a1), Math.min(c0, c1), Math.max(c0, c1), z, 6.5, (row + al * 10 + z) % 3 < 1.2 ? LIT : WIN);
      box(Math.min(a0, a1) - 0.01, Math.max(a0, a1) + 0.01, Math.min(c0, c1), Math.max(c0, c1), z + 6.5, 1.4, ST);
    };
    for (const z of [Z + 4, Z + 14]) {
      for (const al of [-0.3, 0, 0.3]) { win(al, -0.5, true, z); win(al, 0.5, true, z); }
      for (const ac of [-0.25, 0.25]) { win(ac, -0.5, false, z); win(ac, 0.5, false, z); }
    }
    const top = Z + 2.5 + H + 1.8;
    if (end) {
      // a stepped slate roof with a brick gable facing out, and two chimneys
      box(-0.48, 0.48, -0.48, 0.48, top, 3, SL); box(-0.4, 0.4, -0.4, 0.4, top + 3, 3, SL); box(-0.3, 0.3, -0.3, 0.3, top + 6, 3, '#40444e');
      const ac = outer * 0.42; box(-0.22, 0.22, ac - 0.06, ac + 0.06, top, 9, BR); box(-0.24, 0.24, ac - 0.07, ac + 0.07, top + 9, 1.5, ST); box(-0.12, 0.12, ac - 0.06, ac + 0.06, top + 10.5, 4, BR); box(-0.13, 0.13, ac - 0.07, ac + 0.07, top + 14.5, 1.3, ST);
      for (const al of [-0.36, 0.36]) { box(al - 0.05, al + 0.05, -outer * 0.12 - 0.05, -outer * 0.12 + 0.05, top + 3, 12, BR2); box(al - 0.06, al + 0.06, -outer * 0.12 - 0.06, -outer * 0.12 + 0.06, top + 15, 1.5, ST); }
    } else {
      box(-0.48, 0.48, -0.48, 0.48, top, 3, SL); box(-0.38, 0.38, -0.38, 0.38, top + 3, 2.5, '#40444e');
      for (const al of [-0.45, 0.45]) for (const ac of [-0.45, 0.45]) box(al - 0.03, al + 0.03, ac - 0.03, ac + 0.03, top, 4, ST); // little stone posts on the parapet
    }
    if (row === Math.floor((w - 1) / 2)) {
      // the clock tower with a green copper spire and a flag
      const T = top + 5.5;
      box(-0.17, 0.17, -0.17, 0.17, T, 12, BR); box(-0.19, 0.19, -0.19, 0.19, T + 12, 1.3, ST); box(-0.17, 0.17, -0.17, 0.17, T + 13.3, 6.7, BR); box(-0.2, 0.2, -0.2, 0.2, T + 20, 2, ST);
      box(-0.15, 0.15, -0.15, 0.15, T + 22, 4, '#5a9a86'); box(-0.1, 0.1, -0.1, 0.1, T + 26, 4, '#4f8a78'); box(-0.05, 0.05, -0.05, 0.05, T + 30, 4, '#447a6a');
      box(-0.008, 0.008, -0.008, 0.008, T + 34, 8, '#444'); box(0.008, 0.07, -0.004, 0.004, T + 38.5, 3, '#c03030');
      // clock faces on the two faces that look at you
      const clock = (pt) => { const [cx, cy] = pt; g.fillStyle = '#f4f0e0'; g.beginPath(); g.arc(cx, cy, 2.6, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 1.8); g.moveTo(cx, cy); g.lineTo(cx + 1.3, cy + 0.4); g.stroke(); };
      clock(P(0.17, 0, T + 7)); clock(P(0, 0.17, T + 7));
    }
  });
}
// A tall arched window of glass with a row of doors at the bottom, for the end of the building where no track runs out.
function glassEntrance(g, f, ST) {
  const hw = 0.32, zs = 11, rise = 11, top = u => zs + rise * Math.sqrt(Math.max(0, 1 - (u / hw) ** 2));
  poly(g, [f(-0.4, 0), f(0.4, 0), f(0.4, 1), f(-0.4, 1)], '#cfc6b4');               // stone steps
  archHole(g, f, 0, hw, zs, rise, '#7fa6c0');
  poly(g, archPts(f, 0, hw - 0.05, zs + 1, rise - 2, 12), 'rgba(235,245,252,.35)');  // light on the upper glass
  for (let u = -0.12; u <= 0.121; u += 0.12) poly(g, [f(u - 0.06, 0), f(u + 0.045, 0), f(u + 0.045, 9), f(u - 0.06, 9)], '#f2d488'); // warm hall behind the doors
  g.strokeStyle = '#efe6d2'; g.lineWidth = 1;
  for (const u of [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24]) { g.beginPath(); g.moveTo(...f(u, 9.5)); g.lineTo(...f(u, top(u))); g.stroke(); }
  for (const z of [9.5, 15]) { g.beginPath(); g.moveTo(...f(-hw, z)); g.lineTo(...f(hw, z)); g.stroke(); }
  for (const u of [-0.18, -0.06, 0.06, 0.18]) {                                         // four doors in dark wood
    poly(g, [f(u - 0.055, 0), f(u + 0.055, 0), f(u + 0.055, 8.5), f(u - 0.055, 8.5)], '#4a2e1c');
    poly(g, [f(u - 0.035, 2), f(u + 0.035, 2), f(u + 0.035, 7.5), f(u - 0.035, 7.5)], '#bcd6e6');
  }
  poly(g, [f(-hw, 8.5), f(hw, 8.5), f(hw, 9.5), f(-hw, 9.5)], ST);                      // stone lintel over the doors
  archRing(g, f, 0, hw, zs, rise, ST);
}
// Does a track run out of the station at the outer end of building tile (x, y)?
function trackOut(st, x, y) {
  const od = (st.dir || 0) === 0 ? 3 : 0, n = stepT(idx(x, y), od);
  if (n < 0) return false;
  const o = occ[n]; if (o && (o.k === 'd' || o.k === 't')) return true;
  return touches(G.rail[n], oppD(od));
}
// All the parts of one passenger station tile, each with its depth.
function passStationParts(st, tx, ty, base) {
  const L = stationLayout(st, tx, ty), out = [], mid = L.a === Math.floor(L.len / 2), flip = ROT % 2 === 1, hz = railHoriz(tx, ty) !== flip;
  for (const s of L.sides) {
    const vd = viewDir(s.d), far = vd === 0 || vd === 3, d = base + (far ? -0.4 : 0.45);
    const outer = s.edge === 0 || s.edge === L.w;
    let spr;
    if (L.w === 1) spr = lampsSprite(vd);
    else if (L.w === 2) spr = s.edge === 0 ? (mid ? smallHouseSprite(vd) : lampsSprite(vd)) : (mid ? canopySprite(vd) : lampsSprite(vd));
    else if (L.w === 3) spr = outer ? (mid ? brickHouseSprite(vd) : canopySprite(vd, '#7a3b2a')) : canopySprite(vd);
    else spr = lampsSprite(vd);
    out.push({ d, s: spr });
  }
  if (L.w >= 4) {
    out.push({ d: base + 0.5, s: glassRoofSprite(hz) });
    if (L.a === 0) {
      const ovd = viewDir((st.dir || 0) === 0 ? 3 : 0), outFront = ovd === 1 || ovd === 2; // the face you see is the outer end
      out.push({ d: base + 0.55, s: overBuildingSprite(hz, L.b, L.w, outFront && !trackOut(st, tx, ty)) });
    }
    else {
      const dir = st.dir || 0;
      for (const [on, d] of [[L.b === 0, dir === 0 ? 0 : 3], [L.b === L.w - 1, dir === 0 ? 2 : 1]]) if (on) {
        const vd = viewDir(d); out.push({ d: base + (vd === 0 || vd === 3 ? -0.4 : 0.45), s: shedWallSprite(vd) });
      }
    }
  }
  return out;
}
