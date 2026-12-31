'use strict';
// ===================== 🚃 wagon types: one wagon (or truck body) carries several kinds of goods =====================
// Instead of a wagon for every kind of goods there are 8 types. You pick the type; the wagon itself loads whichever
// of its goods lies waiting at the station and is wanted further along the route – one kind at a time, switching
// when it is empty. v.cargo (and v.mix) still hold the goods on board; the type is the group those goods belong to.
const WCLASS = {
  open:   { n: 'Open wagon',      r: 'Tipper',         i: '⛏️', cargos: ['kol', 'malm', 'flis'] },
  grain:  { n: 'Grain wagon',     r: 'Grain body',     i: '🌾', cargos: ['spannmal'] },
  flat:   { n: 'Flat wagon',      r: 'Flatbed',        i: '🪵', cargos: ['timmer', 'stal'] },
  tank:   { n: 'Tank wagon',      r: 'Tanker',         i: '🛢️', cargos: ['olja', 'bransle'] },
  milk:   { n: 'Milk wagon',      r: 'Milk tanker',    i: '🥛', cargos: ['mjolk'] },
  box:    { n: 'Box van',         r: 'Box body',       i: '📦', cargos: ['varor', 'papper', 'tidning'] },
  reefer: { n: 'Refrigerated van', r: 'Fridge body',   i: '❄️', cargos: ['kott', 'korv', 'mejeri', 'mat', 'apple', 'potatis'] },
  stock:  { n: 'Livestock wagon', r: 'Livestock body', i: '🐄', cargos: ['gris', 'kyckling'] },
};
const WC_OF = {}; for (const k in WCLASS) for (const c of WCLASS[k].cargos) WC_OF[c] = k;
const wclassOf = c => WC_OF[c] || null;
const wcCargos = c => WC_OF[c] ? WCLASS[WC_OF[c]].cargos : [c];
const wcRep = c => WC_OF[c] ? WCLASS[WC_OF[c]].cargos[0] : c; // the goods that stand for the whole type in lists
const wcReps = list => [...new Set(list.map(wcRep))];
const wcLabel = (c, road) => { const k = WC_OF[c]; if (!k) return CARGO[c].i + ' ' + CARGO[c].n; const W = WCLASS[k]; return W.i + ' ' + (road ? W.r : W.n) + ' – ' + W.cargos.map(q => CARGO[q].i).join(''); };
// every kind of goods a vehicle can carry, whatever it has on board right now (a rival's trucks keep to one)
const wcOfVeh = v => { const T = VT[v.type], l = [...new Set((v.mix || [v.cargo]).flatMap(c => v.own ? [c] : wcCargos(c)))]; return T && T.cargos ? l.filter(c => T.cargos.includes(c)) : l; };
const wcCan = (v, c) => (v.mix ? v.mix.includes(c) : v.cargo === c) || wcOfVeh(v).includes(c);
const wcSame = (a, b) => wcRep(a) === wcRep(b);

// the best goods of the type to take here: wanted somewhere else on the route, the most waiting first
function wcPick(v, st, c) {
  const T = VT[v.type], ok = T && T.cargos, others = v.orders.map(stById).filter(s => s && s.id !== st.id);
  const good = q => (!ok || ok.includes(q)) && (st.cargo[q] || 0) >= 1 && others.some(s => accepts(s, q));
  if (good(c)) return c;
  let best = c, most = 0;
  for (const q of wcCargos(c)) if (q !== c && good(q) && st.cargo[q] > most) { best = q; most = st.cargo[q]; }
  return best;
}
const wcLoadBase = loadStep;
loadStep = function (v, st) {
  if (!v.own && v.cargo !== 'pass' && v.orders && v.orders.length > 1) {
    if (v.mix) {
      const M = v.mload || {};
      for (const c of [...new Set(v.mix)]) if (!(M[c] > 0)) { const n = wcPick(v, st, c); if (n !== c) v.mix = v.mix.map(q => q === c ? n : q); }
      v.cargo = v.mix[0];
    } else if (!(v.load > 0)) v.cargo = wcPick(v, st, v.cargo);
  }
  return wcLoadBase(v, st);
};
// the stops on a route collect every kind of goods its wagons can take, if someone on the route wants it
const wcWantsBase = recalcWants;
recalcWants = function () {
  wcWantsBase();
  for (const v of G.vehicles) {
    if (v.own || v.cargo === 'pass') continue;
    const stops = v.orders.map(stById).filter(Boolean), T = VT[v.type];
    for (const c of new Set((v.mix || [v.cargo]).flatMap(wcCargos))) {
      if (T && T.cargos && !T.cargos.includes(c)) continue;
      for (const s of stops) if (stops.some(o => o !== s && accepts(o, c))) s.want.add(c);
    }
  }
};

