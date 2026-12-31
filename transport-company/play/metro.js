'use strict';
// ===================== 🚇 Metro =====================
// Underground trains for passengers, in a town of 4,000 people or in towns grown together (houses at most 3 tiles
// apart) with 6,000 in all. On the surface there are only 1-tile houses: stations with an M sign, and a depot.
// 🧵 Line: tap the stations in order, and the tunnels between them (and to the nearest depot) are dug by themselves.
// Trains are bought and repaired at the depot. The tunnels have two tracks, so trains never wait for each other.
// G.metro = { st: stations, dep: depots, ln: lines {id,name,col,stops,ring,dep,dj}, tr: trains }
Object.assign(COST, { mtstat: 60000, mtdep: 40000, mttun: 4000 });
const METRO_TOWN = 4000, METRO_CITY = 6000, METRO_GAP = 3, METRO_STOPS = 12, METRO_SVC = 5, METRO_SVC_DAYS = 4;
const METRO_MODELS = {
  oldtimer:  { n: 'Oldtimer',  from: 1930, to: 1960, seats: 80,  kmh: 40, price: 60000,  run: 8000,  col: '#8a2a24', note: 'Riveted steel and a raised roof with lamps' },
  townline:  { n: 'Townline',  from: 1950, to: 1985, seats: 120, kmh: 50, price: 85000,  run: 10000, col: '#2f6a4a', note: 'Rounded, green and cream' },
  ribline:   { n: 'Ribline',   from: 1975, to: 2005, seats: 180, kmh: 70, price: 120000, run: 14000, col: '#e07a20', note: 'Ribbed bare steel with an orange band' },
  openway:   { n: 'Openway',   from: 1995, to: 2025, seats: 210, kmh: 75, price: 160000, run: 16000, col: '#2456b8', note: 'One long room: you can walk through the train' },
  pilotless: { n: 'Pilotless', from: 2010, to: 9999, seats: 240, kmh: 80, price: 220000, run: 10000, col: '#18b0a0', note: 'No driver, a glass front, cheaper to run' },
};
const METRO_COLS = ['#f24848', '#38aef0', '#4ed23e', '#fcc72c', '#cf82d8', '#f7861e', '#3ee6e6', '#e85aa8']; // all of them are in TM_COLS (the line map)
const metroInfl = () => (typeof inflNow === 'function' ? inflNow().c : 1);
const metroPrice = m => Math.round(METRO_MODELS[m].price * metroInfl() / 100) * 100, metroRun = m => Math.round(METRO_MODELS[m].run * metroInfl() / 10) * 10;
const metroNow = () => Object.keys(METRO_MODELS).filter(m => METRO_MODELS[m].from <= curYear() && curYear() <= METRO_MODELS[m].to);
const metroData = () => G.metro || (G.metro = { st: [], dep: [], ln: [], tr: [] });
const metroFind = (k, id) => (G.metro && G.metro[k].find(s => s.id === id)) || null;
const metroSt = id => metroFind('st', id), metroDep = id => metroFind('dep', id), metroLn = id => metroFind('ln', id), metroTr = id => metroFind('tr', id);
const metroLinesAt = s => G.metro ? G.metro.ln.filter(L => L.stops.includes(s.id)) : [];
const metroServed = s => metroLinesAt(s).some(L => G.metro.tr.some(q => q.ln === L.id));
// the stations take part in the 🔗 connected stations, which look at st.want (a Set, so it is never saved)
function metroWants() { if (G.metro) for (const s of G.metro.st) if (!(s.want instanceof Set)) Object.defineProperty(s, 'want', { value: new Set(['pass']), enumerable: false, configurable: true, writable: true }); }
const metroHubs = () => { hubCache = null; };

// ---------- 🏙️ the cities: towns whose houses stand at most 3 tiles apart count as one ----------
let metroCache = null;
function metroCities() {
  const m = Math.floor(G.day / 30); if (metroCache && metroCache.m === m && metroCache.towns === G.towns) return metroCache.list;
  const par = G.towns.map((q, i) => i), root = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  const of = new Map(); G.towns.forEach((q, a) => { for (const i of q.houses) of.set(i, a); });
  for (const [i, a] of of) { const x = i % N, y = (i / N) | 0;
    for (let dy = 0; dy <= METRO_GAP; dy++) for (let dx = -METRO_GAP; dx <= METRO_GAP; dx++) { if (!inb(x + dx, y + dy)) continue; const b = of.get(idx(x + dx, y + dy)); if (b !== undefined && b !== a) par[root(a)] = root(b); } }
  const by = new Map(); G.towns.forEach((q, a) => { const r = root(a); if (!by.has(r)) by.set(r, { towns: [], pop: 0, ok: false }); const c = by.get(r), p = townPop(q); c.towns.push(q); c.pop += p; if (p >= METRO_TOWN) c.ok = true; });
  const list = [...by.values()]; for (const c of list) if (c.towns.length > 1 && c.pop >= METRO_CITY) c.ok = true;
  metroCache = { m, towns: G.towns, list }; return list;
}
function metroCityAt(x, y) { // the city whose houses are nearest, at most 4 tiles away
  let best = null, bd = 99;
  for (const q of G.towns) for (const i of q.houses) { const dx = Math.abs(i % N - x), dy = Math.abs(((i / N) | 0) - y); if (dx > 4 || dy > 4) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = q; } }
  return best ? metroCities().find(c => c.towns.includes(best)) : null;
}
const metroReady = () => !!(G.metro && G.metro.st.length) || metroCities().some(c => c.ok);
const metroNum = n => n.toLocaleString('en-US');
const metroNeed = () => t('🚇 A metro needs a town of {a} people, or towns grown together with {b} in all. Your biggest city has {n}.', { a: metroNum(METRO_TOWN), b: metroNum(METRO_CITY), n: metroNum(Math.max(0, ...metroCities().map(c => c.pop))) });

