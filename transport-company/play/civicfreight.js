'use strict';
// ===================== 🛍️ Freight to the market square and the department store =====================
// A truck can drive straight to a town's 🛍️ market square or 🏬 department store – no stop is needed. When you
// set a truck's route, tap the building itself: a loading bay on the road right outside it is made by itself
// (free, nothing is built, only the name shows). The market takes apples, food and grain, the store goods and
// food. Each takes so much a month at full pay; more than that is paid half. A town whose market or store got
// its goods in the last two months grows a little faster.
const CIVIC_TAKES = { shops: ['apple', 'mat', 'spannmal'], store: ['varor', 'mat'] };
const CIVIC_MONTH = { shops: 150, store: 250 }; // units a month at full pay
const CIVIC_STOP_NAME = { shops: ' Market', store: ' Department Store' };

// can the truck being given stops bring something here? Its body carries several kinds of goods (a fridge body: apples, food, meat …)
const civicPickFits = c => wcCargos(pick.cargo).some(q => CIVIC_TAKES[c].includes(q) && (!VT[pick.type] || VT[pick.type].cargos.includes(q)));

// the wrong body: say which one it has and which ones fit
function civicBodyNote(c) {
  const now = wclassOf(pick.cargo), fit = [...new Set(CIVIC_TAKES[c].map(wclassOf).filter(Boolean))]; if (!now || !fit.length) return '';
  return `<br><span>This truck has: ${WCLASS[now].r}</span><br><span>Choose one of these bodies: ${fit.map(k => WCLASS[k].r).join(', ')}</span>`;
}

// the civic building on tile i, if trucks can bring something to it: { t, c }
function civicFreightAt(i) {
  const o = occ[i]; if (!o || o.k !== 'h') return null;
  const t = G.towns[o.t], c = t && civicAt(t, i);
  return c && CIVIC_TAKES[c] ? { t, c, i } : null;
}
const civicStopOf = (t, c) => G.stations.find(s => s.civic && s.civic.t === t.id && s.civic.c === c);
// the road tile right outside the building
function civicCurb(i) {
  const x = i % N, y = (i / N) | 0;
  for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny); if (G.road[j] && !G.rail[j] && !occ[j] && G.terrain[j] !== 1) return j; }
  return -1;
}
// Tapped while picking a truck's stops: the market or store's loading bay (made the first time).
function civicPickStop(x, y) {
  if (!pick || !pick.depot || pick.depot.net !== 'road') return null;
  const f = civicFreightAt(idx(x, y)); if (!f) return null;
  if (!civicPickFits(f.c)) { toast(`${CIVIC[f.c].i} The ${CIVIC[f.c].n.toLowerCase()} takes ${CIVIC_TAKES[f.c].map(c => CARGO[c].i + ' ' + CARGO[c].n.toLowerCase()).join(', ')}${civicBodyNote(f.c)}`, 5000); return { bad: true }; }
  let st = civicStopOf(f.t, f.c); if (st) return st;
  const j = civicCurb(f.i); if (j < 0) { toast(`${CIVIC[f.c].i} There is no free road outside the ${CIVIC[f.c].n.toLowerCase()}`, 3500); return { bad: true }; }
  st = { id: G.nextId++, name: f.t.name + CIVIC_STOP_NAME[f.c], x: j % N, y: (j / N) | 0, net: 'road', kind: 'goods', civic: { t: f.t.id, c: f.c, i: f.i }, cargo: {}, houses: 0, inds: [], towns: [], lastVisit: -999, want: new Set() };
  G.stations.push(st); occ[j] = { k: 's', id: st.id }; catchment(st); redrawAround(st.x, st.y);
  return st;
}

// what the bay takes, and nothing to load there
const civicAccBase = accepts;
accepts = function (st, c) { return st.civic ? (CIVIC_TAKES[st.civic.c] || []).includes(c) : civicAccBase(st, c); };
const civicSupBase = supplies;
supplies = function (st, c) { return st.civic ? false : civicSupBase(st, c); };

// pay: full up to the month's amount, half for the rest
const monthNo = () => Math.floor(G.day / 30);
function civicGot(st) { const m = monthNo(); if (!st.cm || st.cm.m !== m) st.cm = { m, n: 0, l: st.cm && st.cm.m === m - 1 ? st.cm.n : 0 }; return st.cm; } // n: this month, l: the month before
const civicArrive = arrive;
arrive = function (v, st) {
  if (!st || !st.civic || !(v.load > 0) || v.loadFrom === st.id || !accepts(st, v.cargo)) return civicArrive(v, st);
  const M = civicGot(st), lim = CIVIC_MONTH[st.civic.c] || 150, load = v.load, over = Math.max(0, Math.min(load, M.n + load - lim));
  const m0 = G.money; civicArrive(v, st);
  const pay = G.money - m0;
  if (pay > 0 && over > 0) { const cut = Math.round(pay * over / load / 2); G.money -= cut; G.incomeYear -= cut; v.profitThis -= cut; }
  M.n += load; st.civicDay = G.day;
};

