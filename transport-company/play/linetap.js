'use strict';
// ===================== 🚢✈️ Tap a boat or a plane on the map =====================
// Opens its page: where it is going, what is on board and what it earns – as for a train or a bus.
const lineSeen = new WeakMap(); // where each boat and plane was last drawn, in map pixels
function lineDrawn(L, x, y, z) { const p = iso(x, y, 6); lineSeen.set(L, { x: p.x, y: p.y - (z || 0), tx: x, ty: y, at: performance.now() }); }
const tapDrawShip = drawShip;
drawShip = function (L, x, y, dir, broke) { lineDrawn(L, x, y, 0); return tapDrawShip(L, x, y, dir, broke); };
const tapDrawPlane = drawPlane;
drawPlane = function (L, x, y, a, z, alpha, broke) { if (alpha > 0.3) lineDrawn(L, x, y, z); return tapDrawPlane(L, x, y, a, z, alpha, broke); };
function lineTapped(sxp, syp) {
  const w = s2w(sxp, syp), now = performance.now(); let best = null, bd = 22 / Math.min(1, cam.z);
  for (const L of lines()) {
    const p = lineSeen.get(L); if (!p || now - p.at > 1000) continue; // not on the screen any more
    const d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; best = L; }
  }
  return best;
}
const lineOnTap = onTap;
onTap = function (sxp, syp) {
  if (G && tool === 'info' && !pick && !moveQueue.length && !boatPicking()) { const L = lineTapped(sxp, syp); if (L) { const p = lineSeen.get(L); openLine(L); return glideAbovePanel(p.tx, p.ty); } }
  return lineOnTap(sxp, syp);
};
// how much is on board, for the page of a boat or a plane
const lineAboard = L => `<div class="row"><b>${t('On board')}:</b> ${CARGO[L.cargo].i} ${Math.floor(L.load)} / ${lineCap(L)} ${t(CARGO[L.cargo].n)}</div>`;