// ---------- building a station or a depot: one tile beside a road ----------
function metroBuild(x, y, dep) {
  const i = idx(x, y), o = occ[i];
  if (o && o.k === 'u') return openMetroAt(o);
  const c = metroCityAt(x, y); if (!c || !c.ok) return toast(c ? metroNeed() : t('A metro station or depot must be in the city'), 5000);
  if (!owned(i)) return toast(t('You can only build on land you own'));
  if (G.terrain[i] === 1 || G.road[i] || G.rail[i] || (o && o.k !== 'h') || tramHas(i) || magHas(i) || bridgeAt(i)) return toast(t('Tap a free tile or a house beside a road'));
  const tw = o ? G.towns.find(q => q.houses.includes(i)) : null;
  if (tw && civicAt(tw, i)) return toast(t('The town will not move this building – pick another tile'));
  if (!DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && G.road[idx(x + dx, y + dy)])) return toast(t('It must stand beside a road, so people can walk to it'));
  const kind = tw ? houseKind(x, y, tw) : null, trees = G.terrain[i] === 2 ? COST.trees : 0, cost = (dep ? COST.mtdep : COST.mtstat) + (kind ? HOUSE_MOVE[kind].cost : 0) + trees;
  if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  if (kind && !metroBuild.ok) {
    askConfirm({ title: 'This removes something', lines: [t('🏠 1 house – you move it to a new spot nearby')], cost, ok: 'Build', onOk: () => { metroBuild.ok = true; try { metroBuildU(x, y, dep); } finally { metroBuild.ok = false; } } });
    return;
  }
  spend(cost);
  if (kind) { moveQueue.push({ from: i, t: tw.id, kind, lv: levelOf(tw, i), civic: null }); tw.houses.splice(tw.houses.indexOf(i), 1); }
  if (trees) G.terrain[i] = 0;
  const M = metroData(), list = dep ? M.dep : M.st, base = (tw || nearestTown(x, y)).name + (dep ? ' Metro Depot' : ' Metro');
  let name = base; for (let k = 2; list.some(s => s.name === name); k++) name = base + ' ' + k;
  const s = dep ? { id: G.nextId++, name, x, y } : { id: G.nextId++, name, x, y, net: 'metro', kind: 'central', cargo: { pass: 0 }, houses: 0, pop: 0, inds: [], towns: [], lastVisit: -999, built: G.day };
  list.push(s); occ[i] = { k: 'u', id: s.id, dep: !!dep }; metroWants();
  recalcCatchments(); redrawAround(x, y); fx(x, y, '-' + fmt(cost), '#ff9a8a'); metroHubs();
  toast(dep ? t('🏚️ {n} is built. Make a 🧵 Line, then buy trains here', { n: esc(name) }) : t('Ⓜ️ {n} is built', { n: esc(name) }), 3000);
  if (!dep) metroAskName(s);
  if (kind) nextMove();
}
// A new metro station is named like train stations and bus stops: the stations and harbours close by come first.
function metroAskName(s) {
  const d = (x, y) => Math.max(Math.abs(x - s.x), Math.abs(y - s.y)), T = q => (q.tiles && q.tiles.length ? q.tiles : [idx(q.x, q.y)]).map(i => [i % N, (i / N) | 0]);
  const near = [...G.stations.filter(q => !q.own).map(q => [Math.min(...T(q).map(([x, y]) => d(x, y))), q.name]),
    ...G.inds.filter(q => IND[q.type] && IND[q.type].hub).map(q => [d(q.x, q.y), q.name])].filter(q => q[0] <= 4).sort((p, q) => p[0] - q[0]).map(q => q[1]);
  const names = [...new Set(near)].filter(n => !metroData().st.some(q => q !== s && q.name === n)), own = s.name;
  askName(s, 'Name your station', () => [...names, own, ...nameIdeas(s).filter(n => n !== own && !names.includes(n))]);
  if (names.length) $('#nmInput').value = names[0];
}
const metroBuildU = undoable((...a) => metroBuild(...a));
const openMetroAt = o => o.dep ? openMetroDepot(metroDep(o.id)) : openMetroStation(metroSt(o.id));

const metroBuildCost = buildCost;
buildCost = function (kind, i) {
  const o = occ[i]; if (!o || o.k !== 'u') return metroBuildCost(kind, i);
  if (kind !== 'riv') return -1;
  if (o.dep) return G.metro.ln.some(L => L.dep === o.id) ? -1 : COST.rivDepot;
  return metroLinesAt(o).length ? -1 : COST.rivStation;
};
const metroApply = applyBuild;
applyBuild = function (kind, i) {
  const o = occ[i]; if (kind !== 'riv' || !o || o.k !== 'u') return metroApply(kind, i);
  const M = G.metro; if (o.dep) M.dep = M.dep.filter(s => s.id !== o.id); else M.st = M.st.filter(s => s.id !== o.id);
  occ[i] = null; metroHubs(); redrawAround(i % N, (i / N) | 0); return false;
};
const metroOcc = rebuildOcc;
rebuildOcc = function () { metroOcc(); if (!G.metro) return; metroWants(); for (const s of G.metro.st) occ[idx(s.x, s.y)] = { k: 'u', id: s.id, dep: false }; for (const s of G.metro.dep) occ[idx(s.x, s.y)] = { k: 'u', id: s.id, dep: true }; };
const metroCatch = recalcCatchments;
recalcCatchments = function () { metroCatch(); if (G.metro) for (const s of G.metro.st) catchment(s); };
const metroCap = cargoCap;
cargoCap = function (s) { return s.net === 'metro' ? 300 : metroCap(s); };
// undo
const metroSnap = takeUndoSnap;
takeUndoSnap = function () { const s = metroSnap(); s.metro = G.metro ? { st: G.metro.st.map(q => Object.assign({}, q)), dep: deepCopy(G.metro.dep), ln: deepCopy(G.metro.ln) } : null; s.metroTr = G.metro ? G.metro.tr.length : 0; return s; };
const metroBlocked = undoBlocked;
undoBlocked = function (s) { return (G.metro ? G.metro.tr.length : 0) > s.metroTr ? 'a vehicle was bought after it' : metroBlocked(s); };
const metroUndo = doUndo;
doUndo = function () {
  const s = undoSnap, ok = s && G && s.game === G && !undoBlocked(s); metroUndo(); if (!ok || !G.metro) return;
  const was = {}; for (const L of G.metro.ln) was[L.id] = L.stops.slice();
  Object.assign(G.metro, s.metro || { st: [], dep: [], ln: [] }); metroDraft = null;
  G.metro.tr = G.metro.tr.filter(q => metroLn(q.ln));
  for (const L of G.metro.ln) metroRemap(L, was[L.id] || L.stops); // a station that is gone again: its trains start over from the depot
  rebuildOcc(); recalcCatchments(); metroHubs(); redrawAll();
};
$('#undoBtn').onclick = doUndo;

// ---------- the tunnels: from station to station, first along one street, then along the other ----------
const metroDist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function metroLeg(a, b) { const out = [[a.x + 0.5, a.y + 0.5]]; for (const p of [[b.x + 0.5, a.y + 0.5], [b.x + 0.5, b.y + 0.5]]) { const q = out[out.length - 1]; if (p[0] !== q[0] || p[1] !== q[1]) out.push(p); } return out; }
const metroJoin = (a, b) => a.length ? a.concat(b.slice(1)) : b;
const metroStops = L => L.stops.map(metroSt);
// along the line from stop i to stop j (the same tunnels both ways)
function metroWay(L, i, j) {
  const S = metroStops(L), n = S.length; let out = [];
  if (L.ring) { for (let k = i; k !== j; k = (k + 1) % n) out = metroJoin(out, metroLeg(S[k], S[(k + 1) % n])); }
  else if (j > i) for (let k = i; k < j; k++) out = metroJoin(out, metroLeg(S[k], S[k + 1]));
  else for (let k = i; k > j; k--) out = metroJoin(out, metroLeg(S[k - 1], S[k]).reverse());
  return out;
}
// the depot's track joins the line where it passes nearest the depot: at a station or in the tunnel between two.
// k = the stretch (from stop k to the next), p = the place (a tile), n = tiles from the depot
function metroJoinAt(q, S, ring) {
  let best = null; const n = S.length, m = ring ? n : n - 1, mid = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
  if (n < 2) return { k: 0, p: S[0], n: metroDist(q, S[0]) };
  for (let k = 0; k < m; k++) {
    const a = S[k], b = S[(k + 1) % n], c = { x: b.x, y: a.y };
    for (const [u, v] of [[a, c], [c, b]]) { const p = { x: mid(q.x, u.x, v.x), y: mid(q.y, u.y, v.y) }, d = metroDist(q, p); if (!best || d < best.n) best = { k, p, n: d }; }
  }
  return best;
}
const metroJoinOf = L => metroJoinAt(metroDep(L.dep), metroStops(L), L.ring);
const metroDepWay = (L, J = metroJoinOf(L)) => metroLeg(metroDep(L.dep), J.p);
// the stretch k from its start to the place p, and from p to its end
function metroPart(L, J) {
  const S = metroStops(L), a = S[J.k], b = S[(J.k + 1) % S.length], p = J.p, P = [p.x + 0.5, p.y + 0.5], before = p.y === a.y, c = [b.x + 0.5, a.y + 0.5], A = [a.x + 0.5, a.y + 0.5], B = [b.x + 0.5, b.y + 0.5];
  const clean = w => w.filter((q, i) => !i || q[0] !== w[i - 1][0] || q[1] !== w[i - 1][1]);
  return { to: clean(before ? [A, P] : [A, c, P]), from: clean(before ? [P, c, B] : [P, B]) };
}
const metroPtsLen = w => { let n = 0; for (let k = 1; k < w.length; k++) n += Math.abs(w[k][0] - w[k - 1][0]) + Math.abs(w[k][1] - w[k - 1][1]); return n; };
function metroOut(L) { // out of the depot: to the next station (on a ring always forwards, else the nearest)
  const J = metroJoinOf(L), W = metroPart(L, J), n = L.stops.length, dep = metroDepWay(L, J), back = metroPtsLen(W.to), on = metroPtsLen(W.from);
  if (!back) return { to: J.k, pts: dep }; // the track ends at a station
  return L.ring || on <= back ? { to: (J.k + 1) % n, pts: metroJoin(dep, W.from) } : { to: J.k, pts: metroJoin(dep, W.to.slice().reverse()) };
}
function metroHome(L, at) { // from the stop at to the depot
  const J = metroJoinOf(L), W = metroPart(L, J), home = metroDepWay(L, J).reverse(), way = k => at === k ? [] : metroWay(L, at, k);
  return L.ring || at <= J.k ? metroJoin(metroJoin(way(J.k), W.to), home) : metroJoin(metroJoin(way(J.k + 1), W.from.slice().reverse()), home);
}
const metroWhole = (S, ring) => { let o = []; for (let k = 1; k < S.length; k++) o = metroJoin(o, metroLeg(S[k - 1], S[k])); return ring ? metroJoin(o, metroLeg(S[S.length - 1], S[0])) : o; };
const metroLineLen = (S, ring) => { let n = 0; for (let k = 1; k < S.length; k++) n += metroDist(S[k - 1], S[k]); return ring ? n + metroDist(S[S.length - 1], S[0]) : n; };
const metroMax = L => L.ring ? L.stops.length * 2 : (L.stops.length - 1) * 2;

