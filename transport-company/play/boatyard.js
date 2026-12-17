'use strict';
// ===================== 🛠️ boatyards: ships and boats are built here, then sail to their harbour =====================
// You still pick a new boat at a harbour, but it is built at a boatyard of yours by the water. When it is ready it
// sails from the yard to the harbour (on the big island along the water, through the canals) and starts its line.
// Lines bought before boatyards existed simply keep running.
IND.varv = { n: 'Boatyard', i: '🛠️', prod: null, acc: [], col: '#7a6a5a' };
PAD.varv = '#8c8a80'; COST.varv = 20000; HUB_SZ.varv = 2;
SUBMENUS.ports.splice(2, 0, ['varv', '🛠️', 'Boatyard']);
const YARD_DAYS = m => isSmallBoat(m) ? 8 : 16; // days to build a boat
const yards = () => G.inds.filter(d => d.type === 'varv');

// ---------- building one: 2 x 2 tiles right by the sea, a big lake or a canal ----------
const yardSpotBase = hubSpot;
hubSpot = function (x, y, type) { return yardSpotBase(x, y, type === 'varv' ? 'hamn' : type); };
const yardBuildBase = buildHub;
buildHub = function (x, y, type) {
  if (type !== 'varv') return yardBuildBase(x, y, type);
  const spot = hubSpot(x, y, 'varv'); if (!spot) return toast('A boatyard needs 2 x 2 free tiles right by the sea, a big lake or a canal');
  const [x0, y0] = spot, tiles = []; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) tiles.push(idx(x0 + dx, y0 + dy));
  if (G.land && tiles.some(i => !owned(i))) return toast('You can only build on land you own');
  const cost = COST.varv + tiles.filter(i => G.terrain[i] === 2).length * COST.trees; if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  spend(cost);
  const near = nearestTown(x0, y0); let name = (near ? near.name + ' ' : '') + 'Boatyard'; if (G.inds.some(d => d.name === name)) name += ' ' + (G.inds.length + 1);
  const d = { id: G.inds.length, type: 'varv', x: x0, y: y0, name, rate: 0, stock: 0, mProd: 0, mTrans: 0, mDel: 0, lProd: 0, lTrans: 0, lDel: 0, out: {}, inbox: {}, mine: true };
  G.inds.push(d);
  for (const i of tiles) { occ[i] = { k: 'i', id: d.id }; G.terrain[i] = 0; }
  recalcCatchments(); for (const i of tiles) redrawAround(i % N, (i / N) | 0);
  fx(x0, y0, '-' + fmt(cost), '#ff9a8a'); openYard(d);
};
const yardTap = onTap;
onTap = function (sxp, syp) {
  if (tool === 'varv' && !pick && !moveQueue.length) { const t = s2t(sxp, syp); if (inb(t.x, t.y)) { const o = occ[idx(t.x, t.y)]; if (o && o.k === 'i' && G.inds[o.id].type === 'varv') return openYard(G.inds[o.id]); buildHub(t.x, t.y, 'varv'); } return; }
  return yardTap(sxp, syp);
};
const yardOpenInd = openInd;
openInd = function (d) { return d && d.type === 'varv' ? openYard(d) : yardOpenInd(d); };

