'use strict';
// ===================== Track pieces =====================
// The Rail tool has a row of pieces above the toolbar: ✨ Auto (draw track, bends and switches come by
// themselves) or one of six pieces – two straights and four corner pieces, as they look on the screen.
// Tap a tile to lay the piece there, or drag to lay a line of it. Corner pieces dragged on a slant make a
// straight diagonal track. A piece laid onto a track that is already there joins it (a switch).

let railMode = 'auto';
// Pieces by the sides of the tile as seen on the screen: 0 up-right, 1 down-right, 2 down-left, 3 up-left.
const PIECES = [
  { id: 'auto' },
  { id: 'sl', v: [0, 2], n: 'Straight' }, { id: 'bs', v: [1, 3], n: 'Straight' },
  { id: 'top', v: [3, 0], n: 'Corner' }, { id: 'bot', v: [1, 2], n: 'Corner' },
  { id: 'lft', v: [2, 3], n: 'Corner' }, { id: 'rgt', v: [0, 1], n: 'Corner' },
];
const worldSide = vd => [0, 1, 2, 3].find(d => viewDir(d) === vd);
const pieceMode = () => tool === 'rail' && railMode !== 'auto';
// A corner piece that is part of a diagonal run is drawn (and driven) as a straight line across the corner.
// It takes at least 3 corners in a row: two corners alone (a short S-bend, e.g. a side track leaving a switch)
// stay round bends, or they would be drawn as a diagonal sticking out past the track.
function diagRun(t, a, b) {
  const pBit = segBit(a, b), qBit = segBit(oppD(a), oppD(b));
  let n = 1;
  for (const first of [a, b]) {
    const other = first === a ? b : a; let cur = t, onP = true;
    for (let k = 0; k < 2; k++) {
      const side = onP ? first : oppD(other), nx = stepT(cur, side);
      if (nx < 0 || !(G.rail[nx] & (onP ? qBit : pBit))) break;
      n++; cur = nx; onP = !onP;
    }
  }
  return n >= 3;
}

// ---------- which tiles a drag covers, and the piece each one gets ----------
let PIECE_BITS = new Map();
function pieceLine(A, B) {
  const P = PIECES.find(p => p.id === railMode); PIECE_BITS = new Map();
  const [a, b] = P.v.map(worldSide), out = [];
  const put = (x, y, bit) => { if (!inb(x, y)) return false; const i = idx(x, y); out.push(i); PIECE_BITS.set(i, bit); return true; };
  if (b === oppD(a)) { // a straight: along its own line only
    const bit = segBit(a, b);
    if (a % 2 === 1) { const s = Math.sign(B.x - A.x); for (let x = A.x; ; x += s || 1) { put(x, A.y, bit); if (x === B.x || !s) break; } }
    else { const s = Math.sign(B.y - A.y); for (let y = A.y; ; y += s || 1) { put(A.x, y, bit); if (y === B.y || !s) break; } }
    return out;
  }
  // a corner: alternate it with the opposite corner along the diagonal
  const pBit = segBit(a, b), qBit = segBit(oppD(a), oppD(b)), dx = DIRS[b][0] - DIRS[a][0], dy = DIRS[b][1] - DIRS[a][1];
  const s = (B.x - A.x) * dx + (B.y - A.y) * dy, n = Math.min(60, Math.abs(s));
  let x = A.x, y = A.y, onP = true; put(x, y, pBit);
  for (let k = 0; k < n; k++) {
    const go = s >= 0 ? (onP ? b : oppD(a)) : (onP ? a : oppD(b)); // the side the line leaves this tile by
    x += DIRS[go][0]; y += DIRS[go][1]; onP = !onP;
    if (!put(x, y, onP ? pBit : qBit)) break;
  }
  // A finger is never exact: a diagonal that goes a step or two past the track it was dragged to (or starts a
  // step or two before the track it was dragged from) would stick out on the far side. Cut it at the track.
  const onRail = i => G.rail[i] > 0;
  // The diagonal meets a straight track on two tiles side by side: it starts on the last of them and ends on
  // the first, so the corner piece there turns onto the track instead of pointing away from it.
  const f = out.findIndex(onRail);
  if (f > 0 && f <= 4) out.splice(0, f); // up to two steps of the diagonal (4 tiles)
  while (out.length > 2 && onRail(out[0]) && onRail(out[1])) out.shift();
  let k = 1; while (k < out.length && onRail(out[k])) k++; // past the track it starts on
  for (; k < out.length; k++) if (onRail(out[k])) { if (k >= out.length - 6) out.length = k + 1; break; }
  return out;
}
// Cost and whether each tile can take its piece.
function piecePlan(tiles) {
  return tiles.map(i => {
    const bit = PIECE_BITS.get(i), m = G.rail[i], o = occ[i];
    if (bit == null) return { i, ok: false, cost: 0 };
    if (m & bit) return { i, bit, ok: true, cost: 0 };
    if (G.terrain[i] === 1 || o || squareAt(i)) return { i, bit, ok: false, cost: -1 };
    if (G.road[i] && (!isStraightBit(bit) || m)) return { i, bit, ok: false, cost: -1 }; // track crosses a road only straight over it
    return { i, bit, ok: true, cost: COST.rail + (G.terrain[i] === 2 ? COST.trees : 0) + (G.road[i] ? COST.crossing : 0) };
  });
}
function pieceCommit(tiles) {
  const plan = piecePlan(tiles), cost = plan.reduce((a, p) => a + Math.max(0, p.cost), 0);
  if (!cost) { if (plan.some(p => !p.ok)) toast('A piece cannot go here – water, buildings, stations or a road in the way'); return; }
  if (cost > G.money) return toast('Not enough money! Need ' + fmt(cost));
  let joined = false;
  for (const p of plan) {
    if (!p.ok || p.cost <= 0) continue;
    const x = p.i % N, y = (p.i / N) | 0;
    if (G.rail[p.i]) joined = true;
    if (G.terrain[p.i] === 2) G.terrain[p.i] = 0;
    G.rail[p.i] |= p.bit;
    redrawAround(x, y);
  }
  spend(cost);
  const last = plan[plan.length - 1].i; fx(last % N, (last / N) | 0, '-' + fmt(cost), '#ff9a8a');
  if (joined) toast('🔀 Joined – put up 🚦 signals so trains wait for each other');
  else if (plan.some(p => !p.ok)) toast('Some tiles could not be built');
}