// ---------- 🧵 making a line: tap the stations in order ----------
let metroDraft = null; // { stops: [ids], ring, ln: the line that is made longer }
function metroDrafting() { if (metroDraft && tool !== 'mtline' && !panelEl.classList.contains('open')) metroDraft = null; return !!metroDraft; }
function metroPlan(d) {
  const S = d.stops.map(metroSt), L = metroLn(d.ln), len = metroLineLen(S, d.ring), old = L ? metroLineLen(metroStops(L), L.ring) : 0;
  let dep = null, join = null, dl = 0;
  if (!L) { if (S.length) for (const q of metroData().dep) { if (metroCityAt(q.x, q.y) !== metroCityAt(S[0].x, S[0].y)) continue; const J = metroJoinAt(q, S, d.ring); if (!join || J.n < join.n) { dep = q; join = J; } } dl = join ? join.n : 0; }
  return { S, len, dep, join, dl, cost: (len - old + dl) * COST.mttun };
}
// where a new station adds the least tunnel: before the first, after the last or between two
function metroInsertAt(S, s, ring) {
  const n = S.length; let best = n, cost = ring ? Infinity : metroDist(S[n - 1], s);
  if (!ring && metroDist(S[0], s) < cost) { best = 0; cost = metroDist(S[0], s); }
  for (let k = 0; k < (ring ? n : n - 1); k++) { const a = S[k], b = S[(k + 1) % n], c = metroDist(a, s) + metroDist(s, b) - metroDist(a, b); if (c < cost) { best = k + 1; cost = c; } }
  return best;
}
// the trains keep going to the same stations when stops are put in or taken out (by their ids)
function metroRemap(L, old) {
  for (const q of G.metro.tr) if (q.ln === L.id) {
    let ok = !!q.ring === !!L.ring;
    for (const f of ['at', 'from', 'dest']) if (typeof q[f] === 'number') { const v = L.stops.indexOf(old[q[f]]); if (v < 0) ok = false; else q[f] = v; }
    if (!ok) metroToDepot(q);
  }
}
function metroDraftTap(s) {
  const d = metroDraft || (metroDraft = { stops: [], ring: false, ln: null }), L = metroLn(d.ln), a = metroSt(d.stops[0]);
  const add = L && d.add; // a line that is there already: each new station goes in where the tunnel gets shortest
  if (add && add.length && s.id === add[add.length - 1]) { add.pop(); d.stops.splice(d.stops.indexOf(s.id), 1); }
  else if (d.ring && !(L && L.ring)) toast(t('The line is a ring – take back the last step to change it'));
  else if (d.stops.length > 2 && s === a && !d.ring) d.ring = true;
  else if (d.stops.includes(s.id)) toast(t('This station is on the line already'));
  else if (d.stops.length >= METRO_STOPS) toast(t('A line can have {n} stations at most', { n: METRO_STOPS }));
  else if (a && metroCityAt(s.x, s.y) !== metroCityAt(a.x, a.y)) toast(t('All stations of a line must be in the same city'));
  else if (add) { d.stops.splice(metroInsertAt(d.stops.map(metroSt), s, d.ring), 0, s.id); add.push(s.id); }
  else d.stops.push(s.id);
  openMetroDraft();
}
function openMetroDraft() {
  openPanel(() => {
    const d = metroDraft; if (!d) return null; d.stops = d.stops.filter(metroSt);
    const p = metroPlan(d), L = metroLn(d.ln), changed = !L || d.stops.length > L.stops.length || d.ring !== L.ring, ok = d.stops.length > 1 && (L || p.dep) && changed && G.money >= p.cost;
    return {
      html: `<h3>🧵 ${L ? esc(L.name) : t('New metro line')}</h3>
      <div class="row muted">${L ? t('Tap new stations. Each one goes in where it adds the least tunnel – between two stations or at an end.') : t('Tap the stations in the order the trains should stop. Tap the first one again to make a ring.')}</div>
      ${d.stops.length ? `<div class="row"><b>${p.S.map(s => esc(s.name)).join(' → ')}${d.ring ? ' ↺' : ''}</b></div>` : ''}
      ${d.stops.length > 1 ? `<div class="row">${t('Tunnel: {n} tiles', { n: p.len })}${p.dl ? ' · ' + t('to {d}: {n} tiles', { d: esc(p.dep.name), n: p.dl }) : ''}</div>` : ''}
      ${!L && !p.dep ? `<div class="row neg">${t('Build a 🏚️ Depot in the city first – the trains are bought there.')}</div>` : ''}
      <div class="row grid">${changed && d.stops.length ? `<button class="chip" data-a="undo">↩️ ${t('Take back')}</button>` : ''}<button class="chip on" data-a="ok" ${ok ? '' : 'disabled style="opacity:.5"'}>⛏️ ${t('Dig the line – {p}', { p: fmt(p.cost) })}</button></div>`,
      h: { undo: () => { if (d.ring && !(L && L.ring)) d.ring = false; else if (L && d.add) { if (d.add.length) d.stops.splice(d.stops.indexOf(d.add.pop()), 1); } else d.stops.pop(); }, ok: () => metroDigU() },
    };
  }, true);
}
function metroDig() {
  const d = metroDraft; if (!d || d.stops.length < 2) return; const p = metroPlan(d), M = metroData(); let L = metroLn(d.ln);
  if (!L && !p.dep) return; if (G.money < p.cost) return toast('Not enough money! Need ' + fmt(p.cost));
  spend(p.cost);
  if (L) { const old = L.stops; L.stops = d.stops.slice(); L.ring = d.ring; metroRemap(L, old); }
  else { let k = 1; while (M.ln.some(q => q.name === 'Metro ' + k)) k++; L = { id: G.nextId++, name: 'Metro ' + k, col: METRO_COLS.find(c => !M.ln.some(q => q.col === c)) || METRO_COLS[M.ln.length % METRO_COLS.length], stops: d.stops.slice(), ring: d.ring, dep: p.dep.id, built: G.day }; M.ln.push(L); if (G.lineNames) delete G.lineNames['metro:' + L.id]; }
  const s = d.add && d.add.length ? metroSt(d.add[d.add.length - 1]) : p.S[p.S.length - 1]; fx(s.x, s.y, '-' + fmt(p.cost), '#ff9a8a'); metroDraft = null; metroHubs();
  if (tool === 'mtline') selectTool('info'); openMetroLine(L);
}
const metroDigU = undoable(() => metroDig());