// ---------- which yard builds a boat for a harbour: one with water all the way, the nearest ----------
function yardFor(hub, model) {
  const ys = yards(); if (!ys.length) return null;
  if (G.world || !G.land) return ys[0];
  let best = null;
  for (const y of ys) { const w = waterWay(y, hub, !isSmallBoat(model)); if (w && (!best || w.length < best.n)) best = { y, n: w.length }; }
  return best ? best.y : null;
}
const yardSailDays = (y, hub, m) => { if (G.world || !G.land) return 3; const w = waterWay(y, hub, !isSmallBoat(m)); return w ? Math.max(0.5, Math.round(w.length / (LINE_TPD[m] || 2) * 10) / 10) : 3; };
function waterSize(hub) { // how many water tiles the harbour's water has (up to 4000 = the open sea)
  if (hub.wsz && G.day - hub.wszDay < 30) return hub.wsz;
  const p = typeof hubDock === 'function' ? hubDock(hub) : null; if (!p) return 0;
  const s = idx(Math.floor(p[0]), Math.floor(p[1])); if (G.terrain[s] !== 1) return 0;
  const seen = new Set([s]), q = [s];
  for (let h = 0; h < q.length && seen.size < 4000; h++) for (const [dx, dy] of DIRS) { const x = q[h] % N + dx, y = ((q[h] / N) | 0) + dy; if (!inb(x, y)) continue; const n = idx(x, y); if (!seen.has(n) && G.terrain[n] === 1) { seen.add(n); q.push(n); } }
  hub.wsz = seen.size; hub.wszDay = G.day; return seen.size;
}
function seaNote(hub) {
  if (G.world || !G.land) return '';
  const sz = waterSize(hub), others = G.inds.filter(d => d !== hub && (d.type === 'hamn' || d.type === 'hamnpass') && waterWay(hub, d)).length;
  return `<div class="row ${sz >= 4000 ? 'pos' : 'muted'}">${sz >= 4000 ? '🌊 On the open sea – ships from here can reach harbours all round the coast.' : `🏞️ On a lake of ${sz} water tiles – ships only reach harbours on the same lake (or dig a ⛏️ canal to the sea).`} ${others ? `${others} harbour${others === 1 ? '' : 's'} can be reached from here.` : 'No other harbour can be reached yet.'}</div>`;
}
function yardNote(hub, model) {
  const y = yardFor(hub, model);
  return seaNote(hub) + (y ? `<div class="row muted">🛠️ Built at ${esc(y.name)} in ${YARD_DAYS(model)} days, then it sails here.</div>`
    : `<div class="row neg">🛠️ Boats are built at a boatyard – build one by water that reaches this harbour (⚓ Ports → 🛠️ Boatyard).</div>`);
}
const yardBuy = buyLine;
buyLine = function (from, toRef, kind, cargo, model) {
  if (kind !== 'ship') return yardBuy(from, toRef, kind, cargo, model);
  const m = LINE_MODELS.ship[model] ? model : lineModelsNow('ship').pop(), y = yardFor(from, m);
  if (!y) return toast('🛠️ Build a boatyard first – by water that reaches ' + esc(from.name), 4000);
  const L = yardBuy(from, toRef, kind, cargo, model); if (!L) return L;
  L.yard = y.id; L.ysail = yardSailDays(y, from, m); L.state = 'yard'; L.t = YARD_DAYS(m) + L.ysail; L.tot = L.t;
  toast(`🛠️ ${esc(L.name)} is being built at ${esc(y.name)}`, 3000);
  return L;
};
// a boat at the yard does not run its line yet; when it reaches its harbour it starts loading
const yardTick = linesTick;
linesTick = function (dt) {
  const A = lines(), ys = A.filter(L => L.state === 'yard');
  for (const L of ys) A.splice(A.indexOf(L), 1);
  try { yardTick(dt); } finally { A.push(...ys); }
  for (const L of A) if (L.svcWant && L.state === 'load') startService(L);
  for (const L of A) if (L.state === 'go' && svcDue(L) && !(L.broken > G.day) && Math.random() < dt / 120) { L.broken = G.day + 4; toast(`💨 ${esc(L.name)} broke down – it needs a 🛠️ service at a boatyard`, 3500); }
  for (const L of ys) {
    L.t -= dt;
    if (L.t <= 0) { const side = L.svcHub || 'a', h = hubOf(L[side]); L.state = 'load'; L.at = side; L.t = LINE[L.kind].wait; delete L.yard; if (L.svcIn != null) { L.svc = G.day; delete L.svcIn; delete L.svcHub; } if (h) toast(`${LINE[L.kind].i} ${esc(L.name)} has arrived at ${esc(h.name)}`, 3000); }
  }
};
const yardStatus = lineStatus;
lineStatus = function (L) {
  if (L.state !== 'yard') return yardStatus(L);
  const y = G.inds[L.yard], h = hubOf(L[L.svcHub || 'a']), yn = esc(y ? y.name : 'the boatyard');
  if (L.svcIn != null) return L.t > L.ysail + SVC_DAYS ? `Sailing to ${yn} for a service` : L.t > L.ysail ? `🛠️ In service at ${yn} – ${Math.ceil(L.t - L.ysail)} days` : `Sailing back from ${yn} to ${esc(h ? h.name : 'its harbour')}`;
  return L.t > L.ysail ? `🛠️ Being built at ${yn} – ready in ${Math.ceil(L.t - L.ysail)} days` : `Sailing from ${yn} to ${esc(h ? h.name : 'its harbour')}`;
};
// on the map: on the slipway while it is built, then on the water to the harbour
const yardPush = pushLines;
pushLines = function (D, vis) {
  yardPush(D, vis);
  for (const L of lines()) {
    if (L.state !== 'yard' || (G.world && L.a.m !== G.world.active)) continue;
    const y = G.inds[L.yard], h = hubOf(L[L.svcHub || 'a']); if (!y || y.type !== 'varv') continue;
    const out = L.svcIn != null && L.t > L.ysail + SVC_DAYS;
    let x, yy, dir = 0;
    let w = !G.world && G.land && h && (L.t <= L.ysail || out) ? waterWay(y, h, !isSmallBoat(lineModelKey(L))) : null; if (w && out) w = w.slice().reverse();
    if (w && w.length > 1) {
      const pos = Math.max(0, Math.min(1, out ? 1 - (L.t - L.ysail - SVC_DAYS) / L.svcIn : 1 - L.t / L.ysail)) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(pos)), r = pos - k, a = w[k], b = w[k + 1];
      const ax = a % N + 0.5, ay = ((a / N) | 0) + 0.5, bx = b % N + 0.5, by = ((b / N) | 0) + 0.5; x = ax + (bx - ax) * r; yy = ay + (by - ay) * r; dir = Math.atan2(by - ay, bx - ax);
    } else { const p = hubDock(y); if (!p) continue; [x, yy] = p; dir = Math.abs(p[0] - y.x - 1) > Math.abs(p[1] - y.y - 1) ? Math.PI / 2 : 0; }
    if (!vis(iso(x, yy))) continue;
    D.push({ d: depth(x, yy), fn: () => drawShip(L, x, yy, dir, false) });
  }
};