// ---------- the wagons on the map: one look per type, the load shows what it carries ----------
const WC_LOAD = { kol: '#151515', malm: '#8a4a3a', flis: '#c8a060' };
const wcDrawBase = drawWagon;
drawWagon = function (cx, cy, a, v, look, k) {
  if ((k === 0 && look.tender) || look.fixed || (look.mirror && k === v.wagons)) return wcDrawBase(cx, cy, a, v, look, k);
  const c = v.mix ? (v.mix[k - 1] || v.cargo) : v.cargo, t = wclassOf(c);
  if (!t || t === 'grain' || t === 'box' || c === 'timmer') return wcDrawBase(cx, cy, a, v, look, k);
  const loaded = v.mix ? mixLoaded(v, k - 1) : v.load > (k - 1) * capOf(v) / Math.max(1, v.wagons) + 0.5;
  isoBox(cx, cy, a, 0.5, 0.2, 2, 2, '#1e1e1e');
  if (t === 'open') {
    isoBox(cx, cy, a, 0.46, 0.2, 4, 6, '#4a3a30', loaded ? WC_LOAD[c] : '#2a2220');
    if (loaded) isoBox(cx, cy, a, 0.36, 0.14, 10, 2, WC_LOAD[c]);
  } else if (t === 'flat') { // steel beams on a flat wagon
    isoBox(cx, cy, a, 0.48, 0.2, 4, 2, '#4a4a50');
    if (loaded) isoBox(cx, cy, a, 0.44, 0.15, 6, 3, '#7a8a9a', '#9aaaba');
  } else if (t === 'tank' || t === 'milk') {
    const milk = t === 'milk', body = milk ? '#e8e8e0' : c === 'bransle' ? '#6a6e74' : '#2a2a2a';
    isoBox(cx, cy, a, 0.48, 0.2, 4, 1.5, '#2a2a2a');
    isoBoxRound(cx, cy, a, 0.44, 0.16, 5.5, 7, body, shade(body, 1.2));
    sideQuad(cx, cy, a, 0.16, -0.22, 0.22, 8, 9.2, milk ? '#3a70c0' : c === 'bransle' ? '#e0b020' : '#5a5a5a');
    isoBox(cx, cy, a, 0.06, 0.05, 12.5, 1.5, shade(body, 0.8)); // the hatch on top
  } else if (t === 'reefer') {
    isoBox(cx, cy, a, 0.48, 0.2, 4, 9, '#e8ece8', '#c8ccc8');
    sideQuad(cx, cy, a, 0.2, -0.24, 0.24, 6, 7, '#3a70c0');
    sideQuad(cx, cy, a, 0.2, -0.06, 0.06, 4.5, 12, loaded ? '#b8bcb8' : '#141414');
  } else if (t === 'stock') { // slatted sides
    isoBox(cx, cy, a, 0.48, 0.2, 4, 9, '#7a5a3a', '#5a5a5a');
    for (let q = -0.22; q < 0.22; q += 0.08) sideQuad(cx, cy, a, 0.2, q, q + 0.04, 7, 12, loaded ? '#e8c8b0' : '#2a1a10');
  }
  for (const q of [-0.16, 0.16]) wheel(cx, cy, a, 0.2, q, 2.2, null);
};
// ---------- the same wagons in the side pictures (trainPicUrl calls this; true = drawn) ----------
function wcPic(r, x, w, c) {
  const t = wclassOf(c);
  if (t === 'open' && c !== 'kol') { r(x + 1, 8, w - 2, 7, '#4a4a4a'); r(x + 1, 8, w - 2, 1, '#6a6a6a'); r(x + 2, 6, w - 4, 2, WC_LOAD[c]); r(x + 5, 5, w - 10, 1, WC_LOAD[c]); return true; }
  if (c === 'stal') { r(x, 13, w, 2, '#4a4a50'); for (const yy of [9, 11]) { r(x + 1, yy, w - 2, 2, '#7a8a9a'); r(x + 1, yy, w - 2, 1, '#9aaaba'); } return true; }
  if (t === 'tank' || t === 'milk') {
    const body = t === 'milk' ? '#e8e8e0' : c === 'bransle' ? '#6a6e74' : '#2a2a2a', band = t === 'milk' ? '#3a70c0' : c === 'bransle' ? '#e0b020' : '#5a5a5a';
    r(x + 2, 7, w - 4, 8, body); r(x + 1, 8, 1, 6, body); r(x + w - 2, 8, 1, 6, body); r(x + 2, 7, w - 4, 1, shade(body, 1.3));
    r(x + 2, 11, w - 4, 1, band); r(x + w / 2 - 1, 5, 2, 2, shade(body, 0.8)); return true;
  }
  if (t === 'reefer') { r(x + 1, 5, w - 2, 10, '#e8ece8'); r(x + 1, 4, w - 2, 1, '#9a9e9a'); r(x + 1, 11, w - 2, 1, '#3a70c0'); r(x + w / 2, 6, 1, 8, 'rgba(0,0,0,.3)'); return true; }
  if (t === 'stock') { r(x + 1, 5, w - 2, 10, '#7a5a3a'); r(x + 1, 4, w - 2, 1, '#3a3a3a'); for (let q = x + 3; q < x + w - 2; q += 3) r(q, 6, 1, 8, '#3a2a1a'); return true; }
  return false;
}
// ---------- trucks: the same types as bodies ----------
Object.assign(TRUCK_BODY, {
  flis: { k: 'tip', c: '#3a7a4a', l: '#c8a060' },
  potatis: { k: 'fridge', l: '#b08850' }, apple: { k: 'fridge', l: '#c83a2a' },
  papper: { k: 'van', c: '#e4e0d4', l: '#2a3a5a' },
});