// ---------- the trains ----------
const metroOf = q => METRO_MODELS[q.model] || METRO_MODELS.townline;
const metroSvcDue = q => G.day - q.svc > METRO_SVC * 360, metroSvcCost = q => Math.round(q.value * 0.06 / 100) * 100;
const metroToDepot = q => Object.assign(q, { state: 'dep', rep: false, timer: 1, at: null, dest: null, from: null, pts: null, s: 0, len: 0, load: 0, want: false, dir: 1 });
function buyMetro(L, m) {
  if (!L || !METRO_MODELS[m]) return; const price = metroPrice(m), M = metroData(), have = M.tr.filter(q => q.ln === L.id).length;
  if (have >= metroMax(L)) return toast(t('This line is full: {n} trains. Make it longer to run more.', { n: have }), 3500);
  if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
  spend(price); G.vcount = G.vcount || {}; G.vcount.metro = (G.vcount.metro || 0) + 1;
  const q = metroToDepot({ id: G.nextId++, name: METRO_MODELS[m].n + ' ' + G.vcount.metro, model: m, ln: L.id, value: price, built: G.day, svc: G.day, profitThis: 0, profitLast: 0, profitAll: 0, kind: 'metro' });
  M.tr.push(q); metroHubs(); checkBadges(); const d = metroDep(L.dep); fx(d.x, d.y, '-' + fmt(price), '#ff9a8a'); toast(`🚇 ${esc(q.name)} → ${esc(L.name)}`, 2500);
  return q;
}
// 🔄 a newer model takes over the line (by hand, or by Auto-renew in economy.js)
const metroNewer = q => { const m = metroNow().pop(); return METRO_MODELS[m].from > metroOf(q).from || vAge(q) >= 10 ? m : null; };
const metroSwapPrice = (q, m) => Math.max(0, metroPrice(m) - Math.round(sellValue(q)));
function metroSwap(q, m) {
  const pay = metroSwapPrice(q, m); if (G.money < pay) return false; spend(pay); histScan(); histGone(q);
  const old = metroOf(q).n; if (q.name.startsWith(old + ' ')) q.name = METRO_MODELS[m].n + q.name.slice(old.length);
  delete q._hk; Object.assign(q, { model: m, value: metroPrice(m), built: G.day, svc: G.day, svcNote: false, want: false }); hideUndo(); return true;
}
// trains on the same way keep 4 tiles apart
const metroClear = (q, from, dest) => !G.metro.tr.some(o => o !== q && o.ln === q.ln && o.state === 'move' && o.from === from && o.dest === dest && o.s < Math.min(4, o.len));
function metroGo(q, from, dest, pts) {
  if (!metroClear(q, from, dest)) { q.timer = 0.3; return false; }
  Object.assign(q, { state: 'move', from, dest, pts, s: 0, len: magLen2(pts), ring: metroLn(q.ln).ring }); return true;
}
function metroTrainTick(q, dt) {
  const L = metroLn(q.ln), T = metroOf(q), n = L.stops.length;
  const c = metroRun(q.model) * ageRunF(q) / 360 * dt; G.money -= c; G.costYear += c; q.profitThis -= c; yrData().run += c;
  if (q.state === 'dep') { q.timer -= dt; if (q.timer <= 0) { q.rep = false; const O = metroOut(L); metroGo(q, 'dep', O.to, O.pts); } return; }
  if (q.state === 'move') {
    q.s += T.kmh / 40 * (metroSvcDue(q) ? 0.75 : 1) * dt; if (q.s < q.len) return;
    q.s = q.len;
    if (q.dest === 'dep') { metroToDepot(q); q.rep = true; q.timer = METRO_SVC_DAYS; q.svc = G.day; q.svcNote = false; return; }
    const st = metroSt(L.stops[q.dest]); q.at = q.dest; q.state = 'load'; q.timer = 0.8; st.lastVisit = G.day;
    if (q.load > 0) {
      const a = metroSt(q.loadFrom), dist = a ? metroDist(a, st) : 5, tf = Math.max(0.25, Math.min(1, 1 - (G.day - q.loadDay - dist / 4 - 4) / 120)), pay = q.load * dist * CARGO.pass.rate * tf;
      G.money += pay; G.incomeYear += pay; q.profitThis += pay; levyFare('metro', pay); const Y = yrData(); Y.del.pass = (Y.del.pass || 0) + q.load; fx(st.x, st.y, '+' + fmt(pay)); q.load = 0;
    }
    return;
  }
  const st = metroSt(L.stops[q.at]);
  if (!q.want) { // people get on from the whole connected station
    const h = stHub(st), all = h ? hubPass(h) : st.cargo.pass || 0, take = Math.min(T.seats - q.load, Math.floor(all));
    if (take > 0) { if (!q.load) { q.loadFrom = st.id; q.loadDay = G.day; } q.load += take; if (h) hubSpread(h, all - take); else st.cargo.pass = all - take; }
  }
  q.timer -= dt; if (q.timer > 0) return;
  if (q.want) {
    if (q.load) { st.cargo.pass = Math.min(cargoCap(st), st.cargo.pass + q.load); q.load = 0; }
    if (metroGo(q, q.at, 'dep', metroHome(L, q.at))) q.want = false;
    return;
  }
  let to; if (L.ring) to = (q.at + 1) % n; else { if (q.at >= n - 1) q.dir = -1; else if (q.at === 0) q.dir = 1; to = q.at + q.dir; }
  metroGo(q, q.at, to, metroWay(L, q.at, to));
}
function metroTick(dt) {
  const M = G.metro; if (!M) return;
  for (const s of M.st) if (s.houses > 0 && metroServed(s)) addCargo(s, 'pass', (s.pop || 0) / 24 * 0.26 * dt);
  for (const q of M.tr) {
    try { metroTrainTick(q, dt); } catch (e) { metroToDepot(q); gameError(e, q.name); }
    if (metroSvcDue(q) && !q.svcNote) { q.svcNote = true; toast(t('🔧 {n} needs a repair – it runs slower until it has been to the depot', { n: esc(q.name) }), 3500); }
  }
}
const metroTickBase = tick;
tick = function (dt) {
  const y0 = Math.floor(G.day / 360); metroTickBase(dt); try { metroTick(dt); } catch (e) { gameError(e, 'metro'); }
  if (G.metro && Math.floor(G.day / 360) !== y0) for (const q of G.metro.tr) { q.profitAll += q.profitThis; q.profitLast = q.profitThis; q.profitThis = 0; }
};
// a town counts as served when a metro train has stopped there (game.js: towns that are served grow faster)
const metroServes = tw => !!G.metro && G.metro.st.some(s => (s.towns || []).includes(tw.id) && s.lastVisit > G.day - 60);