// ---------- the yard's page ----------
function openYard(d) {
  selSt = null;
  openPanel(() => {
    if (!G.inds.includes(d)) return null;
    const building = lines().filter(L => L.state === 'yard' && L.yard === d.id);
    const harbours = G.inds.filter(o => (o.type === 'hamn' || o.type === 'hamnpass') && yardFor(o, 'motor') === d);
    return {
      html: `<h3>🛠️ ${esc(d.name)}</h3>
      <div class="row muted">Ships and boats for your harbours are built here. Choose a new boat at a harbour – it is built here and then sails to it.</div>
      <div class="row"><b>On the slipway:</b></div>
      <div class="list">${building.map(L => `<button data-a="line" data-v="${L.id}"><span>${LINE.ship.i} ${esc(L.name)}</span><span class="muted">${lineStatus(L)}</span></button>`).join('') || '<div class="row muted">Nothing is being built.</div>'}</div>
      <div class="row"><b>Harbours it builds for:</b></div>
      <div class="list">${harbours.map(o => `<button data-a="hub" data-v="${o.id}"><span>${IND[o.type].i} ${esc(o.name)}</span><span>›</span></button>`).join('') || '<div class="row muted">No harbour by the same water yet.</div>'}</div>`,
      h: { line: id => { const L = lines().find(l => l.id === +id); if (L) openLine(L); }, hub: id => openHub(G.inds[+id]) },
    };
  }, true);
}

