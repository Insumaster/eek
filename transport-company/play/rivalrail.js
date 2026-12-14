'use strict';
// ===================== 🏢🚆 The rival's passenger trains =====================
// Once the rival has a truck route going, it also builds passenger railways between two of its own towns:
// a 1-track station in each town, track between them (straight, or with one step up or down), a train depot
// in line behind the first station, and one train that runs back and forth. One train per line, so no signals.
// Everything is the rival's (own: G.rival.id || 'ai'): it pays for it, earns from it and you cannot pull it down.
// Only on the island (G.land), where the rival has land of its own.
const RIVAL_RAILS = { easy: 1, normal: 2, hard: 3 }; // how many lines it may build

// a free spot for a station (STATION_LEN x 1, east-west) near a town, with a free tile before it for the depot
function rrStationSpot(t, toward) {
  const free = i => i >= 0 && G.terrain[i] !== 1 && !G.road[i] && !occ[i] && !G.rail[i] && rivalOwns(i);
  const out = [];
  for (let dy = -6; dy <= 6; dy++) for (let dx = -7; dx <= 5; dx++) {
    const x = t.x + dx, y = t.y + dy; if (!inb(x - 1, y) || !inb(x + STATION_LEN, y)) continue;
    let ok = true; for (let a = -1; a <= STATION_LEN; a++) if (!free(idx(x + a, y))) { ok = false; break; }
    if (ok) out.push({ x, y, d: Math.hypot(dx + 1, dy) + Math.abs(x - toward) * 0.02 });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 6);
}
// the track from the east end of station A to the west end of station B: east, then up or down at mx, then east
function rrTrack(A, B, mx) {
  const a = { x: A.x + STATION_LEN - 1, y: A.y }, b = { x: B.x, y: B.y };
  if (a.y === b.y) return lineTiles(a, b, true);
  const t1 = lineTiles(a, { x: mx, y: b.y }, true), t2 = lineTiles({ x: mx, y: b.y }, b, true);
  return t1.concat(t2.slice(1));
}
// the fastest train it can pay for (no electric ones - the rival builds no overhead wires); the cheapest if none fits (then it waits)
function rrLoco(budget) {
  // a real passenger train: at least 4 coaches (or a fixed set with as many seats) – a shunter with 2 earns nothing
  const ms = locosNow().filter(m => !needsWire({ type: 'tag', model: m, wagons: 4 })).map(m => { const L = LOCOS[m], w = L.set || Math.min(maxWagonsOf(m), 5); return { model: m, wagons: w, price: trainPrice(m, w), kmh: L.kmh, seats: trainCap({ type: 'tag', model: m, wagons: w }) }; })
    .filter(o => o.seats >= 4 * VT.tag.cap * 0.9 && (LOCOS[o.model].set || o.wagons >= 4));
  if (!ms.length) return null;
  return ms.filter(o => o.price <= budget).sort((a, b) => b.kmh - a.kmh)[0] || ms.sort((a, b) => a.price - b.price)[0];
}
function rrPlan() {
  const R = G.rival, towns = G.towns.filter(t => rivalOwns(idx(t.x, t.y)) && (t.houses || []).length >= 6);
  const used = new Set((R.rails || []).flatMap(r => [r.ta, r.tb])), ideas = [], ti = t => G.towns.indexOf(t);
  for (const p of towns) for (const q of towns) {
    if (p === q || q.x <= p.x || used.has(ti(p)) && used.has(ti(q))) continue;
    const dx = q.x - p.x, dy = Math.abs(q.y - p.y); if (dx < 18 || dx > 70 || dy > dx) continue;
    ideas.push({ p, q, score: Math.min(p.houses.length, q.houses.length) * dx / (1 + dy * 0.3) * (0.8 + Math.random() * 0.4) });
  }
  ideas.sort((a, b) => b.score - a.score);
  for (const { p, q } of ideas.slice(0, 5)) {
    for (const A of rrStationSpot(p, q.x)) for (const B of rrStationSpot(q, p.x)) {
      if (B.x - (A.x + STATION_LEN) < 6) continue;
      for (const f of [0.5, 0.3, 0.7, 0.2, 0.8]) {
        const mx = Math.round(A.x + STATION_LEN + (B.x - A.x - STATION_LEN) * f);
        const tiles = rrTrack(A, B, mx), inner = tiles.slice(1, -1);
        if (inner.some(i => !rivalOwns(i) || occ[i] && occ[i].k !== 'h' || G.rail[i])) continue; // no joining or crossing other track
        const plan = railPlan(tiles); if (!plan.length || plan.some(x => !x.ok) || plan.filter(x => x.house).length > 3) continue;
        const base = plan.reduce((a, x) => a + x.cost, 0) + 2 * COST.tstation + COST.depot, T = rrLoco(R.money - 30000 - base); if (!T) return null;
        return { p, q, A, B, tiles, cost: base + T.price, model: T.model, wagons: T.wagons, trainCost: T.price };
      }
    }
  }
  return null;
}
function rrStation(s) {
  const tiles = []; for (let a = 0; a < STATION_LEN; a++) tiles.push(idx(s.x + a, s.y));
  spend(COST.tstation + tiles.filter(i => G.terrain[i] === 2).length * COST.trees);
  const st = { id: G.nextId++, name: stationName(s.x, s.y, 'rail'), x: s.x, y: s.y, net: 'rail', kind: 'pass', dir: 0, w: 1, len: STATION_LEN, tiles, own: G.rival.id || 'ai', cargo: {}, houses: 0, inds: [], towns: [], lastVisit: G.day, want: new Set() };
  if (G.stations.some(o => o.name === st.name)) st.name += ' ' + (G.stations.length + 1);
  for (const i of tiles) { if (G.terrain[i] === 2) G.terrain[i] = 0; G.rail[i] = SEG_EW; occ[i] = { k: 's', id: st.id }; }
  G.stations.push(st); catchment(st);
  for (const i of tiles) redrawAround(i % N, (i / N) | 0);
  return st;
}
function rrBuild(P) {
  const R = G.rival;
  return asRival(() => {
    if (G.money < P.cost) return false;
    const A = rrStation(P.A), B = rrStation(P.B);
    railCommit(P.tiles, true, true);
    undoSnap = null; hideUndo(); // the rival's track is not yours to undo (and your last undo would take it away)
    // the depot: in line just west of station A, facing it
    const di = idx(P.A.x - 1, P.A.y);
    spend(COST.depot + (G.terrain[di] === 2 ? COST.trees : 0)); if (G.terrain[di] === 2) G.terrain[di] = 0;
    G.rail[di] = SEG_EW;
    const dep = { id: G.nextId++, x: P.A.x - 1, y: P.A.y, net: 'rail', own: G.rival.id || 'ai', name: R.name + ' Train Depot ' + ((R.rails || []).length + 1) };
    G.depots.push(dep); occ[di] = { k: 'd', id: dep.id }; redrawAround(dep.x, dep.y);
    spend(P.trainCost); G.vcount.tag = (G.vcount.tag || 0) + 1; R.trains = (R.trains || 0) + 1;
    const v = { id: G.nextId++, name: R.name + ' ' + LOCOS[P.model].n + ' ' + R.trains, type: 'tag', model: P.model, cargo: 'pass', wagons: P.wagons, own: G.rival.id || 'ai',
      orders: [A.id, B.id], ord: 0, px: dep.x + 0.5, py: dep.y + 0.5, dir: 0, state: 'depot', inDepot: dep.id, timer: 0, at: null,
      load: 0, loadFrom: null, loadDay: 0, profitThis: 0, profitLast: 0, status: '', value: P.trainCost, full: false, path: null, trail: [], wait: 0, fresh: false, built: G.day };
    v.hd = depotExit(dep); v.lastT = di;
    G.vehicles.push(v); recalcWants();
    (R.rails || (R.rails = [])).push({ a: A.id, b: B.id, dep: dep.id, ta: G.towns.indexOf(P.p), tb: G.towns.indexOf(P.q), built: G.day });
    fx(A.x, A.y, '🚆', R.col);
    toast(`🏢 <b style="color:${R.col}">${esc(R.name)}</b> opens a railway: 🚆 ${esc(P.p.name)} ⇄ ${esc(P.q.name)}`, 4500);
    return true;
  });
}
const rrTurn = rivalTurn;
rivalTurn = function () {
  const R = G.rival, day0 = R && R.next;
  rrTurn();
  if (!R || R.gone || !G.land || !G.land.rival || R.next === day0) return; // only on the turns where it thinks about building
  if (!R.routes.length || (R.rails || []).length >= (RIVAL_RAILS[R.level] || 2) || curYear() < 1935) return;
  if (G.day - (R.railTry || -999) < 180) return; R.railTry = G.day;
  const P = rrPlan(); if (P && P.cost < R.money - 30000) rrBuild(P);
};

