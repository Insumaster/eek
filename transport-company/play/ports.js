'use strict';
// ===================== ⚓ Harbours, ✈️ airports, ships and planes =====================
// Harbours and airports are built like an industry (2 x 2 tiles). A station nearby (trains, trucks or
// buses) delivers cargo or passengers to them, where it waits for a ship or a plane. Ship and plane lines
// run between a harbour or airport on one map and one on another map of the island. What a ship or a plane
// brings is handed to the stations near the harbour or airport that want it, and trucks or trains take it on.
// Lines run all the time, also while you are on another map.

Object.assign(IND, {
  hamn:      { n: 'Harbour', i: '⚓', prod: null, acc: FREIGHT.slice(), hub: 'ship', col: '#8c8a80' },
  flygplats: { n: 'Airport', i: '✈️', prod: null, acc: ['pass', 'varor', 'mat', 'tidning', 'apple', 'papper', 'mejeri', 'korv'], hub: 'plane', col: '#6a9a4a' },
});
Object.assign(PAD, { hamn: '#8c8a80', flygplats: '#5e8e44' });
COST.hamn = 25000; COST.flyg = 40000; COST.flygbig = 150000;
// Airports come in two sizes: a small airfield (3 x 3 tiles) and a big airport (4 x 4 tiles) that also takes jets.
const HUB_SZ = { hamn: 2, flyg: 3, flygbig: 4 };
const LINE = {
  ship:  { n: 'Cargo Ship', i: '🚢', price: 60000, run: 9000, cap: 300, step: 9, wait: 6, pay: 0.65, cargos: FREIGHT },
  plane: { n: 'Airliner',   i: '✈️', price: 120000, run: 34000, cap: 30, step: 2, wait: 2, pay: 0.55, cargos: ['pass', 'varor', 'mat', 'tidning', 'apple', 'papper', 'mejeri', 'korv'] },
  jet:   { n: 'Jet Airliner', i: '🛫', price: 320000, run: 85000, cap: 120, step: 1, wait: 2, pay: 0.55, cargos: ['pass', 'varor', 'mat', 'tidning', 'apple', 'papper', 'mejeri', 'korv'] },
};
// Ship and plane models by era. A line keeps its model; when the model is no longer made it can be 🔄 replaced.
const LINE_MODELS = {
  ship:  { steamer: { n: 'Steam Freighter', from: 1930, to: 1960, cap: 200, step: 1.4, price: 0.7, run: 1.1 },
           motor:   { n: 'Motor Ship',      from: 1955, to: 1990, cap: 300, step: 1,   price: 1,   run: 1 },
           container: { n: 'Container Ship', from: 1975, to: 9999, cap: 450, step: 0.8, price: 1.6, run: 1.2 },
           green:   { n: 'Green Ship',      from: 2020, to: 9999, cap: 450, step: 0.75, price: 2,  run: 0.6 } },
  plane: { propliner: { n: 'Propliner',     from: 1930, to: 1960, cap: 20,  step: 1.5, price: 0.6, run: 0.7 },
           airliner:  { n: 'Airliner',      from: 1955, to: 1995, cap: 30,  step: 1,   price: 1,   run: 1 },
           regional:  { n: 'Regional Jet',  from: 1990, to: 9999, cap: 50,  step: 0.8, price: 1.4, run: 0.9 } },
  jet:   { jet: { n: 'Jet Airliner', from: 1960, to: 9999, cap: 120, step: 1, price: 1, run: 1 } },
};
const LINE_DEFAULT = { ship: 'motor', plane: 'airliner', jet: 'jet' };
const lineModelKey = L => LINE_MODELS[L.kind][L.model] ? L.model : LINE_DEFAULT[L.kind];
const lineModel = L => LINE_MODELS[L.kind][lineModelKey(L)];
let lineModelsNow = kind => Object.keys(LINE_MODELS[kind]).filter(m => LINE_MODELS[kind][m].from <= curYear() && curYear() <= LINE_MODELS[kind][m].to);
const linePrice = (kind, m) => Math.round(LINE[kind].price * LINE_MODELS[kind][m].price / 1000) * 1000;
const lineRun = L => LINE[L.kind].run * lineModel(L).run;
const SEA_TILES = 96; // a ship or plane trip counts as this many tiles per map it crosses
const flyRate = d => d.big ? 0.3 : 0.15; // how keen people near the airport are to fly
const isHub = d => !!(d && IND[d.type] && IND[d.type].hub);

// ---------- building ----------
function waterBody(i, need) { // is there water here that is at least `need` tiles big?
  if (G.terrain[i] !== 1) return false;
  const seen = new Set([i]), q = [i];
  for (let h = 0; h < q.length && seen.size < need; h++) for (const [dx, dy] of DIRS) {
    const x = q[h] % N + dx, y = ((q[h] / N) | 0) + dy; if (!inb(x, y)) continue; const n = idx(x, y);
    if (!seen.has(n) && G.terrain[n] === 1) { seen.add(n); q.push(n); }
  }
  return seen.size >= need;
}
function hubSpot(x, y, type) {
  const z = HUB_SZ[type] || 2, offs = [];
  for (let oy = 0; oy < z; oy++) for (let ox = 0; ox < z; ox++) offs.push([-ox, -oy]);
  offs.sort((a, b) => Math.hypot(a[0] + (z - 1) / 2, a[1] + (z - 1) / 2) - Math.hypot(b[0] + (z - 1) / 2, b[1] + (z - 1) / 2)); // the tapped tile in the middle first
  for (const [ox, oy] of offs) {
    const x0 = x + ox, y0 = y + oy; let ok = inb(x0, y0) && inb(x0 + z - 1, y0 + z - 1);
    for (let dy = 0; dy < z && ok; dy++) for (let dx = 0; dx < z; dx++) { const i = idx(x0 + dx, y0 + dy); if (G.terrain[i] === 1 || occ[i] || G.road[i] || G.rail[i]) { ok = false; break; } }
    if (!ok) continue;
    if (type === 'hamn' || type === 'hamnpass') {
      let sea = false;
      for (let yy = y0 - 1; yy <= y0 + 2 && !sea; yy++) for (let xx = x0 - 1; xx <= x0 + 2; xx++) if (inb(xx, yy) && waterBody(idx(xx, yy), 20)) { sea = true; break; }
      if (!sea) continue;
    }
    return [x0, y0];
  }
  return null;
}
function buildHub(x, y, type) {
  const spot = hubSpot(x, y, type);
  const z = HUB_SZ[type] || 2;
  if (!spot) return toast(type === 'hamn' || type === 'hamnpass' ? 'A harbour needs 2 x 2 free tiles right by the sea or a big lake' : `${type === 'flygbig' ? 'A big airport' : 'A small airport'} needs ${z} x ${z} free tiles (no road, track or water)`, 3500);
  const [x0, y0] = spot, tiles = [];
  for (let dy = 0; dy < z; dy++) for (let dx = 0; dx < z; dx++) tiles.push(idx(x0 + dx, y0 + dy));
  const cost = COST[type] + tiles.filter(i => G.terrain[i] === 2).length * COST.trees;
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  spend(cost);
  const kind = type === 'hamn' || type === 'hamnpass' ? type : 'flygplats', near = nearestTown(x0, y0);
  let name = (near ? near.name + ' ' : '') + (type === 'flyg' ? 'Airfield' : IND[kind].n); if (G.inds.some(d => d.name === name)) name += ' ' + (G.inds.length + 1);
  const d = { id: G.inds.length, type: kind, x: x0, y: y0, name, ...(kind === 'flygplats' ? { sz: z, big: type === 'flygbig' } : {}), rate: 0, stock: 0, mProd: 0, mTrans: 0, mDel: 0, lProd: 0, lTrans: 0, lDel: 0, out: {}, inbox: {}, mine: true };
  G.inds.push(d);
  for (const i of tiles) { occ[i] = { k: 'i', id: d.id }; G.terrain[i] = 0; }
  recalcCatchments(); for (const i of tiles) redrawAround(i % N, (i / N) | 0);
  fx(x0, y0, '-' + fmt(cost), '#ff9a8a');
  openHub(d);
}