// ---------- the look: a slipway with a hull being built, a big shed and a crane ----------
const yardSprite = indSprite;
indSprite = function (type, d) {
  if (type !== 'varv') return yardSprite(type, d);
  return sprite('ivarv', 2 * TW + 30, 210, 210 - TH - 10, g => {
    block(g, -0.98, -0.98, 0.98, 0.98, 0, 2, '#8c8a80', '#a8a498'); // the yard
    shadow(g, -0.9, -0.9, -0.1, 0.1, 0.3);
    block(g, -0.9, -0.9, -0.1, 0.1, 2, 16, '#6a7a8a'); roof(g, -0.93, -0.93, -0.07, 0.13, 18, 6, '#4a5a6a', '#6a7a8a', true); // the shed
    winY(g, -0.9, -0.1, 0.1, 6, 14, 4, 1, () => '#2e3440');
    block(g, 0.05, -0.9, 0.85, 0.9, 2, 1, '#6a5a4a', '#7a6a58'); // the slipway down to the water
    for (let v = -0.8; v < 0.85; v += 0.3) block(g, 0.1, v, 0.8, v + 0.05, 3, 1, '#4a3a2a');
    block(g, 0.25, -0.7, 0.65, 0.6, 3, 7, '#3a4a5a', '#8a3a2a'); // the hull being built
    for (const v of [-0.6, -0.2, 0.2, 0.5]) { block(g, 0.18, v, 0.22, v + 0.04, 3, 10, '#c8a040'); block(g, 0.68, v, 0.72, v + 0.04, 3, 10, '#c8a040'); } // scaffolding
    for (const [u, v] of [[-0.05, -0.9], [-0.05, 0.85]]) block(g, u - 0.03, v - 0.03, u + 0.03, v + 0.03, 2, 32, '#d8a020'); // the gantry crane
    block(g, -0.08, -0.93, 0.95, -0.86, 34, 3, '#e0b030'); block(g, -0.08, 0.82, 0.95, 0.89, 34, 3, '#e0b030'); block(g, 0.4, -0.9, 0.5, 0.88, 36, 2, '#d8a020');
  });
};

// ---------- ⏱️ boats and planes on the same scale as trains and cars (1 tile a day for every 40 km/h) ----------
// Tiles a day for each model. A trip takes as long as the way really is: along the water for a boat, straight for a plane.
const LINE_TPD = {
  steamer: 1.6, motor: 2, container: 2.4, green: 2.4, barge: 1.5, tug: 1.5, bulk: 2, ferry: 2, sightsee: 1.6,
  carferry: 2.2, cruise: 2.4, hydrofoil: 4, eferry: 2.2, propliner: 8, airliner: 12, regional: 14, jet: 20,
};
const lineSpeed = L => (LINE_TPD[lineModelKey(L)] || (L.kind === 'ship' ? 2 : 12)) * (svcDue(L) ? 0.75 : 1); // a ship overdue for a service is slower
function lineDist(L) {
  if (G.world || !G.land) return null; // the old island in parts: trips between maps keep their old times
  if (L.kind === 'ship') { const w = shipWay(L); return w ? (typeof wayLen === 'function' ? wayLen(w, shipBig(L)) : w.length) : null; }
  const a = hubOf(L.a), b = hubOf(L.b); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;
}