// ---------- 🔁 a truck's body: changed in a truck depot, like a train's wagons ----------
const BODY_CHANGE = 0.25; // of the truck's price
function openBody(v) {
  openPanel(() => {
    const w = vById(v.id); if (!w) return null;
    const inDepot = w.state === 'depot', cost = Math.round(truckPrice(w.type, cabOf(w)) * BODY_CHANGE / 100) * 100, cur = wclassOf(w.cargo);
    const ks = Object.keys(WCLASS).filter(k => WCLASS[k].cargos.some(c => VT[w.type].cargos.includes(c)));
    return {
      html: `<h3>🔁 ${esc(w.name)} – body</h3>
      ${typeof truckPic === 'function' ? truckPic(w.type, w.cargo, null, cabOf(w)) : ''}
      <div class="row">Now: <b>${cur ? WCLASS[cur].i + ' ' + WCLASS[cur].r : CARGO[w.cargo].n}</b> – carries ${cur ? WCLASS[cur].cargos.map(c => CARGO[c].i + ' ' + CARGO[c].n).join(', ') : CARGO[w.cargo].n}</div>
      ${inDepot ? `<div class="row grid">${ks.map(k => `<button class="chip ${k === cur ? 'on' : ''}" data-a="b" data-v="${k}">${WCLASS[k].i} ${WCLASS[k].r}<br><small>${WCLASS[k].cargos.map(c => CARGO[c].i).join('')}</small></button>`).join('')}</div>
        <div class="row muted" style="font-size:12px">A new body costs ${fmt(cost)}. What is on board is left at the depot.</div>`
      : `<div class="row muted">The body can only be changed in a truck depot.</div><div class="row"><button class="chip ${w.holdDepot && w.goDepot ? 'on' : ''}" data-a="go">${w.holdDepot && w.goDepot ? '🔧 On its way to ' + esc((depById(w.goDepot) || {}).name || 'the depot') + ' – tap to cancel' : '🔧 Go to the nearest depot'}</button></div>`}
      <div class="row grid"><button class="chip" data-a="back">‹ Back</button>${inDepot && w.holdDepot ? '<button class="chip on" data-a="leave">✅ Done – leave the depot</button>' : ''}</div>`,
      h: {
        back: () => openVehicle(w),
        go: () => {
          if (w.holdDepot && w.goDepot) { w.holdDepot = false; w.goDepot = null; return; }
          const d = nearestDepot(w); if (!d) return toast('Build a truck depot 🚚 first (Road → 🏢 Depots → Truck depot)');
          w.holdDepot = true; w.goDepot = d.id; w.path = null; w.pts = null; toast('🚚 ' + esc(w.name) + ' goes to ' + esc(d.name), 2500);
        },
        leave: () => { w.holdDepot = false; toast('🚚 ' + esc(w.name) + ' leaves the depot', 2000); },
        b: k => {
          if (k === cur) return; if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
          spend(cost); w.cargo = WCLASS[k].cargos.find(c => VT[w.type].cargos.includes(c)); w.load = 0; w.loadFrom = null; recalcWants();
          toast(`🔁 ${esc(w.name)} now has a ${WCLASS[k].r.toLowerCase()} (${fmt(cost)})`, 2500);
        },
      },
    };
  }, true);
}