// ---------- every day: hand out what ships and planes brought, and airports fill up with travellers ----------
function hubsTick(dt) {
  for (const d of G.inds) {
    if (!isHub(d)) continue;
    d.out = d.out || {}; d.inbox = d.inbox || {};
    for (const c in d.inbox) {
      if (d.inbox[c] < 0.5) continue;
      const sts = G.stations.filter(s => s.inds.includes(d.id) && s.want.has(c) && stationFor(s, c));
      if (!sts.length) continue;
      const amt = Math.min(d.inbox[c], 40 * dt); d.inbox[c] -= amt; d.mProd += amt; d.mTrans += amt;
      for (const s of sts) addCargo(s, c, amt / sts.length);
    }
    if (d.type === 'flygplats') {
      if (d.popDay == null || G.day - d.popDay > 30) { // people living near the airport want to fly
        const r = d.big ? 10 : 6, z = indSz(d);
        let pop = 0; for (let y = d.y - r; y < d.y + z + r; y++) for (let x = d.x - r; x < d.x + z + r; x++) { if (!inb(x, y)) continue; const o = occ[idx(x, y)]; if (o && o.k === 'h') pop += tilePop(G.towns[o.t], idx(x, y)); }
        d.pop = pop; d.popDay = G.day;
      }
      d.out.pass = Math.min(d.big ? 2000 : 600, (d.out.pass || 0) + d.pop / 24 * flyRate(d) * dt);
    }
  }
}