// ---------- new rivals ----------
// One rival from your 3rd piece of land (if you said yes), a second one when you own half the island.
// When you buy a rival out, a new one comes 1½–2½ years later (same level), as long as there is free land
// far enough from yours and from the other rivals.
const rivalsWanted = () => G.land && G.land.rivalOn ? 1 + (G.land.own.length >= Math.ceil(PLOTS * PLOTS * 0.5) ? 1 : 0) : 0;
const rrBuyRival = buyRival;
buyRival = function () {
  const R = G.rival, r = rrBuyRival.apply(this, arguments);
  if (G.land && R && R.gone && G.land.rivalOn) { G.land.nextRival = Math.round(G.day + 360 * (1.5 + Math.random())); G.land.rivalLevel = R.level; }
  return r;
};
const rrTick = tick;
tick = function (dt) {
  const m0 = Math.floor(G.day / 30); rrTick(dt);
  const L = G.land; if (!L || !L.rivalOn || Math.floor(G.day / 30) === m0 || !allRivals().length) return;
  if (activeRivals().length >= rivalsWanted()) return; // a new rival only when there are fewer than wanted
  if (!L.nextRival) { if (L.noLand) return; L.nextRival = G.day + 30 + Math.round(Math.random() * 60); } // half the island: a second rival soon
  if (G.day < L.nextRival) return;
  L.nextRival = null;
  if (rivalLandSpot()) newRivalIsland(L.rivalLevel || allRivals()[0].level || 'normal'); else L.noLand = true; // no free land: no more rivals
};