// ---------- the row of pieces ----------
function pieceIcon(p) {
  const c = document.createElement('canvas'); c.width = 44; c.height = 26; const g = c.getContext('2d');
  const C = [[22, 2], [42, 13], [22, 24], [2, 13]]; // top, right, bottom, left corners of the tile on screen
  g.fillStyle = '#5a8a3a'; g.beginPath(); C.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill();
  if (!p.v) { g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText('✨', 22, 19); return c.toDataURL(); }
  const mid = vd => { const e = [[0, 1], [1, 2], [2, 3], [3, 0]][vd]; return [(C[e[0]][0] + C[e[1]][0]) / 2, (C[e[0]][1] + C[e[1]][1]) / 2]; };
  const [p0, p1] = p.v.map(mid);
  g.lineCap = 'round';
  g.strokeStyle = '#5a3e22'; g.lineWidth = 7; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke();
  g.strokeStyle = '#e4e4e4'; g.lineWidth = 1.2;
  const ux = p1[0] - p0[0], uy = p1[1] - p0[1], L = Math.hypot(ux, uy), nx = -uy / L * 1.8, ny = ux / L * 1.8;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(p0[0] + nx * s, p0[1] + ny * s); g.lineTo(p1[0] + nx * s, p1[1] + ny * s); g.stroke(); }
  return c.toDataURL();
}
const pieceBar = document.createElement('div');
pieceBar.id = 'pieceBar'; pieceBar.className = 'hide';
pieceBar.innerHTML = PIECES.map(p => `<button data-p="${p.id}"><img src="${pieceIcon(p)}" alt=""><small>${p.id === 'auto' ? 'Auto' : p.n}</small></button>`).join('');
document.body.appendChild(pieceBar);
pieceBar.querySelectorAll('button').forEach(b => b.onclick = () => {
  railMode = b.dataset.p; updateTop();
  toast(railMode === 'auto' ? 'Auto: drag to lay track – bends and switches come by themselves' : 'Tap a tile to lay this piece, or drag to lay a line of it. Lay it onto a track to join them', 2600);
});
(function pieceStyle() {
  const s = document.createElement('style');
  s.textContent = `#pieceBar{position:fixed;left:0;right:0;display:flex;gap:3px;padding:4px 10px 4px 10px;padding:4px max(10px, env(safe-area-inset-right)) 4px max(10px, env(safe-area-inset-left));background:var(--bg);border-top:2px solid var(--border);z-index:5;justify-content:center}
  #pieceBar.hide{display:none}#pieceBar button{flex:1 1 0;max-width:62px;display:flex;flex-direction:column;align-items:center;padding:3px 1px;font-size:10px;line-height:1.1}
  #pieceBar img{width:40px;height:24px;image-rendering:pixelated}`;
  document.head.appendChild(s);
})();
function placePieceBar() {
  const show = tool === 'rail' && !pick;
  pieceBar.classList.toggle('hide', !show); if (!show) return;
  const sb = document.getElementById('subtools'), tb = document.getElementById('tools');
  const above = sb && !sb.classList.contains('hide') ? sb : tb;
  pieceBar.style.bottom = (window.innerHeight - above.getBoundingClientRect().top) + 'px';
  pieceBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.p === railMode));
}
const updateTopPieces = updateTop;
updateTop = function () { const r = updateTopPieces.apply(this, arguments); placePieceBar(); return r; };
window.addEventListener('resize', placePieceBar);