// a town whose market or store got goods lately grows a little faster
const civicSupplied = t => G.stations.some(s => s.civic && s.civic.t === t.id && G.day - (s.civicDay == null ? -999 : s.civicDay) < 60);
const civicGrow = growTown;
growTown = function (t) { const r = civicGrow(t); if (r && civicSupplied(t) && Math.random() < 0.3) civicGrow(t); return r; };

// while picking stops: the market squares and stores that take the cargo flash too
function civicPickDraw(a) {
  if (!pick || !pick.depot || pick.depot.net !== 'road') return;
  for (const t of G.towns) for (const k in (t.civic || {})) {
    const c = t.civic[k]; if (!CIVIC_TAKES[c] || !civicPickFits(c)) continue;
    const i = +k; quadPath(i % N, (i / N) | 0, i % N + 1, ((i / N) | 0) + 1); ctx.strokeStyle = `rgba(255,220,80,${a})`; ctx.stroke();
  }
}
// on the town page
function civicFreightHtml(t) {
  const rows = Object.keys(CIVIC_TAKES).filter(c => Object.values(t.civic || {}).includes(c)).map(c => {
    const st = civicStopOf(t, c), n = st && st.cm && st.cm.m === monthNo() ? st.cm.n : 0;
    return `<div class="row"><button class="chip" data-a="civ" data-v="${c}">${CIVIC[c].i} ${CIVIC[c].n}</button> <span class="muted">Takes ${CIVIC_TAKES[c].map(q => CARGO[q].i).join(' ')} by truck – this month ${n} of ${CIVIC_MONTH[c]} at full pay</span></div>`;
  });
  return rows.length ? rows.join('') + (civicSupplied(t) ? '<div class="row acc">📈 Supplied – the town grows a little faster</div>' : '<div class="row muted">💡 Give a truck the building itself as a stop – no goods yard needed.</div>') : '';
}

// ---------- tap the building: what it takes, like an industry ----------
// the market or store under a tap: its own tile, or its walls and roof when they cover the houses, trees or grass behind
function civicTapped(t, w) {
  const i = idx(t.x, t.y), f = civicFreightAt(i), o = occ[i]; if (f) return f;
  if ((o && o.k !== 'h') || G.road[i] || G.rail[i]) return null;
  let best = null, bd = depth(t.x + 0.5, t.y + 0.5);
  for (const tn of G.towns) for (const k in (tn.civic || {})) {
    if (!CIVIC_TAKES[tn.civic[k]]) continue;
    const x = +k % N, y = (+k / N) | 0, d = depth(x + 0.5, y + 0.5); if (d <= bd) continue;
    const s = townSprite(x, y, tn), p = iso(x + 0.5, y + 0.5), l = p.x - s.ax, u = p.y - s.ay; if (w.x < l || w.y < u || w.x >= l + s.c.width || w.y >= u + s.c.height) continue;
    if (!s.c.getContext('2d').getImageData(Math.floor(w.x - l), Math.floor(w.y - u), 1, 1).data[3]) continue;
    const g = civicFreightAt(+k); if (g) { best = g; bd = d; }
  }
  return best;
}
function openCivic(f) {
  selSt = null;
  openPanel(() => {
    const C = CIVIC[f.c], st = civicStopOf(f.t, f.c), M = st && st.cm, m = monthNo(), lim = CIVIC_MONTH[f.c];
    const now = M && M.m === m ? M.n : 0, last = M ? (M.m === m ? M.l || 0 : M.m === m - 1 ? M.n : 0) : 0;
    const trucks = st ? G.vehicles.filter(v => !v.own && v.orders && v.orders.includes(st.id)).length : 0;
    return {
      html: `<h3>${C.i} <span>${C.n}</span> – ${esc(f.t.name)}</h3>
      <div class="row"><button class="chip" data-a="town">🏘️ ${esc(f.t.name)}</button></div>
      <div class="row"><span>Accepts:</span> ${CIVIC_TAKES[f.c].map(c => `<b>${CARGO[c].i} <span>${CARGO[c].n}</span></b>`).join(', ')}</div>
      <div class="row"><span>Delivered last month:</span> <b>${Math.round(last)}</b></div>
      <div class="row">This month: <b>${Math.round(now)}</b> of ${lim} at full pay</div>
      <div class="row muted">More than that is paid half.</div>
      <div class="row">🚚 Your trucks that stop here: <b>${trucks}</b></div>
      ${civicSupplied(f.t) ? '<div class="row acc">📈 Supplied – the town grows a little faster</div>' : ''}
      ${!st && civicCurb(f.i) < 0 ? '<div class="row neg">There is no free road right outside, so trucks cannot get here yet.</div>' : '<div class="row muted">💡 Give a truck the building itself as a stop – no goods yard needed.</div>'}`,
      h: { town: () => goTown(f.t) },
    };
  }, true);
}