// ---------- 🛠️ a service at the boatyard every few years ----------
// A ship that has gone too long without a service sails slower and now and then breaks down. Send it to a boatyard:
// when it is next at a harbour it sails to the nearest yard, is looked after for a few days and sails back.
const SVC_YEARS = 4, SVC_DAYS = 5;
const svcDue = L => L.kind === 'ship' && G.day - orElse(L.svc, L.built, 0) > SVC_YEARS * 360;
const svcCost = L => Math.max(2000, Math.round((L.value || 50000) * 0.08 / 100) * 100);
function startService(L) {
  L.svcWant = false;
  const here = hubOf(L[L.at]), m = lineModelKey(L), y = here && yardFor(here, m);
  if (!y) return toast('🛠️ No boatyard by water that reaches ' + esc(here ? here.name : 'the harbour'), 3500);
  if (G.money < svcCost(L)) return toast('Not enough money for the service! Need ' + fmt(svcCost(L)));
  spend(svcCost(L)); if (L.load > 0) { here.out = here.out || {}; here.out[L.cargo] = (here.out[L.cargo] || 0) + L.load; L.load = 0; }
  L.svcHub = L.at; L.yard = y.id; L.ysail = yardSailDays(y, here, m); L.svcIn = L.ysail; L.state = 'yard'; L.t = L.ysail * 2 + SVC_DAYS; L.tot = L.t;
  toast(`🛠️ ${esc(L.name)} sails to ${esc(y.name)} for a service (${fmt(svcCost(L))})`, 3000);
}
function askService(L) {
  if (L.state === 'yard') return toast('🛠️ It is at the boatyard already');
  L.svcWant = !L.svcWant;
  if (L.svcWant && L.state === 'load') return startService(L);
  toast(L.svcWant ? '🛠️ It goes for a service when it reaches the next harbour' : 'Service cancelled', 2500);
}
function svcBtn(L) {
  if (L.kind !== 'ship') return '';
  const y = Math.max(0, SVC_YEARS - (G.day - orElse(L.svc, L.built, 0)) / 360);
  return `<div class="row ${svcDue(L) ? 'neg' : 'muted'}">🛠️ ${svcDue(L) ? 'Needs a service – it sails slower and may break down' : 'Next service in ' + (y >= 1 ? Math.floor(y) + ' year' + (Math.floor(y) === 1 ? '' : 's') : Math.ceil(y * 12) + ' months')}</div>
    <button class="chip ${L.svcWant || L.svcIn != null ? 'on' : ''}" data-a="svc">${L.svcIn != null ? '🛠️ At the boatyard' : L.svcWant ? '🛠️ Service asked – tap to cancel' : '🛠️ Service at a boatyard (' + fmt(svcCost(L)) + ')'}</button>`;
}

// ---------- ⚓ the Ports menu in 3 steps, like Trains and Road: Harbours, Airports, Canals ----------
{
  const P = Object.fromEntries(SUBMENUS.ports.map(e => [e[0], e])), pickP = ks => ks.filter(k => P[k]).map(k => P[k]);
  MENU_TREE.ports = [
    { g: 'harb', i: '⚓', n: 'Harbours', items: pickP(['hamn', 'hamnpass', 'varv']) },
    { g: 'air', i: '✈️', n: 'Airports', items: pickP(['flyg', 'flygbig']) },
    { g: 'canals', i: '⛏️', n: 'Canals', items: pickP(['canal', 'canal1', 'fill']) },
  ];
  const left = SUBMENUS.ports.filter(e => !MENU_TREE.ports.some(G0 => G0.items.includes(e)));
  if (left.length) MENU_TREE.ports[0].items.push(...left);
}