// ---------- lines between the maps ----------
const lines = () => { const W = G.world; return W ? (W.lines || (W.lines = [])) : G.land ? (G.lines || (G.lines = [])) : []; }; // on the one big island the lines are kept with the map
const hereMap = () => G.world ? G.world.active : 4;
function hubOf(ref) {
  const W = G.world; if (!W && !G.land) return null;
  const m = !W || ref.m === W.active ? G : W.maps[ref.m];
  return m && m.inds[ref.id] && isHub(m.inds[ref.id]) ? m.inds[ref.id] : null;
}
const mapSteps = (a, b) => Math.max(1, Math.abs(a % 3 - b % 3) + Math.abs(((a / 3) | 0) - ((b / 3) | 0)));
// how far a line goes, in map widths: between maps, or on the big island from harbour to harbour
const lineSteps = L => { const sw = typeof shipSteps === 'function' ? shipSteps(L) : null; if (sw) return sw; if (!G.world && G.land) { const a = hubOf(L.a), b = hubOf(L.b); return a && b ? Math.max(1, Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 128 * 10) / 10) : 1; } return mapSteps(L.a.m, L.b.m); };
const lineDays = L => { const t = typeof lineDist === 'function' ? lineDist(L) : null; if (t) return Math.max(0.5, Math.round(t / lineSpeed(L) * 10) / 10); return Math.max(1, Math.round(lineSteps(L) * LINE[L.kind].step * lineModel(L).step)); };
const lineCap = L => { const c = lineModel(L).cap; return L.cargo !== 'pass' && L.kind !== 'ship' ? Math.round(c * 2 / 3) : c; };
function linesTick(dt) {
  const W = G.world || (G.land ? { active: 4 } : null); if (!W) return;
  for (const L of lines()) {
    const T = LINE[L.kind], cost = lineRun(L) * (typeof ageRunF === 'function' ? ageRunF(L) : 1) / 360 * dt;
    G.money -= cost; G.costYear += cost; L.profitThis -= cost; yrData().run += cost;
    if (L.broken > G.day) { L.status = '💨 Broken down – it is old'; continue; } else if (L.broken) { L.broken = 0; L.status = ''; }
    const here = hubOf(L[L.at]), other = hubOf(L[L.at === 'a' ? 'b' : 'a']);
    if (!here || !other) { L.status = 'A harbour or airport is gone'; continue; }
    if (L.state === 'load') {
      here.out = here.out || {};
      const take = Math.min(lineCap(L) - L.load, Math.floor(here.out[L.cargo] || 0));
      if (take > 0) { here.out[L.cargo] -= take; L.load += take; }
      L.t -= dt;
      const waiting = (other.out || {})[L.cargo] > 0;
      if (L.t <= 0 && (L.load >= lineCap(L) || L.load > 0 || waiting || L.t < -T.wait * 3)) { L.state = 'go'; L.t = lineDays(L); }
    } else {
      L.t -= dt;
      if (L.t <= 0) {
        if (L.load > 0) {
          const pay = L.load * SEA_TILES * lineSteps(L) * CARGO[L.cargo].rate * T.pay * (lineModel(L).pay || 1);
          G.money += pay; G.incomeYear += pay; L.profitThis += pay; levyFare(T.i === '🚢' ? 'sea' : 'air', pay);
          { const Y = yrData(); Y.del[L.cargo] = (Y.del[L.cargo] || 0) + L.load; if (typeof goodsPay === 'function') goodsPay(L.cargo, pay); }
          if (L.cargo !== 'pass') { other.inbox = other.inbox || {}; other.inbox[L.cargo] = (other.inbox[L.cargo] || 0) + L.load; }
          other.mDel += L.load;
          if (L[L.at === 'a' ? 'b' : 'a'].m === W.active) fx(other.x, other.y, '+' + fmt(pay));
        }
        L.load = 0; L.at = L.at === 'a' ? 'b' : 'a'; L.state = 'load'; L.t = T.wait;
      }
    }
  }
}
const tickPorts = tick;
tick = function (dt) {
  const y0 = Math.floor(G.day / 360);
  tickPorts(dt); hubsTick(dt); linesTick(dt);
  if (Math.floor(G.day / 360) !== y0) for (const L of lines()) { L.profitAll = orElse(L.profitAll, L.profitLast || 0) + L.profitThis; L.profitLast = L.profitThis; L.profitThis = 0; }
};
function buyLine(from, toRef, kind, cargo, model) {
  const T = LINE[kind]; model = LINE_MODELS[kind][model] ? model : lineModelsNow(kind).pop() || LINE_DEFAULT[kind];
  const price = linePrice(kind, model); if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
  spend(price);
  const n = lines().filter(l => l.kind === kind).length + 1;
  const L = { id: G.nextId++, kind, model, name: LINE_MODELS[kind][model].n + ' ' + n, cargo, a: { m: hereMap(), id: from.id }, b: toRef, at: 'a', state: 'load', t: T.wait, load: 0, profitThis: 0, profitLast: 0, value: price, built: G.day };
  lines().push(L);
  toast(`${T.i} ${L.name} starts: ${esc(from.name)} ⇄ ${esc(hubOf(toRef).name)}`, 3500);
  return L;
}
function lineStatus(L) {
  if (L.broken > G.day) return '💨 Broken down – it is old';
  const a = hubOf(L[L.at]), b = hubOf(L[L.at === 'a' ? 'b' : 'a']);
  if (!a || !b) return L.status || '';
  return L.state === 'load' ? `Loading at ${esc(a.name)} – ${L.load}/${lineCap(L)}` : `${L.kind === 'ship' ? 'Sailing' : 'Flying'} to ${esc(b.name)} with ${L.load} – ${Math.ceil(L.t)} day${Math.ceil(L.t) === 1 ? '' : 's'} left`;
}
function openLine(L) {
  openPanel(() => {
    if (!lines().includes(L)) return null;
    const T = LINE[L.kind], a = hubOf(L.a), b = hubOf(L.b);
    return {
      html: `<h3>${T.i} ${esc(L.name)}</h3>
      <div class="row"><b>Route:</b> ${esc(a ? a.name : '?')} <span class="muted">(${MAP_NAMES[L.a.m]})</span> ⇄ ${esc(b ? b.name : '?')} <span class="muted">(${MAP_NAMES[L.b.m]})</span></div>
      <div class="row"><b>Cargo:</b> ${CARGO[L.cargo].i} ${CARGO[L.cargo].n} · up to ${lineCap(L)} · ${lineDays(L)} days each way</div>
      <div class="row"><b>Status:</b> ${lineStatus(L)}</div>${lineAboard(L)}
      <div class="row">Profit this year: <b class="${L.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(L.profitThis)}</b> · last year: <b class="${L.profitLast >= 0 ? 'pos' : 'neg'}">${fmt(L.profitLast)}</b></div>
      <div class="row muted">${lineModel(L).n} · built ${lineModel(L).from}${lineModel(L).to < 9999 ? '–' + lineModel(L).to : ' and on'} · running cost ${fmt(Math.round(lineRun(L)))}/yr</div>
      ${typeof oldNote === 'function' ? oldNote(lineModel(L).to, L) : ''}
      <div class="row grid">${typeof svcBtn === 'function' ? svcBtn(L) : ''}${curYear() > lineModel(L).to ? '<button class="chip on" data-a="repl">🔄 Replace</button>' : ''}<button class="chip ${L._sure ? 'on' : ''}" data-a="sell">${L._sure ? '⚠️ Sure? Tap to sell' : '💲 Sell (' + fmt(Math.round(L.value * 0.5)) + ')'}</button></div>`,
      h: { svc: () => askService(L), repl: () => openReplaceLine(L), sell: () => { if (!L._sure) { L._sure = true; setTimeout(() => { L._sure = false; }, 4000); return; } G.money += Math.round(L.value * 0.5); { const A = lines(), k = A.indexOf(L); if (k >= 0) A.splice(k, 1); } toast(L.name + ' sold'); closePanel(); } },
    };
  }, true);
}
// The panel of a harbour or an airport: what waits here, what came in, its lines, and a new line.
function openHub(d) {
  selSt = null;
  const D = IND[d.type], kind = D.hub, pick = { to: null, cargo: kind === 'plane' ? 'pass' : null, kind };
  openPanel(() => {
    const W = G.world || (G.land ? { active: 4, open: [], maps: [] } : null); if (!W) return null;
    const kinds = (kind === 'plane' && d.big ? ['plane', 'jet'] : [kind]).filter(k => lineModelsNow(k).length);
    if (!kinds.includes(pick.kind)) pick.kind = kinds[0] || kind;
    const models = lineModelsNow(pick.kind); if (!models.includes(pick.model)) pick.model = models[models.length - 1];
    const T = LINE[pick.kind], M = LINE_MODELS[pick.kind][pick.model] || LINE_MODELS[pick.kind][LINE_DEFAULT[pick.kind]];
    if (pick.kind === 'ship' && typeof shipCargos === 'function' && pick.cargo && !shipCargos(pick.model).includes(pick.cargo)) pick.cargo = null;
    const mine = lines().filter(L => (L.a.m === W.active && L.a.id === d.id) || (L.b.m === W.active && L.b.id === d.id));
    const targets = [];
    for (let m = 0; m < 9; m++) if (m !== W.active && W.open[m] && W.maps[m]) for (const o of W.maps[m].inds) if (o.type === d.type && (pick.kind !== 'jet' || o.big)) targets.push({ m, id: o.id, name: o.name });
    if (!G.world && G.land) for (const o of G.inds) if (o !== d && o.type === d.type && (pick.kind !== 'jet' || o.big) && owned(idx(o.x, o.y))) targets.push({ m: 4, id: o.id, name: o.name, far: Math.round(Math.hypot(o.x - d.x, o.y - d.y)) });
    // on the big island: can this ship get there and back? If not, say why on the button
    if (pick.kind === 'ship' && !G.world && G.land && typeof waterWay === 'function') {
      const big = typeof isSmallBoat === 'function' && !isSmallBoat(pick.model || LINE_DEFAULT.ship);
      for (const t of targets) {
        const o = t.m === 4 && G.inds.find(q => q.id === t.id); if (!o) continue;
        if (waterWay(d, o, big) && waterWay(o, d, big)) continue;
        t.why = big && waterWay(d, o, false) && waterWay(o, d, false) ? '⛔ Too big for ↔ canals' : '⛔ No water route';
      }
    }
    if (pick.to && !targets.some(t => t.m === pick.to.m && t.id === pick.to.id && !t.why)) pick.to = null;
    const list = (obj) => Object.keys(obj || {}).filter(c => obj[c] >= 1).map(c => `${CARGO[c].i} ${Math.floor(obj[c])}`).join(' · ') || '<span class="muted">nothing</span>';
    const price = linePrice(pick.kind, pick.model || LINE_DEFAULT[pick.kind]), okBuy = pick.to && pick.cargo && G.money >= price;
    return {
      html: `<h3>${D.i} ${esc(d.name)}</h3>
      <div class="row muted">${kind === 'ship' ? 'Ships carry freight to harbours on other maps of the island.' : 'Planes fly passengers and light freight to airports on other maps.'} A station near it delivers here, and picks up what ${kind === 'ship' ? 'ships' : 'planes'} bring.</div>
      <div class="row"><b>Waiting to leave:</b> ${list(d.out)}</div>
      <div class="row"><b>Arrived, waiting for a train or truck:</b> ${list(d.inbox)}</div>
      ${d.type === 'flygplats' ? `<div class="row muted">🧍 About ${Math.round((d.pop || 0) / 24 * flyRate(d) * 30)} people a month want to fly from here – more if buses or trains bring them.${d.big ? '' : ' A big airport draws more people and takes jets.'}</div>` : ''}
      <div class="row"><b>${T.i} Lines:</b></div>
      <div class="list">${mine.map(L => `<button data-a="line" data-v="${L.id}"><span>${LINE[L.kind].i} ${esc(L.name)} ${CARGO[L.cargo].i}</span><span class="${L.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(L.profitThis)}</span></button>`).join('') || '<div class="muted">No lines yet.</div>'}</div>
      <div class="row"><b>New ${kind === 'ship' ? 'ship line' : 'flight'}</b> <span class="muted">(${fmt(price)}, ${fmt(Math.round(T.run * M.run))}/yr)</span></div>
      ${models.length > 1 ? `<div class="row grid">${models.map(m => `<button class="chip ${pick.model === m ? 'on' : ''}" data-a="mo" data-v="${m}">${LINE_MODELS[pick.kind][m].n}<br><small>${LINE_MODELS[pick.kind][m].cap} ${pick.kind === 'ship' ? 't' : 'seats'} · ${fmt(linePrice(pick.kind, m))}</small></button>`).join('')}</div>` : `<div class="row muted">${M.n} · ${M.cap} ${pick.kind === 'ship' ? 't' : 'seats'}</div>`}
      ${typeof linePic === 'function' ? linePic(pick.kind, pick.model) : ''}${pick.kind === 'ship' && typeof yardNote === 'function' ? yardNote(d, pick.model) : ''}${vehInfo(pick.kind, pick.model)}
      ${kinds.length > 1 ? `<div class="row grid">${kinds.map(k => `<button class="chip ${pick.kind === k ? 'on' : ''}" data-a="k" data-v="${k}">${LINE[k].i} ${LINE[k].n}<br><small>${LINE_MODELS[k][lineModelsNow(k).pop()].cap} people · ${k === 'jet' ? 'big airports only' : 'any airport'}</small></button>`).join('')}</div>` : ''}
      ${targets.length ? `<div class="row grid">${targets.map((t, k) => `<button class="chip ${pick.to && pick.to.m === t.m && pick.to.id === t.id ? 'on' : ''}" data-a="to" data-v="${k}" ${t.why ? 'disabled style="opacity:.55"' : ''}>${esc(t.name)}<br><small>${t.why ? '<span class="neg">' + t.why + '</span>' : (t.far != null ? t.far + ' tiles away' : MAP_NAMES[t.m]) + ' · ' + mapSteps(W.active, t.m) * T.step + ' days'}</small></button>`).join('')}</div>
      ${targets.some(t => t.why) ? `<div class="row muted" style="font-size:12px">⛔ Dig a ⛏️ canal to reach them. Mind the ➡️ one-way canals: a ship must get there and back.</div>` : ''}
      <div class="row grid">${(pick.kind === 'ship' && typeof shipCargos === 'function' ? shipCargos(pick.model) : T.cargos).map(c => `<button class="chip ${pick.cargo === c ? 'on' : ''}" data-a="c" data-v="${c}">${CARGO[c].i} ${CARGO[c].n}</button>`).join('')}</div>
      <button class="big" data-a="buy" ${okBuy ? '' : 'disabled style="opacity:.5"'}>Buy ${T.n.toLowerCase()} →</button>`
      : `<div class="row neg">${pick.kind === 'jet' ? 'Jets need a big airport at both ends: build one on another map of the island first.' : `Build ${kind === 'ship' ? 'a harbour' : 'an airport'} on another map of the island first (🗺️ next to the money).`}</div>`}`,
      h: {
        line: id => { const L = lines().find(l => l.id === +id); if (L) openLine(L); },
        to: k => { const t = targets[+k]; pick.to = { m: t.m, id: t.id }; },
        c: c => { pick.cargo = c; },
        k: k => { pick.kind = k; pick.model = null; }, mo: m => { pick.model = m; },
        buy: () => { if (!pick.to || !pick.cargo) return toast('Choose where to and what to carry'); const L = buyLine(d, pick.to, pick.kind, pick.cargo, pick.model); if (L) openLine(L); },
      },
    };
  }, true);
}
const openIndBase = openInd;
openInd = function (d) { if (isHub(d)) return openHub(d); return openIndBase(d); };

// ---------- the look ----------
const indSpritePorts = indSprite;
indSprite = function (type, d) {
  if (type === 'hamnpass') return ferryTerminalSprite();
  if (type !== 'hamn' && type !== 'flygplats') return indSpritePorts(type, d);
  if (d && d.sz > 2) return airportSprite(d.sz);
  return sprite('i' + type, 2 * TW + 30, 210, 210 - TH - 10, g => {
    if (type === 'hamn') {
      block(g, -0.98, -0.98, 0.98, 0.98, 0, 2, '#8c8a80', '#a8a498');            // the quay
      for (const [u, v] of [[-0.9, 0.9], [-0.3, 0.9], [0.3, 0.9], [0.9, 0.9], [0.9, 0.3], [0.9, -0.3]]) block(g, u - 0.03, v - 0.03, u + 0.03, v + 0.03, 2, 3, '#333');
      shadow(g, -0.9, -0.9, -0.05, -0.2, 0.3);
      block(g, -0.9, -0.9, -0.05, -0.2, 2, 14, '#a0603a'); roof(g, -0.93, -0.93, -0.02, -0.17, 16, 7, '#5a5a62', '#a0603a', true);
      winY(g, -0.9, -0.05, -0.2, 4, 12, 4, 1, () => '#2e3440');
      const cols = ['#c0392b', '#2a6aa8', '#e0a020', '#3a8a4a', '#8a4aa0'];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) block(g, 0.05 + c * 0.25, -0.85 + r * 0.32, 0.27 + c * 0.25, -0.6 + r * 0.32, 2, 6, cols[(r * 3 + c) % 5], shade(cols[(r * 3 + c) % 5], 1.2));
      block(g, 0.15 + 0.25, -0.75, 0.37 + 0.25, -0.5, 8, 6, cols[3], shade(cols[3], 1.2));
      // the crane
      for (const [u, v] of [[-0.55, 0.15], [-0.25, 0.15], [-0.55, 0.45], [-0.25, 0.45]]) block(g, u - 0.025, v - 0.025, u + 0.025, v + 0.025, 2, 30, '#d8a020');
      block(g, -0.6, 0.1, -0.2, 0.5, 32, 6, '#e0b030'); block(g, -0.45, 0.25, 0.75, 0.35, 40, 3, '#d8a020'); block(g, -0.85, 0.25, -0.45, 0.35, 40, 3, '#d8a020');
      const [hx, hy] = P(0.6, 0.3, 40); g.strokeStyle = '#333'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx, hy + 22); g.stroke();
      block(g, 0.55, 0.25, 0.65, 0.35, 16, 3, '#555');
    } else {
      // a grass airfield with a paved runway, a hangar and a little control tower
      poly(g, [P(-0.98, -0.2, 0.3), P(0.98, -0.2, 0.3), P(0.98, 0.2, 0.3), P(-0.98, 0.2, 0.3)], '#4a4a4e');
      g.fillStyle = '#f4f0e0'; for (let u = -0.85; u < 0.9; u += 0.25) poly(g, [P(u, -0.015, 0.4), P(u + 0.12, -0.015, 0.4), P(u + 0.12, 0.015, 0.4), P(u, 0.015, 0.4)], '#f4f0e0');
      for (const u of [-0.93, 0.85]) for (let k = -0.15; k <= 0.16; k += 0.075) poly(g, [P(u, k - 0.01, 0.4), P(u + 0.08, k - 0.01, 0.4), P(u + 0.08, k + 0.01, 0.4), P(u, k + 0.01, 0.4)], '#f4f0e0');
      shadow(g, -0.85, 0.4, -0.05, 0.92, 0.3);
      block(g, -0.85, 0.4, -0.05, 0.92, 0, 12, '#9aa4ae', '#7a848e');
      { const xm = -0.45; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, z = 12 + Math.sin(a) * 7, x0 = -0.85 + k * 0.1; if (k < 8) poly(g, [P(x0, 0.4, 12 + Math.sin(a) * 7), P(x0 + 0.1, 0.4, 12 + Math.sin((k + 1) / 8 * Math.PI) * 7), P(x0 + 0.1, 0.92, 12 + Math.sin((k + 1) / 8 * Math.PI) * 7), P(x0, 0.92, z)], shade('#8a949e', 0.8 + 0.3 * Math.cos(a))); } void xm; }
      poly(g, [P(-0.75, 0.92, 0), P(-0.15, 0.92, 0), P(-0.15, 0.92, 10), P(-0.75, 0.92, 10)], '#3a3e44');
      shadow(g, 0.35, 0.45, 0.75, 0.85);
      block(g, 0.35, 0.45, 0.75, 0.85, 0, 8, '#f0ece0'); winY(g, 0.35, 0.75, 0.85, 2, 6, 3, 1, () => '#4a6080');
      block(g, 0.6, -0.75, 0.72, -0.63, 0, 22, '#f0ece0'); block(g, 0.56, -0.79, 0.76, -0.59, 22, 6, '#9cd0ec', '#e04a3a');
      block(g, -0.75, -0.75, -0.73, -0.73, 0, 14, '#ddd'); block(g, -0.73, -0.76, -0.6, -0.72, 11, 3, '#ff7a2a');
    }
  });
};
// The two airports. z = 3: a small airfield on grass with a wooden terminal, a hangar, a little tower and a
// water tower. z = 4: a big paved airport with a long runway, parking stands, helipads, an office block and a
// tall control tower. (u, v) are tiles from the middle, as the picture is seen.
function airportSprite(z) {
  const H = 300, h = z / 2;
  return sprite('iair' + z, z * TW + 40, H, H - z * TH / 2 - 14, g => {
    const R = (u0, v0, u1, v1, zz, col) => poly(g, [P(u0, v0, zz), P(u1, v0, zz), P(u1, v1, zz), P(u0, v1, zz)], col);
    const specks = (u0, v0, u1, v1, n, cols, seed) => { for (let k = 0; k < n; k++) { const [px, py] = P(u0 + hash(k, seed) * (u1 - u0), v0 + hash(seed, k) * (v1 - v0), 0.3); g.fillStyle = cols[k % cols.length]; g.fillRect(px | 0, py | 0, 2, 1); } };
    const line = (pts, col, w = 1) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    const fence = (a, b) => { // a low blue fence along one edge
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.18);
      line([P(a[0], a[1], 4), P(b[0], b[1], 4)], '#3c7ad4');
      for (let k = 0; k <= n; k++) { const u = a[0] + (b[0] - a[0]) * k / n, v = a[1] + (b[1] - a[1]) * k / n; line([P(u, v, 0), P(u, v, 4.5)], '#2c5aa8'); }
    };
    const hangar = (u0, v0, u1, v1, wh, rh, wall, rc) => { // a hangar with a round roof; its big door looks out to the front left
      shadow(g, u0, v0, u1, v1, 0.35);
      block(g, u0, v0, u1, v1, 0, wh, wall);
      const n = 12, at = k => wh + Math.sin(k / n * Math.PI) * rh, uk = k => u0 + (u1 - u0) * k / n;
      for (let k = 0; k < n; k++) poly(g, [P(uk(k), v0, at(k)), P(uk(k + 1), v0, at(k + 1)), P(uk(k + 1), v1, at(k + 1)), P(uk(k), v1, at(k))], shade(rc, 0.7 + 0.45 * Math.cos((k + 0.5) / n * Math.PI - 0.5)));
      for (let t = 1, nt = Math.max(4, Math.round((v1 - v0) * 5)); t < nt; t++) { const v = v0 + (v1 - v0) * t / nt, pts = []; for (let k = 0; k <= n; k++) pts.push(P(uk(k), v, at(k) + 0.3)); line(pts, shade(rc, 0.55), 0.8); }
      const end = []; for (let k = 0; k <= n; k++) end.push(P(uk(k), v1, at(k))); poly(g, end, shade(wall, 0.85));
      const m = (u1 - u0) * 0.1, ins = []; for (let k = 0; k <= n; k++) ins.push(P(u0 + m + (u1 - u0 - 2 * m) * k / n, v1, wh + Math.sin(k / n * Math.PI) * rh * 0.8));
      poly(g, ins, '#5aa0e8'); for (let k = 1; k < 4; k++) { const u = u0 + m + (u1 - u0 - 2 * m) * k / 4; line([P(u, v1, wh), P(u, v1, wh + Math.sin(k / 4 * Math.PI) * rh * 0.8)], '#3a70b8', 0.8); }
      poly(g, [P(u0 + m, v1, 0), P(u1 - m, v1, 0), P(u1 - m, v1, wh), P(u0 + m, v1, wh)], '#30343c');
    };
    const win = (r, c) => (r + c) % 5 === 3 ? '#ffd870' : '#2c3c5c';
    if (z === 3) {
      // ---- the small airfield ----
      R(-h, -h, h, h, 0, '#5c9440'); specks(-h, -h, h, h, 260, ['#4c8034', '#6aa44c', '#548a3a'], 3);
      fence([-h, -h], [h, -h]); fence([-h, -h], [-h, h]);
      R(-1.35, 0.55, 1.35, 1.25, 0.3, '#5c5c60'); specks(-1.35, 0.55, 1.35, 1.25, 120, ['#6c6c70', '#4c4c50'], 5);
      for (let u = -1.0; u < 1.0; u += 0.3) R(u, 0.88, u + 0.15, 0.92, 0.4, '#ecebe2');
      for (const u0 of [-1.3, 1.18]) for (let v = 0.62; v < 1.2; v += 0.12) R(u0, v, u0 + 0.12, v + 0.06, 0.4, '#ecebe2');
      for (const [a, b] of [[[-0.9, -0.2], [-0.4, 0.55]], [[-0.55, -0.2], [0.1, 0.55]], [[0.4, -0.9], [0.7, 0.55]]]) line([P(a[0], a[1], 0.3), P(b[0], b[1], 0.3)], '#7a6438', 1.6);
      hangar(-1.38, -1.38, -0.55, -0.25, 7, 8, '#7a4a28', '#3e424c');
      shadow(g, -0.35, -1.38, 0.6, -0.92, 0.3);
      block(g, -0.35, -1.38, 0.6, -0.92, 0, 8, '#7c4a28', '#3a3c44'); winY(g, -0.35, 0.6, -0.92, 1.5, 7, 6, 1, win); winX(g, -1.38, -0.92, 0.6, 1.5, 7, 2, 1, win);

      block(g, 0.05, -1.36, 0.55, -1.02, 8, 6, '#6e4024', '#34363e'); winY(g, 0.05, 0.55, -1.02, 9, 13, 3, 1, win);
      block(g, 0.2, -1.3, 0.42, -1.1, 14, 5, '#6a3c20');
      block(g, 0.13, -1.37, 0.49, -1.03, 19, 5, '#24324a', '#2e3038'); winY(g, 0.13, 0.49, -1.03, 19.5, 23.5, 3, 1, () => '#ffd870'); winX(g, -1.37, -1.03, 0.49, 19.5, 23.5, 3, 1, () => '#ffd870');
      for (const [u, v] of [[0.95, -1.25], [1.25, -1.25], [0.95, -0.95], [1.25, -0.95]]) block(g, u - 0.02, v - 0.02, u + 0.02, v + 0.02, 0, 15, '#4a4a50');
      for (let k = 0; k < 4; k++) block(g, 0.9, -1.3, 1.3, -0.9, 15 + k * 3, 3, k % 2 ? '#3a78d0' : '#f2f2f0');
      roof(g, 0.9, -1.3, 1.3, -0.9, 27, 3, '#3a78d0', '#3a78d0');
      block(g, 1.33, -0.45, 1.35, -0.43, 0, 15, '#e0e0e0'); block(g, 1.15, -0.46, 1.33, -0.42, 12, 3, '#ff7a2a');
      fence([-h, h], [h, h]); fence([h, -h], [h, h]);
    } else {
      // ---- the big airport ----
      R(-h, -h, h, h, 0, '#7a7a7e'); specks(-h, -h, h, h, 420, ['#6a6a6e', '#8a8a8e', '#5e5e62'], 7);
      fence([-h, -h], [h, -h]); fence([-h, -h], [-h, h]);
      R(-1.92, 1.05, 1.92, 1.88, 0.3, '#4c4c50'); specks(-1.92, 1.05, 1.92, 1.88, 160, ['#5c5c60', '#3e3e42'], 9);
      for (let u = -1.35; u < 1.35; u += 0.36) R(u, 1.44, u + 0.18, 1.49, 0.4, '#f0efe6');
      for (const u0 of [-1.86, 1.58]) for (let k = 0; k < 5; k++) R(u0, 1.14 + k * 0.15, u0 + 0.28, 1.21 + k * 0.15, 0.4, '#f0efe6');
      for (let u = -1.85; u <= 1.86; u += 0.26) for (const v of [1.08, 1.85]) R(u, v - 0.02, u + 0.05, v + 0.02, 0.5, Math.round(u * 4) % 2 ? '#ffd23a' : '#20242a');
      line([P(-1.0, 0.92, 0.4), P(1.9, 0.92, 0.4)], '#e8c030', 1);
      for (const [u0, u1] of [[-0.35, 0.3], [0.45, 1.1], [1.25, 1.9]]) line([P(u0, 0.1, 0.4), P(u1, 0.1, 0.4), P(u1, 0.78, 0.4), P(u0, 0.78, 0.4), P(u0, 0.1, 0.4)], '#f4f2ea', 1.4);
      for (const [cu, cv] of [[-0.72, -0.55], [-0.72, 0.38]]) {
        const ring = r => { const pts = []; for (let k = 0; k <= 24; k++) pts.push(P(cu + Math.cos(k / 24 * Math.PI * 2) * r, cv + Math.sin(k / 24 * Math.PI * 2) * r, 0.4)); return pts; };
        g.setLineDash([3, 2]); line(ring(0.3), '#f4f2ea', 1.4); g.setLineDash([]); line(ring(0.17), '#f4f2ea', 1.2); line(ring(0.05), '#ffd23a', 2);
      }
      hangar(-1.92, -1.5, -1.08, 0.78, 8, 10, '#5c4434', '#a8b0c0');

      shadow(g, -0.65, -1.92, 0.05, -1.3, 0.4);
      block(g, -0.65, -1.92, 0.05, -1.3, 0, 26, '#e6e2d8', '#c8c4ba'); winY(g, -0.65, 0.05, -1.3, 3, 25, 4, 5, (r, c) => (r * 3 + c) % 7 === 2 ? '#ffd870' : '#3a5ea8'); winX(g, -1.92, -1.3, 0.05, 3, 25, 3, 5, () => '#34549a');
      block(g, -0.68, -1.95, 0.08, -1.27, 26, 2, '#a86a3a');
      block(g, -0.65, -1.3, -0.25, -0.95, 0, 20, '#e6e2d8', '#c8c4ba'); winY(g, -0.65, -0.25, -0.95, 3, 19, 2, 4, () => '#3a5ea8'); winX(g, -1.3, -0.95, -0.25, 3, 19, 2, 4, () => '#34549a');
      block(g, -0.68, -1.33, -0.22, -0.92, 20, 2, '#a86a3a');
      shadow(g, 0.55, -1.88, 0.95, -1.48, 0.5);
      block(g, 0.58, -1.85, 0.92, -1.51, 0, 32, '#eceae4');
      for (const zz of [6, 14, 22]) block(g, 0.56, -1.87, 0.94, -1.49, zz, 2.5, '#3a68c0');
      block(g, 0.46, -1.97, 1.04, -1.39, 32, 8, '#1e2c44', '#2a2c32'); winY(g, 0.46, 1.04, -1.39, 33, 39, 4, 1, () => '#ffd870'); winX(g, -1.97, -1.39, 1.04, 33, 39, 4, 1, () => '#ffd870');
      block(g, 0.5, -1.93, 1.0, -1.43, 40, 2, '#33363c');
      block(g, 0.73, -1.7, 0.76, -1.67, 42, 10, '#222'); block(g, 0.62, -1.74, 0.86, -1.64, 49, 2.5, '#3a3a3e');
      fence([-h, h], [h, h]); fence([h, -h], [h, h]);
    }
  });
}
// Where a plane stands at an airport, in tiles from the middle as the picture is seen.
function planeSpot(d, kind) {
  const z = indSz(d), [cu, cv] = rotPt(d.x + z / 2, d.y + z / 2);
  const [u, v, a] = z === 4 ? (kind === 'jet' ? [0.78, 0.45, -Math.PI / 2] : [0.0, 0.45, -Math.PI / 2]) : z === 3 ? [0.2, 0.9, 0] : [-0.1, 0, 0];
  const [x, y] = unrotPt(cu + u, cv + v), f = unrotVec(Math.cos(a), Math.sin(a));
  return { x, y, a: Math.atan2(f[1], f[0]) };
}
// Ships at the quay and planes on the runway while they load.
function hubDock(d) {
  if (d.dock !== undefined) return d.dock;
  let best = null;
  for (let y = d.y - 1; y <= d.y + 2; y++) for (let x = d.x - 1; x <= d.x + 2; x++) if (inb(x, y) && G.terrain[idx(x, y)] === 1) { const dd = Math.hypot(x - d.x - 0.5, y - d.y - 0.5); if (!best || dd < best.dd) best = { x, y, dd }; }
  d.dock = best ? [best.x + 0.5, best.y + 0.5] : null; return d.dock;
}
function pushLines(D, vis) {
  const W = G.world || (G.land ? { active: 4 } : null); if (!W) return;
  for (const L of lines()) {
    if (L.kind !== 'ship' && L.state === 'go') { pushFlying(L, D, vis, W); continue; }
    if (L.state !== 'load' || L[L.at].m !== W.active) continue;
    const d = G.inds[L[L.at].id]; if (!d) continue;
    const mk = lineModelKey(L), broke = L.broken > G.day;
    if (L.kind === 'ship') {
      const p = hubDock(d); if (!p) continue;
      const dir = Math.abs(p[0] - d.x - 1) > Math.abs(p[1] - d.y - 1) ? Math.PI / 2 : 0;
      if (!vis(iso(p[0], p[1]))) continue;
      D.push({ d: depth(p[0], p[1]), fn: () => drawShip(L, p[0], p[1], dir, broke) });
    } else {
      const sp = planeSpot(d, L.kind); if (!vis(iso(sp.x, sp.y))) continue;
      D.push({ d: depth(sp.x, sp.y) + 0.2, fn: () => drawPlane(L, sp.x, sp.y, sp.a, 0, 1, broke) });
    }
  }
}

// A plane, z pixels up in the air, see-through by alpha (it fades in and out far from the airports).
function drawPlane(L, cx, cy, a, z, alpha, broke) {
  const mk = lineModelKey(L), big = L.kind === 'jet', sc = big ? 1.15 : mk === 'propliner' ? 0.65 : mk === 'regional' ? 0.9 : 0.8;
  const fx0 = Math.cos(a), fy0 = Math.sin(a), at = k => [cx + fx0 * k, cy + fy0 * k], c = iso(cx, cy);
  if (z > 0) { ctx.fillStyle = `rgba(0,0,0,${0.25 * alpha * Math.max(0.2, 1 - z / 90)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y, 14 * sc, 6 * sc, 0, 0, Math.PI * 2); ctx.fill(); } // its shadow on the ground
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(0, -z); ctx.translate(c.x, c.y); ctx.scale(sc, sc); ctx.translate(-c.x, -c.y); ISO_ROUND = true;
  try {
    isoBox(cx, cy, a, 0.75, big ? 0.15 : 0.12, 2, big ? 5 : 4, '#f0f0ec', '#ffffff', '#9cc2de');
    isoBox(...at(0.02), a, big ? 0.2 : 0.16, 0.8, 4, 1, '#d8d8d4');
    if (big) for (const s2 of [-0.2, 0.2]) { const q = at(0.08); isoBox(q[0] - fy0 * s2, q[1] + fx0 * s2, a, 0.14, 0.07, 2.5, 2, '#9aa0a8'); }
    isoBox(...at(-0.32), a, 0.1, 0.3, 5, 1, '#d8d8d4'); isoBox(...at(-0.33), a, 0.1, 0.03, 5, 6, big ? '#2a68c0' : mk === 'propliner' ? '#5a6a3a' : mk === 'regional' ? '#3a8a5a' : '#c0392b');
    if (mk === 'propliner') for (const s2 of [-0.22, 0.22]) { const q = at(0.08); isoBox(q[0] - fy0 * s2, q[1] + fx0 * s2, a, 0.12, 0.06, 3, 2.5, '#5a5e64'); }
    if (broke && typeof drawSmoke === 'function') { const q = at(0.08); drawSmoke(q[0] - fy0 * 0.22, q[1] + fx0 * 0.22, 6); }
  } finally { ISO_ROUND = false; ctx.restore(); }
}
// Where the runway is at an airport (in the turned view: from end to end along u, at v), and the stand.
function runwayOf(d) {
  const z = indSz(d), [cu, cv] = rotPt(d.x + z / 2, d.y + z / 2), [v, e] = z === 4 ? [1.465, 1.8] : z === 3 ? [0.9, 1.25] : [0, 0.9];
  const at = (u, vv = v) => { const [x, y] = unrotPt(cu + u, cv + vv); return [x, y]; };
  const sp = planeSpot(d, 'plane'), [su, sv] = rotPt(sp.x, sp.y);
  return { at, e, stand: [sp.x, sp.y], standU: su - cu, onRunway: Math.abs(sv - cv - v) < 0.15 };
}
// A point a share f along a line of points [x, y, z].
function alongPts(P, f) {
  let tot = 0; const seg = []; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) || 0.001; seg.push(l); tot += l; }
  let d = Math.max(0, Math.min(1, f)) * tot;
  for (let k = 1; k < P.length; k++) { if (d <= seg[k - 1] || k === P.length - 1) { const r = Math.min(1, d / seg[k - 1]), a = P[k - 1], b = P[k]; return { x: a[0] + (b[0] - a[0]) * r, y: a[1] + (b[1] - a[1]) * r, z: a[2] + (b[2] - a[2]) * r, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; } d -= seg[k - 1]; }
}
// The first part of a flight: it taxis from its stand to the end of the runway, rolls faster and faster along it
// and climbs away. The last part: it comes in low over the far end, lands on the runway, slows down and taxis to
// its stand.
function pushFlying(L, D, vis, W) {
  const total = L.tot || lineDays(L), gone = total - L.t, A = Math.min(1.6, total * 0.45);
  let d, p, alpha = 1;
  if (gone < A) {
    d = G.inds[L[L.at].id]; if (!d || !isHub(d)) return;
    const R = runwayOf(d), f = gone / A, s = R.stand, t1 = R.at(R.standU), t2 = R.at(-R.e), lift = R.at(R.e * 0.25), away = R.at(R.e + 7);
    const taxi = R.onRunway ? [[s[0], s[1], 0], [t2[0], t2[1], 0]] : [[s[0], s[1], 0], [t1[0], t1[1], 0], [t2[0], t2[1], 0]];
    if (f < 0.35) p = alongPts(taxi, f / 0.35);
    else if (f < 0.62) p = alongPts([[t2[0], t2[1], 0], [lift[0], lift[1], 0]], ((f - 0.35) / 0.27) ** 2);
    else { p = alongPts([[lift[0], lift[1], 0], [away[0], away[1], 70]], (f - 0.62) / 0.38); p.z = 70 * ((f - 0.62) / 0.38) ** 1.4; alpha = f > 0.85 ? 1 - (f - 0.85) / 0.15 : 1; }
  } else if (L.t < A) {
    d = G.inds[L[L.at === 'a' ? 'b' : 'a'].id]; if (!d || !isHub(d)) return;
    const R = runwayOf(d), f = 1 - L.t / A, from = R.at(-R.e - 7), touch = R.at(-R.e * 0.7), stop = R.at(R.e * 0.45), t1 = R.at(R.standU), s = R.stand;
    if (f < 0.4) { p = alongPts([[from[0], from[1], 70], [touch[0], touch[1], 0]], f / 0.4); p.z = 70 * (1 - f / 0.4) ** 1.4; alpha = f < 0.15 ? f / 0.15 : 1; }
    else if (f < 0.68) p = alongPts([[touch[0], touch[1], 0], [stop[0], stop[1], 0]], 1 - (1 - (f - 0.4) / 0.28) ** 2);
    else p = alongPts(R.onRunway ? [[stop[0], stop[1], 0], [s[0], s[1], 0]] : [[stop[0], stop[1], 0], [t1[0], t1[1], 0], [s[0], s[1], 0]], (f - 0.68) / 0.32);
  } else return;
  if (!p || !vis(iso(p.x, p.y, p.z))) return;
  D.push({ d: depth(p.x, p.y) + 0.2 + p.z / 30, fn: () => drawPlane(L, p.x, p.y, p.a, p.z, alpha, false) });
}

// ---------- tools ----------
SUBMENUS.ports = [['hamn', '⚓', 'Harbour'], ['flyg', '🛩️', 'Small airport'], ['flygbig', '✈️', 'Big airport']];
const onTapPorts = onTap;
onTap = function (sxp, syp) {
  if ((tool === 'hamn' || tool === 'hamnpass' || tool === 'flyg' || tool === 'flygbig') && !pick && !moveQueue.length) { const t = s2t(sxp, syp); if (inb(t.x, t.y)) { const o = occ[idx(t.x, t.y)]; if (o && o.k === 'i' && isHub(G.inds[o.id])) return openHub(G.inds[o.id]); buildHub(t.x, t.y, tool); } return; }
  return onTapPorts(sxp, syp);
};
