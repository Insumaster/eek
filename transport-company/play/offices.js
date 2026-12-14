'use strict';
// ===================== 🏬 Small offices on the island =====================
// Besides the head office you can have small offices (1 tile, next to a road, 5 steps):
//  · one when you own half the island (18 of 36 pieces of land) and one more at 75 % (27 pieces),
//  · and every rival you buy out hands you its office.
// Every office of yours gives room for one more member of staff at the head office.
// A rival starts with an office of its own on its land (in its colour).
const OFFICE_AT = [0.5, 0.75]; // the share of the island you must own for each office
const myOffices = () => (G.offices || []).filter(o => !o.own);
function officeRights() {
  if (!G.land) return 0;
  const n = G.land.own.length, all = PLOTS * PLOTS;
  return OFFICE_AT.filter(f => n >= Math.ceil(all * f)).length + (G.land.rivalsBought || 0);
}
const officeStaff = () => G && G.land ? myOffices().length : 0;
const officeFree = () => officeRights() - myOffices().length; // a rival's office taken over fills the place its buy-out gave
function nextOfficeAt() { const all = PLOTS * PLOTS, f = OFFICE_AT.find(f => G.land.own.length < Math.ceil(all * f)); return f ? Math.ceil(all * f) : null; }

// ---------- on the map ----------
const offPushProp = pushProp;
pushProp = function (D, vis) {
  offPushProp(D, vis);
  for (const o of G.offices || []) {
    const keep = G.prop; G.prop = o; try { offPushProp(D, vis); } finally { G.prop = keep; }
    if (o.own) { // the rival's office flies its flag
      const c = iso(o.x + 0.5, o.y + 0.5); if (!vis(c)) continue;
      D.push({ d: depth(o.x + 0.5, o.y + 0.5) + 0.35, fn: () => { const p = iso(o.x + 0.75, o.y + 0.3, 20), col = o.col || rivalCol(); ctx.fillStyle = '#5a5a5a'; ctx.fillRect(p.x, p.y - 26, 2, 26); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p.x + 2, p.y - 26); ctx.lineTo(p.x + 16, p.y - 22); ctx.lineTo(p.x + 2, p.y - 17); ctx.closePath(); ctx.fill(); } });
    }
  }
};
const offRebuildOcc = rebuildOcc;
rebuildOcc = function () { offRebuildOcc(); if (G) for (const o of G.offices || []) occ[idx(o.x, o.y)] = { k: 'p' }; };

// ---------- the properties page ----------
const offAllProps = allProps;
allProps = function () {
  const out = offAllProps(); if (!G.land || G.world) return out;
  myOffices().forEach((o, k) => out.push({ m: 100 + k, p: o, here: true }));
  if (officeFree() > 0) out.push({ m: 99, p: null, here: true, office: true });
  else { const at = nextOfficeAt(); if (at) out.push({ m: 98, p: null, locked: at }); }
  return out;
};
const offPropCard = propCard;
propCard = function (e) {
  if (e.locked) return `<div class="box"><b>🏬 Small office</b><div class="row muted">🔒 You get one when you own ${e.locked} of ${PLOTS * PLOTS} pieces of land (you own ${G.land.own.length}), and one for every rival you buy out. Each office gives room for one more member of staff.</div></div>`;
  if (e.office) return `<div class="box"><b>🏬 Small office</b><div class="row muted">You may build a small office – it gives room for one more member of staff.</div><button class="chip on" data-a="place">🏬 Place an office – ${fmt(OFFICE_BUILD)}</button></div>`;
  return offPropCard(e).replace("Your island · step", e.p && e.p.kind === 'office' ? (e.p.fromRival ? 'Taken over from ' + esc(e.p.fromRival) + ' · step' : 'Your island · step') : 'Your island · step');
};
const offStartPlace = startPlace;
startPlace = function (kind) { if (kind === 'office' && G.land && !G.world && officeFree() <= 0) return toast('🔒 No office to place yet'); offStartPlace(kind); };
const offBuildProp = buildProp;
buildProp = function () {
  const pl = placing;
  if (!pl || pl.kind !== 'office' || !G.land || G.world) return offBuildProp();
  if (!pl.ok) return; if (G.money < OFFICE_BUILD) return toast('Not enough money! Need ' + fmt(OFFICE_BUILD));
  const [x, y] = pl.tiles[0], i = idx(x, y);
  if (G.terrain[i] === 2) G.terrain[i] = 0;
  if (occ[i] && occ[i].k === 'h') moveHouseAway(i, [i]);
  (G.offices || (G.offices = [])).push({ kind: 'office', x, y, horiz: true, step: 1 });
  occ[i] = { k: 'p' }; redrawAround(x, y); spend(OFFICE_BUILD); fx(x, y, '-' + fmt(OFFICE_BUILD), '#ff9a8a');
  recalcCatchments(); closePanel(); stopPlace();
  toast('🏬 The office is built – there is room for one more member of staff (🏢 HQ → 👥 Staff)', 4500);
};
// the place tap must check the land is yours
const offPlaceCheck = placeCheck;
placeCheck = function (tiles) { if (G.land && tiles.some(([x, y]) => inb(x, y) && !owned(idx(x, y)))) return { why: 'Only on your own land' }; return offPlaceCheck(tiles); };