// ---------- 💥 Demolish your own harbours, ferry terminals, airports and boatyards ----------
// Not while a ship line or a flight uses it, or a boat is being built there. The place it stood on becomes grass;
// the entry is kept (as 'gone') so the numbers of the other industries stay the same.
IND.gone = { n: 'Removed', i: '', prod: null, acc: [], col: '#000000' };
const ownBuilt = d => d && d.mine && (isHub(d) || d.type === 'varv');
const builtCost = d => d.type === 'varv' ? COST.varv : d.type === 'flygplats' ? (d.big ? COST.flygbig : COST.flyg) : COST[d.type] || 20000;
function builtInUse(d) {
  if (d.type === 'varv') return lines().some(L => L.state === 'yard' && L.yard === d.id) ? 'a boat is being built there' : '';
  const m = hereMap(); return lines().some(L => (L.a.m === m && L.a.id === d.id) || (L.b.m === m && L.b.id === d.id)) ? 'a line still uses it – sell the line first' : '';
}
let rivWarn = 0;
const yardRivCost = buildCost;
buildCost = function (kind, i) {
  const o = occ[i], d = kind === 'riv' && o && o.k === 'i' ? G.inds[o.id] : null;
  if (!ownBuilt(d)) return yardRivCost(kind, i);
  const why = builtInUse(d);
  if (why) { if (Date.now() - rivWarn > 3000) { rivWarn = Date.now(); toast(`💥 ${esc(d.name)} cannot be demolished – ${why}`, 3000); } return -1; }
  return Math.round(builtCost(d) * 0.1 / 100) * 100;
};
const yardRivApply = applyBuild;
applyBuild = function (kind, i) {
  const o = occ[i], d = kind === 'riv' && o && o.k === 'i' ? G.inds[o.id] : null;
  if (!ownBuilt(d)) return yardRivApply(kind, i);
  const z = typeof indSz === 'function' ? indSz(d) : 2;
  for (let dy = 0; dy < z; dy++) for (let dx = 0; dx < z; dx++) { const x = d.x + dx, y = d.y + dy; if (!inb(x, y)) continue; const t = idx(x, y); if (occ[t] && occ[t].k === 'i' && occ[t].id === d.id) occ[t] = null; }
  const x0 = d.x, y0 = d.y; toast(`💥 ${esc(d.name)} is demolished`, 2500);
  Object.assign(d, { type: 'gone', name: '', x: -1000, y: -1000, out: {}, inbox: {}, mine: false }); delete d.dock;
  if (typeof waterCache !== 'undefined') waterCache.clear();
  recalcCatchments(); recalcWants();
  for (let dy = -1; dy <= z; dy++) for (let dx = -1; dx <= z; dx++) redrawAround(x0 + dx, y0 + dy);
  return false;
};

// ---------- a boat line with no water all the way (made in an older version, or the water was filled in) ----------
// It does not sail over land: it waits at the harbour, still costs its running cost, and says what is wrong.
function lineNoWay(L) {
  if (L.kind !== 'ship' || G.world || !G.land || L.state === 'yard') return false;
  const a = hubOf(L.a), b = hubOf(L.b); if (!a || !b) return false;
  const big = typeof isSmallBoat === 'function' ? !isSmallBoat(lineModelKey(L)) : false;
  return !waterWay(a, b, big) || !waterWay(b, a, big);
}
const noWayTick = linesTick;
linesTick = function (dt) {
  const all = lines(), stuck = all.filter(lineNoWay);
  if (!stuck.length) return noWayTick(dt);
  for (const L of stuck) {
    const cost = lineRun(L) * (typeof ageRunF === 'function' ? ageRunF(L) : 1) / 360 * dt;
    G.money -= cost; G.costYear += cost; L.profitThis -= cost; yrData().run += cost;
    if (L.state === 'go') { L.state = 'load'; L.t = LINE[L.kind].wait; } // back in the harbour it left: it does not sail over land
    if (!L.noWayNote) { L.noWayNote = true; toast(`⚠️ ${esc(L.name)} cannot sail: there is no water all the way between ${esc(hubOf(L.a).name)} and ${esc(hubOf(L.b).name)}. Dig a ⛏️ canal, or sell it.`, 7000); }
  }
  const keep = all.slice(); all.length = 0; all.push(...keep.filter(L => !stuck.includes(L)));
  try { return noWayTick(dt); } finally { all.length = 0; all.push(...keep); }
};
const noWayStatus = lineStatus;
lineStatus = function (L) { return lineNoWay(L) ? '⚠️ Cannot sail – no water all the way between the harbours. Dig a ⛏️ canal, or sell it' : noWayStatus(L); };
