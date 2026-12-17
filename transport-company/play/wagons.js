'use strict';
// ===================== 🚃 wagons: buy, sell, change and move a train's wagons in the depot; mixed freight trains =====================
// A freight train may carry different goods in its wagons (v.mix: the goods of each wagon, front first). Each kind of
// goods is loaded and paid for on its own (v.mload / v.mfrom / v.mday per goods); v.load is the sum, v.cargo the first.
// Passengers are never mixed with freight. Wagons are only changed while the train stands in a depot.
const WAGON_SELL = 0.5, WAGON_CHANGE = 0.3;
const wagonList = v => v.mix ? v.mix.slice() : Array(v.wagons).fill(v.cargo);
const wagonPrice = v => { const L = locoOf(v); return L.flex ? L.carPrice : VT.tag.wagonPrice; };
const wagonsOk = v => v.type === 'tag' && !v.own && (() => { const L = locoOf(v); return !L.set || L.flex; })();
const capPerWagon = v => capOf(v) / Math.max(1, v.wagons);
const mixCargos = v => [...new Set(v.mix)];
const freightCargos = () => wcReps(VT.tag.cargos.filter(c => c !== 'pass')); // one per wagon type
function mixSync(v) { v.load = Object.values(v.mload || {}).reduce((a, b) => a + b, 0); }
function mixLoaded(v, i) {
  const c = v.mix[i], j = v.mix.slice(0, i).filter(q => q === c).length;
  return ((v.mload && v.mload[c]) || 0) > j * capPerWagon(v) + 0.5;
}
// give a train a new row of wagons (the goods of each); keeps what it carries as far as there is room
function wagonsSet(v, arr) {
  if (v.cargo === 'pass' || locoOf(v).flex) { v.wagons = arr.length; v.load = Math.min(v.load, capOf(v)); return; }
  if (!v.mix) { v.mload = { [v.cargo]: v.load }; v.mfrom = { [v.cargo]: v.loadFrom }; v.mday = { [v.cargo]: v.loadDay }; }
  v.wagons = arr.length;
  const per = capPerWagon(v);
  for (const c of Object.keys(v.mload)) { v.mload[c] = Math.min(v.mload[c], per * arr.filter(q => q === c).length); if (!v.mload[c]) delete v.mload[c]; }
  if (arr.every(c => c === arr[0])) {
    const c = arr[0]; v.cargo = c; v.load = v.mload[c] || 0; v.loadFrom = v.load ? orElse(v.mfrom[c], null) : null; v.loadDay = (v.mday && v.mday[c]) || 0;
    delete v.mix; delete v.mload; delete v.mfrom; delete v.mday;
  } else { v.mix = arr.slice(); v.cargo = arr[0]; mixSync(v); }
  recalcWants();
}
// arriving: every kind of goods is unloaded and paid for on its own
const mixArriveBase = arrive;
arrive = function (v, st) {
  if (!v.mix) return mixArriveBase(v, st);
  const ord = v.ord, M = v.mload || (v.mload = {}), F = v.mfrom || (v.mfrom = {}), D = v.mday || (v.mday = {});
  for (const c of mixCargos(v)) {
    v.cargo = c; v.load = M[c] || 0; v.loadFrom = orElse(F[c], null); v.loadDay = D[c] || 0; v.ord = ord;
    mixArriveBase(v, st);
    M[c] = v.load; F[c] = v.loadFrom; D[c] = v.loadDay; if (!M[c]) delete M[c];
  }
  v.cargo = v.mix[0]; mixSync(v);
};
// loading: each kind of goods fills its own wagons
const mixLoadBase = loadStep;
loadStep = function (v, st) {
  if (!v.mix) return mixLoadBase(v, st);
  const M = v.mload || (v.mload = {}), per = capPerWagon(v);
  for (const c of mixCargos(v)) {
    const have = M[c] || 0, cap = per * v.mix.filter(q => q === c).length; if (have >= cap) continue;
    const take = Math.min(Math.floor(cap - have), Math.floor(st.cargo[c] || 0));
    if (take > 0) { if (!have) { (v.mfrom || (v.mfrom = {}))[c] = st.id; (v.mday || (v.mday = {}))[c] = G.day; } st.cargo[c] -= take; M[c] = have + take; }
  }
  mixSync(v);
};
// the stations on its route want every kind of goods it carries
const mixWantsBase = recalcWants;
recalcWants = function () {
  mixWantsBase();
  for (const v of G.vehicles) if (v.mix) for (const sid of v.orders) { const s = stById(sid); if (s) for (const c of v.mix) s.want.add(c); }
};
// to the depot for wagon changes: no repair, it waits there until you let it go
const wagRepairBase = enterRepair;
enterRepair = function (v) {
  if (!v.holdDepot) return wagRepairBase(v);
  const dep = depById(v.goDepot); v.goDepot = null; if (!dep) { v.holdDepot = false; return; }
  v.state = 'depot'; v.inDepot = dep.id; v.px = dep.x + 0.5; v.py = dep.y + 0.5; v.path = null; v.pts = null; v.at = null;
  if (v.type === 'tag') { v.hd = depotExit(dep); v.lastT = idx(dep.x, dep.y); v.trail = []; v.dir = Math.atan2(DIRS[v.hd][1], DIRS[v.hd][0]); }
  toast((v.type === 'tag' ? '🚃 ' : '🔁 ') + esc(v.name) + ' is in ' + esc(dep.name) + (v.type === 'tag' ? ' – change its wagons' : ' – change its body'), 3500);
  if (selVeh === v.id) (v.type === 'tag' ? openWagons : openBody)(v);
};
const wagUpdateBase = updateVehicle;
updateVehicle = function (v, dt) {
  if (v.holdDepot && v.state === 'depot' && !v.fixUntil) { v.status = v.type === 'tag' ? '🚃 In the depot for wagon changes' : '🔁 In the depot for a new body'; return; }
  return wagUpdateBase(v, dt);
};
// a bought train can start out as a mixed freight train
const wagBuyBase = buyTrainAt;
buyTrainAt = function (p, stops) {
  const n0 = G.vehicles.length, r = wagBuyBase(p, stops);
  if (p.mixOn && p.mix && G.vehicles.length > n0) { const v = G.vehicles[G.vehicles.length - 1]; if (v.type === 'tag') wagonsSet(v, p.mix.slice(0, v.wagons)); }
  return r;
};
// the mixed wagons when buying in the depot: one drop-down list per wagon
function mixEditor(b) {
  const F = freightCargos(); b.mix = (b.mix || []).map(wcRep).filter(c => F.includes(c)).slice(0, b.wagons); while (b.mix.length < b.wagons) b.mix.push(b.mix[b.mix.length - 1] || (F.includes(wcRep(b.cargo)) ? wcRep(b.cargo) : F[0]));
  return `<div class="row muted" style="font-size:13px">Each wagon carries its own goods – it loads where they are and unloads where they are wanted.</div>` +
    b.mix.map((c, k) => `<div class="row" style="display:flex;gap:8px;align-items:center"><span style="min-width:62px">Wagon ${k + 1}</span><select class="picksel" data-s="mw">${F.map(q => `<option value="${k}|${q}" ${q === wcRep(c) ? 'selected' : ''}>${wcLabel(q)}</option>`).join('')}</select></div>`).join('');
}
const pickedWagons = b => b.mixOn ? (b.mix || []).slice(0, b.wagons) : b.cargo;