// ---------- news when a new office comes free ----------
const offBuyPlot = buyPlot;
buyPlot = function (p) {
  const r0 = G.land ? officeRights() : 0, out = offBuyPlot.apply(this, arguments);
  if (G.land && officeRights() > r0) setTimeout(() => toast(`🏬 You own ${G.land.own.length} of ${PLOTS * PLOTS} pieces of land – you can build a small office! (🏢 HQ → 🏠 Properties)`, 6000), 600);
  return out;
};

// ---------- the rival's office ----------
function rivalOfficeSpot() {
  const R = G.rival, yards = G.stations.filter(s => s.own === R.id), c = yards[0] || null;
  let best = -1, bd = 1e9;
  for (const p of rivalPlots()) {
    const [px, py] = plotXY(p);
    for (let y = py * PLOT + 2; y < (py + 1) * PLOT - 2; y++) for (let x = px * PLOT + 2; x < (px + 1) * PLOT - 2; x++) {
      const i = idx(x, y); if (G.terrain[i] === 1 || G.road[i] || G.rail[i] || occ[i]) continue;
      if (!DIRS.some(([a, b]) => G.road[idx(x + a, y + b)])) continue;
      const t = nearestTown(x, y, 12); if (!t) continue;
      const d = Math.hypot(x - t.x, y - t.y) + (c ? Math.hypot(x - c.x, y - c.y) * 0.05 : 0);
      if (d > 2.5 && d < bd) { bd = d; best = i; }
    }
  }
  void R; return best;
}
function rivalOffice() {
  const R = G.rival; if (!R || R.gone || !G.land || !rivalPlots().length) return;
  if ((G.offices || []).some(o => o.own && o.own === R.id)) return;
  const i = rivalOfficeSpot(); if (i < 0) return;
  (G.offices || (G.offices = [])).push({ kind: 'office', x: i % N, y: (i / N) | 0, horiz: true, step: 2, own: R.id || 'ai', col: R.col, rivalN: R.id, name: R.name });
  occ[i] = { k: 'p' }; redrawAround(i % N, (i / N) | 0);
}
const offRivalTurn = rivalTurn;
rivalTurn = function () { offRivalTurn(); try { rivalOffice(); } catch (e) { } };
const offAfterLoad = afterLoad;
afterLoad = function () { const r = offAfterLoad.apply(this, arguments); try { for (const R of activeRivals()) withRival(R, rivalOffice); } catch (e) { } return r; };
// buying the rival out: its office becomes yours (and counts as one more office)
const offBuyRival = buyRival;
buyRival = function () {
  const R = G.rival, n = R && R.id, r = offBuyRival.apply(this, arguments);
  if (G.land && R && R.gone) {
    G.land.rivalsBought = (G.land.rivalsBought || 0) + 1;
    const o = (G.offices || []).find(q => q.own && q.own === n);
    if (o) { delete o.own; o.fromRival = o.name || R.name; redrawAround(o.x, o.y); }
    setTimeout(() => toast(`🏬 ${esc(R.name)}'s office is yours now – room for one more member of staff`, 5000), 1500);
  }
  return r;
};