// ---------- on the surface: the station and the depot ----------
function metroSign(g, x, y, h) {
  block(g, x, y, x + 0.03, y + 0.03, 0, h, '#4a4a4a'); const [a, b] = P(x + 0.015, y + 0.03, h + 3);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); g.fillStyle = '#2456b8'; g.beginPath(); g.arc(a, b, 4.2, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', a, b + 0.3);
}
const metroPave = g => poly(g, [P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5)], '#b4ac9c');
const metroStSprite = () => sprite('mtstat', TW + 16, 80, 56, g => {
  metroPave(g); shadow(g, -0.3, -0.3, 0.3, 0.26, 0.15);
  block(g, -0.3, -0.3, 0.3, 0.26, 0, 13, '#d8ccb0', '#8a8f96'); block(g, -0.33, -0.33, 0.33, 0.29, 13, 2, '#2456b8', '#3a6cc8');
  poly(g, [P(-0.17, 0.26, 0), P(0.17, 0.26, 0), P(0.17, 0.26, 10), P(-0.17, 0.26, 10)], '#20242c');
  for (let i = 0; i < 3; i++) poly(g, [P(-0.15, 0.26, i * 1.6), P(0.15, 0.26, i * 1.6), P(0.15, 0.26, i * 1.6 + 0.7), P(-0.15, 0.26, i * 1.6 + 0.7)], '#8a8678');
  winX(g, -0.3, 0.26, 0.3, 5, 10, 3, 1, () => '#f4e49a'); metroSign(g, 0.36, 0.36, 17);
});
const metroDepSprite = () => sprite('mtdep', TW + 16, 80, 56, g => {
  metroPave(g); shadow(g, -0.42, -0.38, 0.42, 0.36, 0.08);
  block(g, -0.42, -0.38, 0.42, 0.36, 0, 15, '#a85a42', '#7a4a3a'); roof(g, -0.44, -0.4, 0.44, 0.38, 15, 7, '#4a5e6e', '#a85a42', true);
  for (const s of [-0.2, 0.14]) poly(g, [P(0.42, s - 0.13, 0), P(0.42, s + 0.13, 0), P(0.42, s + 0.13, 11), P(0.42, s - 0.13, 11)], '#20242c');
  winY(g, -0.42, 0.42, 0.36, 5, 12, 5, 1, () => '#f4e49a');
  const [a, b] = P(0.42, 0.14, 3); g.fillStyle = '#f4f4ee'; g.fillRect(a - 3, b - 6, 5, 6); g.fillStyle = '#2b5a9a'; g.fillRect(a - 2, b - 5, 3, 2.5); g.fillStyle = '#fff2a0'; g.fillRect(a - 2.5, b - 1.5, 1, 1);
  metroSign(g, -0.46, 0.42, 18);
});