// ---------- the 🚃 Wagons page of a train ----------
let wagAdd = null;
function openWagons(v) {
  openPanel(() => {
    const w = vById(v.id); if (!w) return null;
    const L = locoOf(w), pass = w.cargo === 'pass' || L.flex, list = wagonList(w), price = wagonPrice(w), mx = maxWagonsOf(modelOf(w)), mn = L.flex ? 2 : 1;
    const inDepot = w.state === 'depot', F = freightCargos(); if (!F.includes(wagAdd)) wagAdd = pass ? null : wcRep(list[list.length - 1]);
    const word = pass ? 'coach' : 'wagon', loads = w.mix ? Object.entries(w.mload || {}).filter(([, n]) => n > 0).map(([c, n]) => `${CARGO[c].i} ${Math.round(n)}`).join(' · ') : '';
    const h = {
      back: () => openVehicle(w),
      go: () => {
        if (w.holdDepot && w.goDepot) { w.holdDepot = false; w.goDepot = null; return; }
        const d = G.depots.filter(q => q.net === 'rail').sort((p, q) => Math.hypot(p.x - w.px, p.y - w.py) - Math.hypot(q.x - w.px, q.y - w.py))[0];
        if (!d) return toast('You have no train depot');
        w.holdDepot = true; w.goDepot = d.id; w.path = null; toast('🚃 ' + esc(w.name) + ' goes to ' + esc(d.name), 2500);
      },
      leave: () => { w.holdDepot = false; toast('🚂 ' + esc(w.name) + ' leaves the depot', 2000); },
      add: () => {
        if (wagonList(w).length >= mx) return toast(wagonLimitMsg(modelOf(w)));
        if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
        spend(price); w.value += price; wagonsSet(w, wagonList(w).concat(pass ? w.cargo : wagAdd));
      },
      addc: c => { wagAdd = c; },
      sell: k => {
        if (wagonList(w).length <= mn) return toast('A train needs at least ' + mn + ' ' + word + (mn > 1 ? 'es' : ''));
        const back = Math.round(price * WAGON_SELL); G.money += back; w.value = Math.max(0, w.value - price); fx(Math.floor(w.px), Math.floor(w.py), '+' + fmt(back));
        const a = wagonList(w); a.splice(+k, 1); wagonsSet(w, a);
      },
      up: k => { k = +k; if (k < 1) return; const a = wagonList(w); [a[k - 1], a[k]] = [a[k], a[k - 1]]; wagonsSet(w, a); },
      dn: k => { k = +k; if (k >= wagonList(w).length - 1) return; const a = wagonList(w); [a[k + 1], a[k]] = [a[k], a[k + 1]]; wagonsSet(w, a); },
      wc: val => {
        const [k, c] = val.split('|'); if (wcSame(wagonList(w)[+k], c)) return; const cost = Math.round(price * WAGON_CHANGE);
        if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
        spend(cost); const a = wagonList(w); a[+k] = c; wagonsSet(w, a); toast(`🔁 Wagon ${+k + 1} is now a ${(WCLASS[wclassOf(c)] || { n: CARGO[c].n }).n.toLowerCase()} (${fmt(cost)})`, 2000);
      },
    };
    const rows = list.map((c, k) => `<div class="row" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
      <span style="min-width:58px">${pass ? 'Coach' : 'Wagon'} ${k + 1}</span>
      ${pass ? `<span>${CARGO.pass.i} ${CARGO.pass.n}</span>` : inDepot ? `<select class="picksel" data-s="wc" style="min-width:140px">${F.map(q => `<option value="${k}|${q}" ${q === wcRep(c) ? 'selected' : ''}>${wcLabel(q)}</option>`).join('')}</select>` : `<span>${CARGO[c].i} ${CARGO[c].n}</span>`}
      ${inDepot ? `<span style="margin-left:auto;display:flex;gap:4px"><button class="chip" data-a="up" data-v="${k}" ${k ? '' : 'disabled style="opacity:.4"'}>‹</button><button class="chip" data-a="dn" data-v="${k}" ${k < list.length - 1 ? '' : 'disabled style="opacity:.4"'}>›</button><button class="chip" data-a="sell" data-v="${k}" ${list.length > mn ? '' : 'disabled style="opacity:.4"'}>✖</button></span>` : ''}</div>`).join('');
    return {
      html: `<h3>🚃 ${esc(w.name)} – ${list.length} ${word}${list.length === 1 ? '' : (pass ? 'es' : 's')}</h3>
      ${trainPic(modelOf(w), L.set && !L.flex ? 0 : w.wagons, w.mix || w.cargo)}
      ${w.mix ? `<div class="row">🔀 Mixed freight${loads ? ' · on board: ' + loads : ''}</div>` : ''}
      ${inDepot ? (w.fixUntil ? '<div class="row muted">🔧 In the workshop – you can change the wagons meanwhile.</div>' : '') :
        `<div class="row muted">Wagons can only be changed in a depot.</div><div class="row"><button class="chip ${w.holdDepot && w.goDepot ? 'on' : ''}" data-a="go">${w.holdDepot && w.goDepot ? '🔧 On its way to ' + esc((depById(w.goDepot) || {}).name || 'the depot') + ' – tap to cancel' : '🔧 Go to the nearest depot'}</button></div>`}
      ${rows}
      ${inDepot ? `<div class="row" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${pass ? '' : pickSelect('addc', F, wagAdd, c => wcLabel(c))}<button class="chip on" data-a="add" ${list.length < mx ? '' : 'disabled style="opacity:.5"'}>➕ Add ${pass ? 'a coach' : 'wagon'} (${fmt(price)})</button></div>
      <div class="row muted" style="font-size:12px">${list.length} of at most ${mx}. Selling a ${word} gives back ${fmt(Math.round(price * WAGON_SELL))}${pass ? '' : `; changing a wagon's type costs ${fmt(Math.round(price * WAGON_CHANGE))}`}. ${pass ? 'Passengers are never mixed with freight.' : 'Freight wagons can carry different goods – passengers never go with freight.'}</div>` : ''}
      <div class="row grid"><button class="chip" data-a="back">‹ Back</button>${inDepot && w.holdDepot ? '<button class="chip on" data-a="leave">✅ Done – leave the depot</button>' : ''}</div>`,
      h,
    };
  }, true);
}
