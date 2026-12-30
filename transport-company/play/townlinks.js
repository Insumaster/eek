'use strict';
// ===================== 🔗 From a town to those who take goods there, and back =====================
// The town page has buttons for its 🛍️ market square, 🏬 department store and the factories nearby that take
// goods. Each opens that page and moves the map there. Their pages have a button back to the town.
function showAt(x, y) { follow = null; centerOn(x, y); cam.y += vh * 0.2 / cam.z; clampCam(); } // above the open page
const indTown = d => nearestTown(d.x, d.y);
const townTakers = t => G.inds.filter(d => d.type !== 'varv' && !isHub(d) && IND[d.type] && (IND[d.type].acc || []).length && indTown(d) === t);
function goTown(t) { showAt(t.x, t.y); openTown(t); }
function goCivic(t, c) { const k = Object.keys(t.civic || {}).find(q => t.civic[q] === c), f = k != null && civicFreightAt(+k); if (!f) return; showAt(f.i % N, (f.i / N) | 0); openCivic(f); }
// adds to the page that was just opened
function pageAdd(fn) {
  const r = panelRender; if (!r) return;
  panelRender = () => { const o = r(); return o ? fn(o) : o; };
  panelHtml = ''; refreshPanel();
}
function takersHtml(t) {
  const a = townTakers(t); if (!a.length) return '';
  return `<div class="row"><b>Factories nearby that take goods:</b></div><div class="row">${a.map(d => `<button class="chip" data-a="ind" data-v="${d.id}">${IND[d.type].i} ${esc(d.name)}</button>`).join(' ')}</div>`;
}
const linkOpenTown = openTown;
openTown = function (t) {
  linkOpenTown(t);
  pageAdd(o => {
    o.html += takersHtml(t);
    o.h = Object.assign({}, o.h, { civ: c => goCivic(t, c), ind: id => { const d = G.inds[+id]; if (d) { showAt(d.x, d.y); openInd(d); } } });
    return o;
  });
};
const linkOpenInd = openInd;
openInd = function (d) {
  linkOpenInd(d);
  const t = d && d.type !== 'varv' && indTown(d); if (!t) return;
  pageAdd(o => {
    o.html = o.html.replace('</h3>', () => `</h3><div class="row"><button class="chip" data-a="town">🏘️ ${esc(t.name)}</button></div>`);
    o.h = Object.assign({}, o.h, { town: () => goTown(t) });
    return o;
  });
};
// a yellow frame and a bouncing arrow on the market or store whose page is open – a tower in front may hide it
let civicSel = null; // { i, r: the page }
const linkOpenCivic = openCivic;
openCivic = function (f) { linkOpenCivic(f); civicSel = { i: f.i, r: panelRender }; };
function civicSelDraw() {
  if (!civicSel) return; if (panelRender !== civicSel.r) { civicSel = null; return; }
  const x = civicSel.i % N, y = (civicSel.i / N) | 0, p = iso(x + 0.5, y + 0.5), b = p.y - 44 - Math.abs(Math.sin(performance.now() / 300)) * 6;
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffdc50'; quadPath(x, y, x + 1, y + 1); ctx.stroke();
  ctx.fillStyle = '#ffdc50'; ctx.strokeStyle = '#1a2a22'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, b + 12); ctx.lineTo(p.x - 8, b); ctx.lineTo(p.x + 8, b); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
