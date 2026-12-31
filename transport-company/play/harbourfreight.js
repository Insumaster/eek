'use strict';
// ===================== ⚓ Freight harbours load and deliver straight, like a freight station =====================
// A freight harbour reaches as far as a train station (QUAY_R tiles). What the industries there make comes to the quay
// by itself when a boat of yours carries it, shared with the stations that also pick it up. What a boat brings goes
// straight to an industry there that takes it, or to the houses – unless a train or truck takes it on from the harbour.
// Nothing new is needed in the save: the cargo waits in d.out as before.
const QUAY_R = 4, QUAY_CAP = 600;
function quayReach(h) { // the industries and the houses round a harbour
  const z = indSz(h), inds = new Set(); let houses = 0;
  for (let y = h.y - QUAY_R; y < h.y + z + QUAY_R; y++) for (let x = h.x - QUAY_R; x < h.x + z + QUAY_R; x++) {
    const o = inb(x, y) && occ[idx(x, y)]; if (!o) continue;
    if (o.k === 'h') houses++; else if (o.k === 'i') { const d = G.inds[o.id]; if (d && IND[d.type] && !IND[d.type].hub) inds.add(d); }
  }
  return { inds: [...inds], houses };
}
const quayNear = (h, d) => { const a = indSz(h), b = indSz(d); return d.x < h.x + a + QUAY_R && d.x + b > h.x - QUAY_R && d.y < h.y + a + QUAY_R && d.y + b > h.y - QUAY_R; };
const quayMakes = (h, c) => quayReach(h).inds.filter(d => prodsOf(IND[d.type]).includes(c));
const quayBoats = (h, c) => lines().filter(L => L.kind === 'ship' && L.cargo === c && [L.a, L.b].some(r => r.id === h.id && r.m === hereMap()));
// the freight harbours that take cargo c from industry d now
let quayBy = null, quayG = null, quayN = 0; // the harbours beside each industry; they never move, so it is worked out once
function quaysFor(d, c) {
  if (quayG !== G.inds || quayN !== G.inds.length) { quayBy = new Map(); quayG = G.inds; quayN = G.inds.length; }
  let L = quayBy.get(d); if (!L) quayBy.set(d, L = G.inds.filter(h => h.type === 'hamn' && quayNear(h, d)));
  return L.length ? L.filter(h => quayBoats(h, c).length) : L;
}
// how good the service is, on the same scale as a station (only used where a rival picks up too)
function quayRating(h, c) {
  const B = quayBoats(h, c); if (B.some(L => L.state === 'load' && hubOf(L[L.at]) === h)) h.lastVisit = G.day;
  const visit = Math.max(0, Math.min(1, 1 - (G.day - orElse(h.lastVisit, -999)) / 30)), age = B.reduce((a, L) => a + Math.min(1, ageOf(L) / 10), 0) / B.length;
  return Math.max(0.05, 0.2 + 0.55 * visit + 0.25 * (1 - age));
}
function quayAdd(h, c, a) {
  h.out = h.out || {}; const now = h.out[c] || 0, cap = Math.max(QUAY_CAP, ...quayBoats(h, c).map(L => lineCap(L) * 1.5));
  if (now < cap) h.out[c] = Math.min(cap, now + a); // more than that brought by train or truck may still lie there
}
const quayDistribute = distribute;
distribute = function (ind, c, amt) {
  const H = quaysFor(ind, c); if (!H.length) return quayDistribute(ind, c, amt);
  const S = stsWanting(ind, c), rival = S.some(s => s.own);
  const ws = S.map(s => rival ? stRating(s) : 1), wh = H.map(h => rival ? quayRating(h, c) : 1), sum = ws.concat(wh).reduce((a, b) => a + b, 0);
  ind.mProd += amt; ind.mTrans += amt;
  S.forEach((s, k) => addCargo(s, c, amt * ws[k] / sum)); H.forEach((h, k) => quayAdd(h, c, amt * wh[k] / sum));
};

// ---------- what the boats bring ----------
// a train or truck takes c on from this harbour: it stops next to it and at another place that wants c
const quayOnward = (h, c) => G.vehicles.some(v => wcCan(v, c) && v.orders.some(id => { const s = stById(id); return s && s.inds.includes(h.id) && stationFor(s, c); })
  && v.orders.some(id => { const s = stById(id); return s && !s.inds.includes(h.id) && accepts(s, c); }));
function quayTaker(h, c, R) { // the industry that takes c, 'houses', or null
  R = R || quayReach(h); const d = R.inds.find(o => IND[o.type].acc.includes(c));
  return d || (TOWN_TAKES[c] && R.houses >= TOWN_TAKES[c] ? 'houses' : null);
}
const quayHubsTick = hubsTick;
hubsTick = function (dt) {
  for (const h of G.inds) {
    if (h.type !== 'hamn' || !h.inbox) continue;
    for (const c in h.inbox) {
      const n = h.inbox[c]; if (!(n > 0) || quayOnward(h, c)) continue;
      const to = quayTaker(h, c); if (!to) continue;
      h.inbox[c] = 0; if (to !== 'houses') { to.stock += n; to.mDel += n; }
    }
  }
  return quayHubsTick(dt);
};

// ---------- the words on the pages ----------
function quayHtml(h) { // on the harbour's page
  const R = quayReach(h), from = [], to = [];
  for (const d of R.inds) {
    const D = IND[d.type], p = prodsOf(D), a = D.acc.filter(c => c !== 'pass');
    if (p.length) from.push(`${D.i} ${esc(d.name)} ${p.map(c => CARGO[c].i).join('')}`);
    if (a.length) to.push(`${D.i} ${esc(d.name)} ${a.map(c => CARGO[c].i).join('')}`);
  }
  const town = Object.keys(TOWN_TAKES).filter(c => R.houses >= TOWN_TAKES[c]); if (town.length) to.push(`🏘️ ${town.map(c => CARGO[c].i).join('')}`);
  const none = `<span class="muted">${t('nothing')}</span>`;
  return `<div class="row"><b>${t('Loads straight from')}:</b> ${from.join(' · ') || none}</div><div class="row"><b>${t('Delivers straight to')}:</b> ${to.join(' · ') || none}</div>`;
}
// why no cargo waits: '' when an industry beside the harbour is filling it up
function quayEmpty(h, c) {
  const M = h.type === 'hamn' ? quayMakes(h, c) : [], n = t(CARGO[c].n).toLowerCase();
  if (!M.length) return t('⚠️ No {c} waits at {h}. Bring it with a train or truck to a station next to the harbour.', { c: n, h: esc(h.name) });
  if (M.some(d => !IND[d.type].acc.length || d.stock >= 1)) return '';
  return t('⚠️ {f} has no {c} to give yet. It needs {x} first.', { f: esc(M[0].name), c: n, x: IND[M[0].type].acc.map(q => t(CARGO[q].n).toLowerCase()).join(', ') });
}
function quayNote(d) { // on an industry's page
  const h = IND[d.type].hub ? null : G.inds.find(o => o.type === 'hamn' && quayNear(o, d));
  return h ? `<div class="row acc">${t('⚓ {h} is close enough: boats load and deliver here straight.', { h: esc(h.name) })}</div>` : '';
}