// ---------- 🏢 the companies on the island, side by side, and buying a rival out ----------
function servedByRival(R) {
  let n = 0; const its = o => o.own === R.id;
  for (const d of G.inds) { const D = IND[d.type]; if (D.hub) continue; if (G.stations.some(st => its(st) && st.inds.includes(d.id) && G.vehicles.some(v => its(v) && v.orders.includes(st.id) && (prodsOf(D).includes(v.cargo) || D.acc.includes(v.cargo))))) n++; }
  return n;
}
const rrOpenCompanies = openCompanies;
openCompanies = function () {
  if (!G.land) return rrOpenCompanies();
  let sure = null;
  openPanel(() => {
    const Rs = allRivals(); if (!Rs.length) return null;
    const all = G.inds.filter(d => !IND[d.type].hub).length;
    const block = R => {
      const vs = G.vehicles.filter(v => v.own === R.id), tr = vs.filter(v => v.type === 'tag').length, price = buyPrice(R);
      if (R.gone) return `<div class="box"><b style="color:${R.col}">■ ${esc(R.name)}</b> <span class="muted">– bought by you</span></div>`;
      return `<div class="box"><b style="color:${R.col}">■ ${esc(R.name)}</b> <span class="muted">(${RIVAL_LEVELS[R.level].n})</span>
        <div class="row">${vs.length - tr} trucks · ${tr} trains · ${R.routes.length} truck routes · ${(R.rails || []).length} railways · ${servedByRival(R)}/${all} industries served</div>
        <div class="row">Cash <b>${fmt(R.money)}</b> · last year <b class="${R.profitLast >= 0 ? 'pos' : 'neg'}">${fmt(R.profitLast)}</b> · this year <b>${fmt(R.income - R.cost)}</b></div>
        <div class="row muted">${rivalWeak(R) ? 'Doing badly – you can buy it out cheaply.' : 'Doing well – buying it out costs twice what it is worth.'}</div>
        <button class="chip ${G.money >= price ? 'on' : ''}" data-a="buy" data-v="${R.id}" ${G.money >= price ? '' : 'disabled style="opacity:.5"'}>${sure === R.id ? '⚠️ Sure? Tap again' : '💼 Buy out'} – ${fmt(price)}</button></div>`;
    };
    return {
      html: `<h3>🏢 Companies on the island</h3>
      <div class="row"><b>${esc(G.company)}</b> (you): ${mine(G.vehicles).length} vehicles · ${servedBy(false)}/${all} industries served</div>
      ${Rs.filter(R => !R.gone).map(block).join('')}${Rs.filter(R => R.gone).map(block).join('')}
      <div class="row muted">Where you pick up at the same industry, the better service gets more of the cargo: come often, with newer vehicles. Buying a rival out gives you its land, vehicles, stations, roads, its office and its cash.</div>`,
      h: { buy: id => { const R = allRivals().find(q => q.id === id); if (!R || R.gone) return; const price = buyPrice(R); if (G.money < price) return; if (sure !== id) { sure = id; setTimeout(() => { sure = null; }, 4000); return; } sure = null; withRival(R, () => buyRival(price)); } },
    };
  }, true);
};