// ---------- the underground view ----------
let metroLook = false; // the 🚇 button by the compass
const metroUnder = () => metroDrafting() || metroLook || (openMenuName === 'rail' && openGroup === 'metro');
const metroScale = () => 1 / Math.max(0.2, Math.min(1.2, cam.z));
function drawMetroUnder() {
  const M = metroData(), u = metroScale(), at = (x, y) => iso(x, y), path = pts => { ctx.beginPath(); pts.forEach(([x, y], k) => { const p = at(x, y); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); };
  ctx.save(); ctx.fillStyle = 'rgba(16,20,34,.62)'; ctx.fillRect(cam.x, cam.y, vw / cam.z, vh / cam.z); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const stroke = (pts, col, w, dash) => { path(pts); ctx.strokeStyle = '#0a0d16'; ctx.lineWidth = (w + 4) * u; ctx.stroke(); ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = w * u; ctx.stroke(); ctx.setLineDash([]); };
  for (const L of M.ln) stroke(metroDepWay(L), '#8a929e', 3);
  for (const L of M.ln) stroke(metroWhole(metroStops(L), L.ring), L.col, 6);
  if (metroDraft && metroDraft.stops.length > 1) { const p = metroPlan(metroDraft); if (p.dep) stroke(metroLeg(p.dep, p.join.p), '#8a929e', 3, [6 * u, 8 * u]); stroke(metroWhole(p.S, metroDraft.ring), '#ffd84a', 5, [10 * u, 10 * u]); }
  ctx.lineCap = 'butt';
  for (const q of M.tr) {
    if (q.state === 'dep' || !q.pts || q.pts.length < 2) continue;
    const len = Math.min(Math.max(1.6, 0.5 * u), q.len), b = Math.max(len, q.s), pts = []; for (let k = 0; k <= 6; k++) { const p = magPoint(q.pts, b - len + len * k / 6); pts.push([p.x, p.y]); }
    path(pts); ctx.strokeStyle = '#0a0d16'; ctx.lineWidth = 12 * u; ctx.stroke(); ctx.strokeStyle = '#f4f4ee'; ctx.lineWidth = 9 * u; ctx.stroke(); ctx.strokeStyle = metroOf(q).col; ctx.lineWidth = 4 * u; ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const mark = (s, dep) => {
    const p = at(s.x + 0.5, s.y + 0.5), r = 9 * u, shape = f => { ctx.beginPath(); if (dep) ctx.rect(p.x - r * f, p.y - r * f, r * f * 2, r * f * 2); else ctx.arc(p.x, p.y, r * f, 0, 7); ctx.fill(); };
    ctx.fillStyle = metroDraft && metroDraft.stops.includes(s.id) ? '#ffd84a' : '#fff'; shape(1); ctx.fillStyle = dep ? '#a85a42' : '#2456b8'; shape(0.78);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${11 * u}px Barlow,sans-serif`; ctx.fillText(dep ? 'D' : 'M', p.x, p.y + 0.5 * u);
    if (cam.z < 0.4 && !metroDraft) return;
    ctx.font = `bold ${12 * u}px Barlow,sans-serif`; const h = dep ? null : stHub(s), n = dep || (h && h.m.find(q => q.net === 'metro') !== s) ? 0 : Math.floor(stWaiting(s, 'pass')), txt = s.name + (n ? ' · ' + n : ''), w = ctx.measureText(txt).width + 10 * u; let y = p.y + 12 * u;
    for (const B of signBoxes) { if (p.x - w / 2 < B.x + B.w && p.x + w / 2 > B.x && y < B.y + B.h && y + 16 * u > B.y) y = B.y + B.h + 2 * u; } // not behind a name
    ctx.fillStyle = 'rgba(10,13,22,.9)'; ctx.fillRect(p.x - w / 2, y, w, 16 * u); ctx.fillStyle = '#fff'; ctx.fillText(txt, p.x, y + 8.5 * u);
  };
  for (const d of M.dep) mark(d, true); for (const s of M.st) mark(s, false);
  ctx.restore();
}
function drawMetroBadges() { // how many wait (a station joined to other stops has one number for them all)
  if (cam.z <= 0.55) return; const u = 1 / Math.min(1, cam.z); ctx.save(); ctx.font = `bold ${Math.round(10 * u)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const s of G.metro.st) { const B = stBadge(s); if (!B || !B.n) continue; const p = iso(B.x + 0.5, B.y + 0.5, 36), w = ctx.measureText(String(B.n)).width + 8 * u, h = 14 * u; p.y = overSigns(p.x, p.y, w, h); ctx.fillStyle = 'rgba(20,20,20,.82)'; rrect(p.x - w / 2, p.y - h / 2, w, h, 4); ctx.fill(); ctx.fillStyle = '#ffe680'; ctx.fillText(String(B.n), p.x, p.y + 0.5); }
  ctx.restore();
}
const metroPush = pushSignals;
pushSignals = function (D, vis) {
  metroPush(D, vis); const M = G.metro;
  if (M) for (const [list, f] of [[M.st, metroStSprite], [M.dep, metroDepSprite]]) for (const s of list) { const p = iso(s.x + 0.5, s.y + 0.5); if (vis(p)) D.push({ d: depth(s.x + 0.5, s.y + 0.5) + 0.05, s: f(), p }); }
  if (metroUnder()) D.push({ d: 2e9, fn: drawMetroUnder }); else if (M && M.st.length) D.push({ d: 1e8, fn: drawMetroBadges });
};

// ---------- the train from the side, in its tunnel ----------
const metroPicCache = {};
function metroPicUrl(m) {
  if (metroPicCache[m]) return metroPicCache[m];
  const CL = 54, n = 3, Wd = CL * n + 4 + 16, H = 44, y = 40, c = document.createElement('canvas'); c.width = Wd; c.height = H; const g = c.getContext('2d');
  const R = (x, yy, w, h, f) => { g.fillStyle = f; g.fillRect(x, yy, w, h); }, col = METRO_MODELS[m].col, lt = shade(col, 1.25), dk = shade(col, 0.6), glass = '#9cc2de', hi = '#d8ecf8', lamp = '#f4e49a', dg = '#22303e';
  // the tunnel: dark wall with segments and lamps, ballast, rail and the live third rail
  R(0, 0, Wd, H, '#20242c'); for (let x = 0; x < Wd; x += 22) R(x, 0, 1, y, '#2a303a'); R(0, 3, Wd, 1, '#3a4350'); for (let x = 11; x < Wd; x += 44) { R(x, 2, 5, 2, '#f4e49a'); R(x - 1, 4, 7, 1, '#6a6444'); }
  R(0, y, Wd, 4, '#3a3834'); R(0, y, Wd, 1, '#c0c0c0'); R(0, y - 2, Wd, 1, '#8a6a2a');
  const bogie = x => { R(x - 7, y - 5, 14, 3, '#15171b'); R(x - 6, y - 4, 4, 4, '#0c0d10'); R(x + 2, y - 4, 4, 4, '#0c0d10'); R(x - 5, y - 3, 2, 2, '#7a7a7a'); R(x + 3, y - 3, 2, 2, '#7a7a7a'); };
  const win = (x, yy, w, h, f = glass) => { R(x, yy, w, h, f); if (f === glass) R(x, yy, w, 1, hi); };
  const top = y - 28, bot = y - 5;
  for (let k = 0; k < n; k++) {
    const x = 8 + k * (CL + 2), first = !k, last = k === n - 1, doors = [x + 11, x + 25, x + 39];
    if (k) R(x - 2, top + 4, 2, 17, m === 'openway' || m === 'pilotless' ? '#4a525c' : '#0c0d10');
    if (m === 'oldtimer') {
      R(x, top, CL, bot - top, col); R(x, top, CL, 1, lt); R(x, top - 1, CL, 1, '#4a4038'); R(x + 5, top - 4, CL - 10, 3, dk); for (let q = x + 8; q < x + CL - 8; q += 6) R(q, top - 3, 3, 1, lamp);
      for (let q = x + 2; q < x + CL - 1; q += 3) { R(q, top + 13, 1, 1, lt); R(q, bot - 2, 1, 1, dk); }
      for (const q of [x + 3, x + 18, x + 23, x + 32, x + 46]) win(q, top + 4, 4, 7, lamp);
      for (const q of [x + 10, x + 38]) { R(q, top + 2, 6, bot - top - 3, dk); R(q + 1, top + 4, 4, 7, lamp); }
    } else if (m === 'townline') {
      R(x + 2, top, CL - 4, bot - top, col); R(x, top + 2, CL, bot - top - 4, col); R(x + 2, top - 1, CL - 4, 1, '#9aa0a4'); R(x + 1, top + 3, CL - 2, 9, '#eeeee0'); R(x, top + 13, CL, 1, '#eeeee0');
      for (const q of [x + 3, x + 18, x + 32, x + 46]) win(q, top + 4, 5, 7);
      for (const q of doors.slice(0, 2).map((v, i) => i ? x + 39 : v)) { R(q - 1, top + 2, 6, bot - top - 4, shade(col, .8)); win(q, top + 4, 4, 7); R(q + 2, top + 2, 1, bot - top - 4, dk); }
    } else if (m === 'ribline') {
      R(x, top, CL, bot - top, '#b8bec4'); R(x, top, CL, 1, '#e4e8ec'); R(x + 1, top - 1, CL - 2, 1, '#7a8088'); for (let q = top + 14; q < bot; q += 2) R(x, q, CL, 1, '#949ca4'); R(x, top + 12, CL, 2, col);
      for (const q of [x + 3, x + 18, x + 32, x + 46]) win(q, top + 4, 5, 7, dg);
      for (const q of doors) { R(q - 1, top + 2, 6, bot - top - 2, '#d4d8dc'); R(q, top + 4, 4, 7, dg); R(q + 2, top + 2, 1, bot - top - 2, '#7a8088'); }
    } else if (m === 'openway') {
      R(x, top, CL, bot - top, '#eef0f2'); R(x, top, CL, 1, '#ffffff'); R(x + 1, top - 1, CL - 2, 1, '#8a929a'); R(x, bot - 4, CL, 4, col); R(x + 1, top + 3, CL - 2, 9, dg); R(x + 1, top + 3, CL - 2, 1, '#5a7a90');
      for (const q of doors) { R(q - 1, top + 2, 7, bot - top - 2, col); R(q, top + 3, 5, 10, glass); R(q, top + 3, 5, 1, hi); R(q + 2, top + 2, 1, bot - top - 2, dk); }
    } else {
      R(x, top, CL, bot - top, '#2c343e'); R(x, top, CL, 1, '#5a6672'); R(x + 1, top - 1, CL - 2, 1, '#14181e'); R(x, bot - 3, CL, 1, col); R(x, top + 2, CL, 1, col); R(x + 1, top + 4, CL - 2, 10, '#bfe0ea'); R(x + 1, top + 4, CL - 2, 1, '#eafcff');
      for (let q = x + 8; q < x + CL; q += 7) R(q, top + 4, 1, 10, '#2c343e');
      for (const q of doors) { R(q - 1, top + 3, 7, bot - top - 3, '#e8ecee'); R(q, top + 4, 5, 13, '#bfe0ea'); R(q + 2, top + 3, 1, bot - top - 3, '#5a6672'); }
    }
    if (last || first) { // the cab
      const e = last ? x + CL : x, d = last ? -1 : 1, at = (o, w) => last ? e - o - w : e + o;
      if (m === 'pilotless') { for (let s = 0; s < 5; s++) R(last ? e + s : e - 1 - s, top + 1 + s * 2, 1, bot - top - 1 - s * 2, s < 4 ? '#bfe0ea' : col); R(last ? e : e - 5, bot - 3, 5, 3, '#2c343e'); }
      else if (m === 'openway') { for (let s = 0; s < 3; s++) R(last ? e + s : e - 1 - s, top + 2 + s * 2, 1, bot - top - 2 - s * 2, s ? '#9cc2de' : '#eef0f2'); }
      else { R(at(0, 2), top + 4, 2, 7, m === 'ribline' ? dg : hi); }
      R(last ? (m === 'pilotless' ? e + 3 : m === 'openway' ? e + 1 : e - 2) : (m === 'pilotless' ? e - 5 : m === 'openway' ? e - 3 : e), bot - 5, 2, 2, last ? '#fff2a0' : '#ff5a4a');
    }
    bogie(x + 11); bogie(x + CL - 11); R(x + 20, bot, CL - 40, 2, '#15171b');
  }
  return (metroPicCache[m] = c.toDataURL());
}
const metroPic = m => `<img src="${metroPicUrl(m)}" alt="" style="width:100%;max-width:520px;display:block;margin:6px auto;border-radius:6px;image-rendering:pixelated">`;

// ---------- panels ----------
const metroBtn = (a, v, l, r) => `<button data-a="${a}" data-v="${v}"><span>${l}</span><span class="muted">${r}</span></button>`;
const metroTrains = L => G.metro.tr.filter(q => q.ln === L.id), metroProfit = L => Math.round(metroTrains(L).reduce((a, q) => a + q.profitThis, 0));
const metroDot = L => `<i style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${L.col};vertical-align:-2px"></i>`;
const metroLineRow = L => metroBtn('ln', L.id, metroDot(L) + ' ' + esc(L.name), t('Trains: {n} of {m}', { n: metroTrains(L).length, m: metroMax(L) }) + ' · ' + fmt(metroProfit(L)));
const metroStatus = q => { const L = metroLn(q.ln), n = i => esc(metroSt(L.stops[i]).name); return q.state === 'dep' ? (q.rep ? t('🔧 Is being repaired') : t('In the depot')) : q.state === 'load' ? t('Stops at {s}', { s: n(q.at) }) : q.dest === 'dep' ? t('🔧 On its way to the depot') : t('On its way to {s}', { s: n(q.dest) }); };
const metroSure = {}; // what was tapped once and needs a second tap
function metroTwice(k, fn) { if (metroSure[k]) { delete metroSure[k]; fn(); } else { metroSure[k] = 1; setTimeout(() => { delete metroSure[k]; }, 4000); } }
function openMetroStation(s0) {
  openPanel(() => {
    const s = s0 && metroSt(s0.id); if (!s) return null; const Ls = metroLinesAt(s);
    return {
      html: `<h3>Ⓜ️ ${esc(s.name)}</h3>
      <div class="row"><b>${t('Waiting:')}</b> 🧍 ${Math.floor(stWaiting(s, 'pass'))}</div>
      <div class="row muted">${t('{n} people live near it.', { n: metroNum(s.pop || 0) })} ${metroServed(s) ? '' : t('Passengers come when a line with trains stops here.')}</div>
      ${stHubRow(s)}
      <div class="list">${Ls.map(metroLineRow).join('') || `<div class="row muted">${t('No line stops here yet – choose 🧵 Line and tap the stations.')}</div>`}</div>
      <div class="row grid"><button class="chip" data-a="ren">✏️ ${t('Rename')}</button><button class="chip" data-a="new">🧵 ${t('New line from here')}</button></div>`,
      h: { ln: v => openMetroLine(metroLn(+v)), ren: () => askStationName(s), new: () => { metroDraft = { stops: [s.id], ring: false, ln: null }; openMetroDraft(); } },
    };
  }, true);
}
function openMetroLine(L0) {
  openPanel(() => {
    const L = L0 && metroLn(L0.id); if (!L) return null; const tr = metroTrains(L), S = metroStops(L), k = 'ln' + L.id;
    return {
      html: `<h3>${metroDot(L)} 🚇 ${esc(L.name)}</h3>
      <div class="row">${S.map(s => esc(s.name)).join(' → ')}${L.ring ? ' ↺' : ''}</div>
      <div class="row muted">${t('{s} stations · {n} tiles · {p} people near them', { s: S.length, n: metroLineLen(S, L.ring), p: metroNum(S.reduce((a, s) => a + (s.pop || 0), 0)) })}</div>
      <div class="row">${t('Trains: {n} of {m}', { n: tr.length, m: metroMax(L) })} · ${t('Profit this year:')} <b>${fmt(metroProfit(L))}</b></div>
      <div class="list">${tr.map(q => metroBtn('tr', q.id, '🚇 ' + esc(q.name), fmt(Math.round(q.profitThis)))).join('')}</div>
      <div class="row grid"><button class="chip on" data-a="buy">🚇 ${t('Buy train')}</button><button class="chip" data-a="add">➕ ${t('Add station')}</button>${tr.length ? '' : `<button class="chip ${metroSure[k] ? 'on' : ''}" data-a="del">💥 ${metroSure[k] ? t('Sure? Tap again') : t('Close the line')}</button>`}</div>`,
      h: { tr: v => openMetroTrain(metroTr(+v)), buy: () => openMetroDepot(metroDep(L.dep), L.id), add: () => { metroDraft = { stops: L.stops.slice(), ring: L.ring, ln: L.id, add: [] }; openMetroDraft(); },
        del: () => metroTwice(k, () => { G.metro.ln = G.metro.ln.filter(q => q !== L); metroHubs(); hideUndo(); closePanel(); }) },
    };
  }, true);
}
function openMetroDepot(d0, lineId) {
  const b = { m: metroNow().pop(), ln: lineId };
  openPanel(() => {
    const d = d0 && metroDep(d0.id); if (!d) return null; const Ls = G.metro.ln.filter(L => L.dep === d.id), now = metroNow();
    if (!Ls.some(L => L.id === b.ln)) b.ln = Ls.length ? Ls[0].id : null; if (!now.includes(b.m)) b.m = now[now.length - 1];
    const T = METRO_MODELS[b.m], L = metroLn(b.ln), tr = G.metro.tr.filter(q => Ls.some(k => k.id === q.ln)), full = L && metroTrains(L).length >= metroMax(L), can = L && !full && G.money >= metroPrice(b.m);
    return {
      html: `<h3>🏚️ ${esc(d.name)}</h3>
      <div class="row muted">${t('Metro trains are bought and repaired here.')}</div>
      ${pickArrows('m', now, b.m, m => '🚇 ' + METRO_MODELS[m].n)}${metroPic(b.m)}
      <div class="row muted">${t(T.note)} · ${T.from}${T.to < 9999 ? '–' + T.to : ' →'}</div>
      <div class="row">🧍 <b>${T.seats}</b> · <b>${T.kmh} km/h</b> · ${t('Running cost: {p} a year', { p: fmt(metroRun(b.m)) })}</div>
      ${Ls.length > 1 ? `<div class="row grid">${Ls.map(q => `<button class="chip ${q.id === b.ln ? 'on' : ''}" data-a="pick" data-v="${q.id}">${metroDot(q)} ${esc(q.name)}</button>`).join('')}</div>` : ''}
      ${L ? '' : `<div class="row neg">${t('No line from this depot yet – choose 🧵 Line and tap the stations.')}</div>`}${full ? `<div class="row neg">${t('This line is full: {n} trains. Make it longer to run more.', { n: metroMax(L) })}</div>` : ''}
      <div class="row grid"><button class="chip on" data-a="buy" ${can ? '' : 'disabled style="opacity:.5"'}>🚇 ${t('Buy train')}${L ? ' → ' + esc(L.name) : ''} – ${fmt(metroPrice(b.m))}</button></div>
      <div class="list">${tr.map(q => metroBtn('tr', q.id, '🚇 ' + esc(q.name), metroSvcDue(q) ? t('🔧 Needs a repair') : metroStatus(q))).join('')}</div>`,
      h: { m: v => { b.m = v; }, pick: v => { b.ln = +v; }, buy: () => { buyMetro(metroLn(b.ln), b.m); }, tr: v => openMetroTrain(metroTr(+v)) },
    };
  }, true);
}
function openMetroTrain(q0) {
  openPanel(() => {
    const q = q0 && metroTr(q0.id); if (!q) return null; const L = metroLn(q.ln), T = metroOf(q), sell = Math.round(sellValue(q)), y = METRO_SVC - (G.day - q.svc) / 360, k = 'tr' + q.id, nw = metroNewer(q);
    return {
      html: `<h3>🚇 ${esc(q.name)}</h3>${metroPic(q.model)}
      <div class="row">${metroDot(L)} <b>${esc(L.name)}</b> · ${metroStatus(q)}</div>
      <div class="row">🧍 ${q.load || 0} / ${T.seats} · ${T.kmh} km/h · ${t('Bought {y}', { y: baseYear() + Math.floor(q.built / 360) })}</div>
      <div class="row">${t('Profit this year:')} <b>${fmt(Math.round(q.profitThis))}</b> · ${t('last year: {p}', { p: fmt(Math.round(q.profitLast)) })} · ${t('in all: {p}', { p: fmt(Math.round(profitTotal(q))) })}</div>
      <div class="row ${metroSvcDue(q) ? 'neg' : 'muted'}">${metroSvcDue(q) ? t('🔧 Needs a repair – it runs slower') : t('🔧 Needs a repair in {n} years', { n: Math.max(1, Math.ceil(y)) })}</div>
      <div class="row grid"><button class="chip ${q.want ? 'on' : ''}" data-a="svc">🔧 ${q.want ? t('Goes to the depot from the next station') : t('Repair – {p}', { p: fmt(metroSvcCost(q)) })}</button>${nw ? `<button class="chip" data-a="swap">🔄 ${t('Replace with {m} – {p}', { m: METRO_MODELS[nw].n, p: fmt(metroSwapPrice(q, nw)) })}</button>` : ''}<button class="chip" data-a="ln">🧵 ${t('The line')}</button><button class="chip ${metroSure[k] ? 'on' : ''}" data-a="sell">💲 ${metroSure[k] ? t('Sure? Tap again') : t('Sell – {p}', { p: fmt(sell) })}</button></div>`,
      h: {
        svc: () => { if (q.want || q.dest === 'dep' || q.state === 'dep') return; const c = metroSvcCost(q); if (G.money < c) return toast('Not enough money! Need ' + fmt(c)); spend(c); q.profitThis -= c; yrData().rep += c; q.want = true; },
        swap: () => { if (metroSwap(q, nw)) toast('🔄 ' + esc(q.name)); else toast('Not enough money! Need ' + fmt(metroSwapPrice(q, nw))); },
        ln: () => openMetroLine(L), sell: () => metroTwice(k, () => { histScan(); histGone(q); G.money += sell; G.metro.tr = G.metro.tr.filter(o => o !== q); metroHubs(); hideUndo(); openMetroLine(L); toast('💲 ' + esc(q.name) + ' · ' + fmt(sell)); }),
      },
    };
  }, true);
}

// ---------- 🧵 the lines on the map and 🗺️ the line map: the same name and colour everywhere ----------
TM_TABS.push({ n: 'Metro', i: '🚇', f: g => g.kind === 'metro' });
const metroGroups = lineGroups;
lineGroups = function () {
  const out = metroGroups(); if (!G.metro) return out; const A = G.lineNames || (G.lineNames = {});
  for (const L of G.metro.ln) {
    const key = 'metro:' + L.id, S = metroStops(L), tr = metroTrains(L), e = A[key] || (A[key] = { f: 'm', name: L.name, c: Math.max(0, TM_COLS.indexOf(L.col)) });
    L.name = e.name; L.col = TM_COLS[e.c % TM_COLS.length]; // renamed on the line map
    out.push({ key, icon: '🚇', kind: 'metro', stops: S.map(s => [s.x + 0.5, s.y + 0.5]), names: S.map(s => s.name), n: tr.length, profit: tr.reduce((a, q) => a + q.profitThis, 0), way: metroWhole(S, L.ring), col: L.col, ring: L.ring });
  }
  return out;
};

// ---------- the menu, the 🚇 button and the taps ----------
const METRO_M = '<span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#2456b8;color:#fff;font:700 14px/20px Barlow,sans-serif;box-shadow:0 0 0 2px #fff">M</span>';
MENU_TREE.rail.push({ g: 'metro', i: '🚇', n: 'Metro', items: [['mtstat', METRO_M, 'Station'], ['mtdep', '🏚️', 'Depot'], ['mtline', '🧵', 'Line']] });
SUBMENUS.rail.push(['mtstat', 'Ⓜ️', 'Metro station'], ['mtdep', '🏚️', 'Metro depot'], ['mtline', '🧵', 'Metro line']);
const metroMenu = showSubmenu;
showSubmenu = function (name) {
  metroMenu(name);
  if (name === 'rail' && G) { const b = $('#subtools').querySelector('[data-grp=metro]'); if (b && !metroReady()) { b.style.opacity = 0.45; b.onclick = () => toast(metroNeed(), 6000); } }
};
const metroSelect = selectTool;
selectTool = function (k) {
  if (metroDraft && k !== 'mtline') { metroDraft = null; closePanel(); }
  metroSelect(k);
  if (tool === 'mtstat') toast(t('Ⓜ️ Tap a tile or a house beside a road for a station ({p})', { p: fmt(COST.mtstat) }), 3500);
  if (tool === 'mtdep') toast(t('🏚️ Tap a tile or a house beside a road for a depot ({p})', { p: fmt(COST.mtdep) }), 3500);
  if (tool === 'mtline') toast(t('🧵 Tap the stations in order – the tunnels are dug by themselves ({p} a tile)', { p: fmt(COST.mttun) }), 4000);
};
{
  const b = document.createElement('button'); b.id = 'metroBtn'; b.title = 'Show the metro'; b.textContent = '🚇'; b.style.display = 'none'; $('#rot').insertBefore(b, $('#rot').firstChild);
  b.onclick = () => { metroLook = !metroLook; b.classList.toggle('on', metroLook); };
  const up = updateTop; updateTop = function () { up(); const has = !!(G && G.metro && G.metro.st.length); b.style.display = has ? '' : 'none'; document.body.classList.toggle('hasmetro', has); if (!has && metroLook) { metroLook = false; b.classList.remove('on'); } };
}
function metroHit(sxp, syp) { // what was tapped in the underground view
  const w = s2w(sxp, syp), M = G.metro; let best = null, bd = 24 * metroScale(); if (!M) return null;
  const tryIt = (x, y, o) => { const p = iso(x, y), d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; best = o; } };
  for (const s of M.st) tryIt(s.x + 0.5, s.y + 0.5, { s }); for (const d of M.dep) tryIt(d.x + 0.5, d.y + 0.5, { d });
  if (!best) for (const q of M.tr) if (q.state !== 'dep' && q.pts && q.pts.length > 1) { const p = magPoint(q.pts, q.s); tryIt(p.x, p.y, { q }); }
  return best;
}
const metroOnTap = onTap;
onTap = function (sxp, syp) {
  if (G && !pick && !moveQueue.length) {
    const c = s2t(sxp, syp), draft = metroDrafting();
    if ((tool === 'mtstat' || tool === 'mtdep') && inb(c.x, c.y)) return metroBuildU(c.x, c.y, tool === 'mtdep');
    if (tool === 'mtline' || draft) { const h = metroHit(sxp, syp); if (h && h.s) metroDraftTap(h.s); else toast(G.metro && G.metro.st.length > 1 ? t('Tap a station Ⓜ️') : t('Build at least two stations first')); return; }
    if (tool === 'info') {
      const h = metroUnder() ? metroHit(sxp, syp) : null; if (h) return h.s ? openMetroStation(h.s) : h.d ? openMetroDepot(h.d) : openMetroTrain(h.q);
      const o = inb(c.x, c.y) ? occ[idx(c.x, c.y)] : null; if (o && o.k === 'u') return openMetroAt(o);
    }
  }
  return metroOnTap(sxp, syp);
};
