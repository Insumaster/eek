'use strict';
// ===================== Trucks, goods yards, truck depots and repairs =====================
// Trucks carry coal, timber, grain and goods between 📦 goods yards (1 tile on a road). They are bought and
// repaired at a 🚚 truck depot. Buses keep to bus stops and the bus depot.
// Every vehicle wears out: a train needs a repair after 20 years, a bus or a truck after 10. A worn vehicle runs
// slower, costs more to run and now and then breaks down. 🔧 Repair sends it to the nearest depot of its own kind.

const AGE_LIMIT = { tag: 20, buss: 10, lastbil: 10, langtradare: 10 }; // years until a repair is due
const WORN_SPEED = 0.75, WORN_RUN = 1.5, REPAIR_SHARE = 0.25, REPAIR_DAYS = { tag: 10, buss: 5, lastbil: 5, langtradare: 6 };
const isTruck = v => v.type === 'lastbil' || v.type === 'langtradare';

const ageOf = v => Math.max(0, (G.day - orElse(v.lastFix, v.built, 0)) / 360);
const isWorn = v => ageOf(v) >= (AGE_LIMIT[v.type] || 10);
const newPrice = v => v.type === 'sparv' ? tramPrice(tramOf(v)) : v.type === 'tag' ? trainPrice(v.model || 'ranger', v.wagons) : truckType(v.type) ? truckPrice(v.type, cabOf(v)) : v.type === 'buss' ? busPrice(busOf(v)) : VT[v.type].price;
const repairCost = v => Math.round(newPrice(v) * REPAIR_SHARE * (typeof staffLv === 'function' ? staffRepairF() : 1) / 100) * 100;
// Which depots can repair this vehicle: train depots for trains, bus depots for buses, truck depots for trucks.
const depotFits = (d, v) => v.type === 'tag' ? d.net === 'rail' : v.type === 'sparv' ? d.net === 'tram' : d.net === 'road' && (d.kind === 'truck') === isTruck(v);
function repairNote(dep) {
  const what = dep.net === 'rail' ? 'Trains' : dep.net === 'tram' ? 'Trams' : dep.kind === 'truck' ? 'Trucks' : 'Buses', yrs = dep.net === 'rail' ? 20 : dep.net === 'tram' ? 15 : 10;
  return `${what} need a 🔧 repair here every ${yrs} years.`;
}
function ageRow(v) {
  const a = ageOf(v), lim = AGE_LIMIT[v.type] || 10, yrs = Math.floor(a);
  const age = `<b>Age:</b> ${yrs} year${yrs === 1 ? '' : 's'}${v.lastFix != null ? ' since its last repair' : ''}`;
  if (a >= lim) return `<div class="row">${age} · <span class="neg">🔧 Needs a repair – it runs ${Math.round((1 - WORN_SPEED) * 100)}% slower, costs more and breaks down</span></div>`;
  const left = Math.ceil(lim - a);
  return `<div class="row muted">${age} · repair due in ${left} year${left === 1 ? '' : 's'}</div>`;
}
function nearestDepot(v) {
  const ds = G.depots.filter(d => depotFits(d, v));
  ds.sort((a, b) => Math.hypot(a.x + 0.5 - v.px, a.y + 0.5 - v.py) - Math.hypot(b.x + 0.5 - v.px, b.y + 0.5 - v.py));
  return ds[0] || null;
}
function askRepair(v) {
  if (v.fixUntil) return toast('🔧 ' + esc(v.name) + ' is in the workshop');
  if (v.goDepot) { v.goDepot = null; v.path = null; v.pts = null; v.status = ''; return toast('Repair cancelled – ' + esc(v.name) + ' goes back to its route'); }
  const dep = nearestDepot(v);
  if (!dep) return toast(v.type === 'tag' ? 'Build a train depot 🔧 first' : isTruck(v) ? 'Build a truck depot 🚚 first (Road → 🏢 Depots → Truck depot)' : v.type === 'sparv' ? 'Build a tram depot 🏚️ first (Road → Tram depot)' : 'Build a bus depot 🏢 first', 3500);
  const cost = repairCost(v), days = REPAIR_DAYS[v.type] || 5;
  askConfirm({
    title: '🔧 Repair ' + v.name,
    lines: [`It drives to <b>${esc(dep.name)}</b> and stays in the workshop for ${days} days`, 'After that it runs like new for another ' + (AGE_LIMIT[v.type] || 10) + ' years'],
    cost, ok: 'Send for repair',
    onOk: () => {
      v.goDepot = dep.id; v.path = null; v.pts = null; v.wait = 0; v.status = 'Going to ' + dep.name + ' for a repair';
      if (v.state === 'loading') { v.state = 'moving'; v.at = null; v.fresh = true; }
    },
  });
}
// The vehicle has reached the depot: into the workshop.
function enterRepair(v) {
  const dep = depById(v.goDepot); v.goDepot = null;
  if (!dep) return;
  const cost = repairCost(v); spend(cost); v.profitThis -= cost; if (!v.own) yrData().rep += cost;
  v.state = 'depot'; v.inDepot = dep.id; v.px = dep.x + 0.5; v.py = dep.y + 0.5; v.path = null; v.pts = null; v.at = null;
  v.fixUntil = G.day + (REPAIR_DAYS[v.type] || 5) * (typeof staffLv === 'function' ? staffRepairF() : 1); v.broken = 0;
  if (v.type === 'tag') { v.hd = depotExit(dep); v.lastT = idx(dep.x, dep.y); v.trail = []; v.dir = Math.atan2(DIRS[v.hd][1], DIRS[v.hd][0]); }
  fx(dep.x, dep.y, '-' + fmt(cost), '#ff9a8a');
  toast('🔧 ' + esc(v.name) + ' is in the workshop at ' + esc(dep.name));
}
function finishRepair(v) {
  v.fixUntil = null; v.lastFix = G.day; v.wornNote = false; v.broken = 0; v.status = ''; v.fresh = false;
  toast('🔧 ' + esc(v.name) + ' is repaired and goes back to its route');
}
// Once a day: worn vehicles say so once, and now and then one breaks down for a few days.
function dailyWear() {
  for (const v of G.vehicles) {
    if (v.own || v.state === 'depot' || v.goDepot || !isWorn(v)) continue; // the rival sees to its own trucks
    if (!v.wornNote) { v.wornNote = true; toast(`🔧 ${esc(v.name)} is ${Math.floor(ageOf(v))} years old and needs a repair – tap it and 🔧 Repair`, 4500, [vehGo(v)]); }
    if (!(v.broken > G.day) && Math.random() < 1 / 90) { v.broken = G.day + 3; fx(v.px - 0.5, v.py - 0.5, '💥', '#ffb060'); }
  }
}
const tickBase = tick;
tick = function (dt) { const d0 = Math.floor(G.day); tickBase(dt); if (Math.floor(G.day) !== d0) dailyWear(); };

// Old games: vehicles get a build day, and bus stops that trucks already use keep taking freight.
const afterLoadTrucks = afterLoad;
afterLoad = function () {
  for (const v of G.vehicles) if (v.built == null) v.built = G.day;
  for (const v of G.vehicles) if (isTruck(v)) for (const id of v.orders) { const s = stById(id); if (s && s.net === 'road' && s.kind !== 'goods') s.mix = true; }
  return afterLoadTrucks();
};

// ---------- the look ----------
// Goods yard: a small warehouse on the far side of the road with two roller doors, a loading platform and crates.
function goodsYardSprite(hz) {
  return sprite('gy' + (hz ? 1 : 0), TW + 12, 100, 100 - TH / 2 - 4, g => {
    const bx = (a0, a1, c0, c1, z0, h, col, top) => hz ? block(g, a0, c0, a1, c1, z0, h, col, top) : block(g, c0, a0, c1, a1, z0, h, col, top);
    const face = (a, z) => hz ? P(a, -0.3, z) : P(-0.3, a, z); // the side that looks at the road
    bx(-0.42, 0.42, -0.5, -0.3, 0, 12, '#b9875a', '#8a5e3a');           // the warehouse, warm brick
    bx(-0.44, 0.44, -0.52, -0.28, 12, 1.6, '#5a6470', '#6e7884');      // flat roof edge
    for (const [a0, a1] of [[-0.34, -0.06], [0.06, 0.34]]) {             // roller doors
      poly(g, [face(a0, 0), face(a1, 0), face(a1, 8.5), face(a0, 8.5)], '#3a3f46');
      g.fillStyle = 'rgba(255,255,255,.12)'; for (let z = 1.2; z < 8.5; z += 1.6) { const p0 = face(a0, z), p1 = face(a1, z); g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.lineTo(p1[0], p1[1] - 0.5); g.lineTo(p0[0], p0[1] - 0.5); g.fill(); }
    }
    bx(-0.4, 0.4, -0.3, -0.22, 0, 2.5, '#9a9288', '#bdb5a8');            // loading platform
    const crate = (a, c, z, col) => bx(a - 0.05, a + 0.05, c - 0.035, c + 0.035, z, 3.2, col, shade(col, 1.2));
    crate(-0.3, -0.26, 2.5, '#a0703a'); crate(-0.2, -0.26, 2.5, '#c08a4a'); crate(-0.25, -0.26, 5.7, '#8a6030');
    crate(0.27, -0.26, 2.5, '#6a7a8a');
    bx(-0.16, 0.16, -0.43, -0.39, 13.6, 5, '#2a5a9a', '#3a6aaa');       // sign on the roof
    const [sx0, sy0] = hz ? P(0, -0.39, 16) : P(-0.39, 0, 16); g.fillStyle = '#f2e6c8'; g.fillRect(sx0 - 3, sy0 - 2, 6, 4); g.fillStyle = '#a0703a'; g.fillRect(sx0 - 0.5, sy0 - 2, 1, 4);
    const [px, py] = hz ? [0.42, 0.4] : [0.4, 0.42];                      // a yellow post with a parcel sign by the road
    block(g, px, py, px + 0.03, py + 0.03, 0, 14, '#dddddd');
    block(g, px - 0.05, py - 0.02, px + 0.08, py + 0.05, 14, 6, '#c0603a');
  });
}
// Truck depot: a long garage with two wide doors and a blue sign with a truck on it.
function truckDepotSprite(hz) {
  return sprite('tdep' + (hz ? 1 : 0), TW + 12, 110, 110 - TH / 2 - 4, g => {
    const [x0, y0, x1, y1] = hz ? [-0.44, -0.4, 0.44, 0.4] : [-0.4, -0.44, 0.4, 0.44];
    shadow(g, x0, y0, x1, y1, 0.22);
    block(g, x0, y0, x1, y1, 0, 15, '#9a6a48', '#5e4636');
    const door = (u0, u1) => {
      if (hz) { poly(g, [P(x1, u0, 0), P(x1, u1, 0), P(x1, u1, 11), P(x1, u0, 11)], '#2a2e34'); for (let z = 2; z < 11; z += 3) poly(g, [P(x1, u0, z), P(x1, u1, z), P(x1, u1, z + 0.6), P(x1, u0, z + 0.6)], '#4a5058'); }
      else { poly(g, [P(u0, y1, 0), P(u1, y1, 0), P(u1, y1, 11), P(u0, y1, 11)], '#2a2e34'); for (let z = 2; z < 11; z += 3) poly(g, [P(u0, y1, z), P(u1, y1, z), P(u1, y1, z + 0.6), P(u0, y1, z + 0.6)], '#4a5058'); }
    };
    door(-0.33, -0.03); door(0.03, 0.33);
    if (hz) winY(g, x0, x1, y1, 6, 12, 4, 1, () => '#bfe4ff'); else winX(g, y0, y1, x1, 6, 12, 4, 1, () => '#9cc2de');
    block(g, -0.2, -0.06, 0.2, 0.06, 15, 7, '#2a5a9a', '#3a6aaa');
    const [tx, ty] = P(0, 0.06, 18.5); // a small truck pictogram on the sign
    g.fillStyle = '#f2e6c8'; g.fillRect(tx - 6, ty - 3, 8, 5); g.fillRect(tx + 2, ty - 1, 4, 3);
    g.fillStyle = '#1a1a1a'; g.fillRect(tx - 5, ty + 2, 2, 1); g.fillRect(tx + 2, ty + 2, 2, 1);
  });
}

// ---------- 🔧 a train in for a repair: add or take away wagons at the same time ----------
// New wagons cost the same as when you buy a train; wagons taken away give half their price back.
// The change is made in the workshop, so the money goes when the train gets there.
const askRepairBase = askRepair;
askRepair = function (v) {
  if (v.type !== 'tag' || v.fixUntil || v.goDepot || locoOf(v).set) { if (v.goDepot) v.newWagons = null; return askRepairBase(v); }
  const L = locoOf(v), mx = maxWagonsOf(modelOf(v)); let n = v.wagons;
  const change = () => n > v.wagons ? (n - v.wagons) * VT.tag.wagonPrice : -(v.wagons - n) * VT.tag.wagonPrice / 2;
  openPanel(() => {
    if (!vById(v.id)) return null;
    const dep = nearestDepot(v), c = change(), total = repairCost(v) + c, cap = L.seats || VT.tag.cap * n;
    return {
      html: `<h3>🔧 Repair ${esc(v.name)}</h3>
      ${trainPic(modelOf(v), n, v.cargo)}
      <div class="row"><b>Wagons:</b> <button class="chip" data-a="wm">−</button> ${n} <button class="chip" data-a="wp">+</button> <span class="muted">(now ${v.wagons}, at most ${mx})</span></div>
      <div class="row">Capacity: <b>${cap}</b> ${CARGO[v.cargo].n.toLowerCase()} · Running cost ${fmt(L.run + VT.tag.wagonRun * n)}/yr</div>
      <div class="row">Repair <b>${fmt(repairCost(v))}</b>${c > 0 ? ` + ${n - v.wagons} new wagon${n - v.wagons > 1 ? 's' : ''} <b>${fmt(c)}</b>` : c < 0 ? ` − ${v.wagons - n} wagon${v.wagons - n > 1 ? 's' : ''} sold <b class="pos">${fmt(-c)}</b>` : ''} = <b class="acc">${fmt(total)}</b></div>
      <div class="row muted">${dep ? `It drives to ${esc(dep.name)} and stays in the workshop for ${REPAIR_DAYS.tag} days, then runs like new for another ${AGE_LIMIT.tag} years.` : 'Build a train depot 🔧 first.'}</div>
      <button class="big" data-a="go" ${!dep || G.money < total ? 'disabled style="opacity:.5"' : ''}>🔧 Send for repair</button>`,
      h: {
        wm: () => { n = Math.max(1, n - 1); },
        wp: () => { if (n >= mx) return toast(wagonLimitMsg(modelOf(v))); n++; },
        go: () => {
          const d = nearestDepot(v); if (!d) return;
          v.newWagons = n === v.wagons ? null : n;
          v.goDepot = d.id; v.path = null; v.pts = null; v.wait = 0; v.status = 'Going to ' + d.name + ' for a repair';
          if (v.state === 'loading') { v.state = 'moving'; v.at = null; v.fresh = true; }
          openVehicle(v);
        },
      },
    };
  }, true);
};
const enterRepairBase = enterRepair;
enterRepair = function (v) {
  if (v.type === 'tag' && v.newWagons != null && depById(v.goDepot)) { // pay for new wagons, or get half back for the ones taken off
    const d = v.newWagons - v.wagons, c = d > 0 ? d * VT.tag.wagonPrice : d * VT.tag.wagonPrice / 2;
    if (c > 0) spend(c); else { G.money -= c; G.incomeYear -= c; }
    v.profitThis -= Math.max(0, c); v.value = Math.max(0, (v.value || 0) + c);
  }
  return enterRepairBase(v);
};
const finishRepairBase = finishRepair;
finishRepair = function (v) {
  if (v.type === 'tag' && v.newWagons != null) { v.wagons = v.newWagons; v.newWagons = null; v.load = Math.min(v.load, capOf(v)); v.trail = []; recalcWants(); }
  return finishRepairBase(v);
};

// ===================== Truck looks =====================
// Every cargo has a truck of its own: tippers for coal and ore, a timber truck with stakes, a flatbed with steel
// beams, tankers for oil, fuel and milk, a grain truck with a green tarp, an open potato truck, a tall chip box,
// a flatbed with apple crates, slatted livestock trucks for pigs and chickens, a curtain-sider for paper and box
// vans for goods and newspapers, and fridge vans (with the cooling unit on top) for food, dairy, meat and sausages.
// The cab depends on the year it was bought (see TRUCK_CABS). A road train carries the same body on the truck
// and on the trailer, and has a sleeper behind the cab.
const tFwd = (x, y, a, s) => [x + Math.cos(a) * s, y + Math.sin(a) * s];
const TRUCK_BODY = {
  kol: { k: 'tip', c: '#d89a2a', l: '#1e1e1e' }, malm: { k: 'tip', c: '#8a8a80', l: '#8a4a3a' },
  timmer: { k: 'logs' }, stal: { k: 'steel', l: '#7a8a9a' }, flis: { k: 'chips', c: '#3a7a4a', l: '#c8a060' },
  olja: { k: 'tank', c: '#2e2e2e', l: '#c8c8c8' }, bransle: { k: 'tank', c: '#e0b020', l: '#c03030' }, mjolk: { k: 'tank', c: '#e8e8e0', l: '#3a70c0' },
  spannmal: { k: 'hopper', c: '#c8a050', l: '#4a6a3a' }, potatis: { k: 'open', c: '#8a6a40', l: '#b08850' },
  apple: { k: 'crates', c: '#a87a48', l: '#c83a2a' },
  gris: { k: 'stock', c: '#b8b0a0', l: '#e8a0a0' }, kyckling: { k: 'stock', c: '#d8c8a0', l: '#f0ece0' },
  varor: { k: 'van', c: '#e4e0d4' }, tidning: { k: 'van', c: '#d4d4d4', l: '#2a2a2a' }, papper: { k: 'curtain', c: '#4a6a9a', l: '#2a3a5a' },
  mat: { k: 'fridge', l: '#c87a3a' }, mejeri: { k: 'fridge', l: '#f2d060' }, kott: { k: 'fridge', l: '#c8504a' }, korv: { k: 'fridge', l: '#8a4a2a' },
};
const truckSpec = c => TRUCK_BODY[c] || { k: 'van', c: '#e4e0d4', l: (CARGO[c] && CARGO[c].c) || '#888888' };
function truckBody(x, y, a, cargo, loaded, L, col) {
  const W = 0.19, S = truckSpec(cargo), ribs = (qs, z0, z1, c) => { for (const q of qs) sideQuad(x, y, a, W, q * L - 0.006, q * L + 0.006, z0, z1, c); };
  isoBox(x, y, a, L, 0.16, 1, 2, '#262626'); // chassis (and the shadow)
  switch (S.k) {
    case 'tip': // a tipper tub with a heap on top when loaded
      isoBox(x, y, a, L, W, 3, 6, S.c, loaded ? S.l : shade(S.c, 0.45));
      ribs([-0.32, 0, 0.32], 3, 9, shade(S.c, 0.75)); sideQuad(x, y, a, W, -L / 2, L / 2, 8.2, 9, shade(S.c, 1.15));
      if (loaded) { isoBox(x, y, a, L * 0.78, 0.14, 9, 1.6, S.l, shade(S.l, 1.3)); isoBox(x, y, a, L * 0.45, 0.08, 10.6, 1.2, S.l, shade(S.l, 1.45)); }
      break;
    case 'logs': { // flatbed with black stakes and a headboard; logs show their light ends
      isoBox(x, y, a, L, W, 3, 1.5, '#5a4030', '#6a4c38');
      const [hx, hy] = tFwd(x, y, a, L / 2 - 0.012); isoBox(hx, hy, a, 0.024, W, 4.5, 7, '#4a4a4a');
      if (loaded) { isoBox(x, y, a, L * 0.9, 0.16, 4.5, 5.5, '#8b5a2b', '#a8784a', '#d8b080'); for (const z of [6.3, 8.2]) sideQuad(x, y, a, 0.16, -L * 0.45, L * 0.45, z, z + 0.5, '#5a3818'); }
      ribs([-0.45, 0, 0.36], 3, 11, '#222222');
      break;
    }
    case 'steel': // flatbed with grey steel beams, strapped down
      isoBox(x, y, a, L, W, 3, 1.5, '#4a4a4a', '#5a5a5a');
      if (loaded) { isoBox(x, y, a, L * 0.92, 0.15, 4.5, 2, S.l, '#9aaabb'); isoBox(x, y, a, L * 0.8, 0.12, 6.5, 2, S.l, '#a8b8c8'); ribs([-0.25, 0.25], 4.5, 8.5, '#d8a020'); }
      break;
    case 'tank': { // a round tank: a body with a lighter top, bands round it and a walkway on top
      isoBox(x, y, a, L * 0.96, 0.17, 3, 7, S.c, shade(S.c, 1.25));
      ribs([-0.4, 0.4], 3, 10, shade(S.c, 0.7)); sideQuad(x, y, a, 0.17, -L * 0.3, L * 0.3, 5.5, 7, S.l);
      isoBox(x, y, a, L * 0.5, 0.05, 10, 0.8, '#8a8a8a'); isoBox(x, y, a, 0.04, 0.06, 10, 1.6, '#5a5a5a');
      break;
    }
    case 'hopper': // grain: a tall hopper, covered with a green tarp when loaded
      isoBox(x, y, a, L, W, 3, 7, S.c, loaded ? S.l : shade(S.c, 0.5));
      ribs([-0.33, -0.11, 0.11, 0.33], 3, 10, shade(S.c, 0.82));
      if (loaded) isoBox(x, y, a, L * 0.94, 0.17, 10, 1.6, S.l, shade(S.l, 1.25));
      break;
    case 'open': // wooden sides, the load heaped up
      isoBox(x, y, a, L, W, 3, 6, S.c, loaded ? S.l : shade(S.c, 0.5));
      for (const z of [5, 7]) sideQuad(x, y, a, W, -L / 2, L / 2, z, z + 0.5, shade(S.c, 0.65));
      if (loaded) isoBox(x, y, a, L * 0.7, 0.13, 9, 1.8, S.l, shade(S.l, 1.2));
      break;
    case 'chips': // a tall green box, open at the top, full of chips
      isoBox(x, y, a, L, W, 3, 10, S.c, loaded ? S.l : shade(S.c, 0.45));
      ribs([-0.3, -0.1, 0.1, 0.3], 3, 13, shade(S.c, 0.78));
      break;
    case 'crates': // a flatbed with low sides and stacks of crates of apples
      isoBox(x, y, a, L, W, 3, 2, '#5a4030', '#6a4c38');
      if (loaded) for (const q of [-0.25, 0.25]) { const [bx, by] = tFwd(x, y, a, q * L); isoBox(bx, by, a, L * 0.44, 0.17, 5, 5, S.c, S.l); sideQuad(bx, by, a, 0.17, -L * 0.2, L * 0.2, 7.2, 7.8, shade(S.c, 0.6)); }
      break;
    case 'stock': { // a livestock truck: slatted sides, the animals showing between the slats
      isoBox(x, y, a, L, W, 3, 10, S.c, shade(S.c, 0.8));
      for (const z of [5, 8]) sideQuad(x, y, a, W, -L * 0.45, L * 0.45, z, z + 1.6, loaded ? S.l : '#2a2a2a');
      ribs([-0.3, -0.1, 0.1, 0.3], 4.5, 10, shade(S.c, 0.7));
      break;
    }
    case 'curtain': // a curtain-sider: blue curtains with straps
      isoBox(x, y, a, L, W, 3, 10, S.c, '#d8d8d0');
      ribs([-0.36, -0.18, 0, 0.18, 0.36], 3.5, 12, S.l);
      break;
    case 'fridge': // a white fridge van with a coloured band and the cooling unit on the front
      isoBox(x, y, a, L, W, 3, 10, '#f0f0ea', '#fafaf6');
      sideQuad(x, y, a, W, -L * 0.42, L * 0.42, 6, 8.5, S.l);
      { const [ux, uy] = tFwd(x, y, a, L / 2 - 0.03); isoBox(ux, uy, a, 0.05, 0.12, 13, 2, '#5a6a7a', '#7a8a9a'); }
      break;
    default: // a box van with a band (the company colour for goods) and doors at the back
      isoBox(x, y, a, L, W, 3, 10, S.c, shade(S.c, 1.08));
      sideQuad(x, y, a, W, -L * 0.42, L * 0.42, 7, 10, S.l || col);
      sideQuad(x, y, a, W, -L / 2, -L / 2 + 0.012, 3.5, 12.5, shade(S.c, 0.75));
  }
}
// ---------- 🚚 truck cabs by era (like the train engines) ----------
// A cab can be bought from its first year up to its last; trucks you already have keep their cab. Newer cabs are
// faster and cheaper to run but cost more. The road train gets a sleeper behind the same cab. From 2020 there is
// the ⚡ E-Hauler (electric) and, for road trains only, the 💧 Hydro: hydrogen tanks behind the cab instead of a sleeper.
const TRUCK_CABS = {
  prewar:    { n: 'Prewar',    from: 1930, to: 1955, kmh: 45, price: 0.85, run: 1.05, bonnet: 1, round: 1 },
  roundnose: { n: 'Roundnose', from: 1950, to: 1972, kmh: 50, price: 0.9, run: 1.0, bonnet: 1, round: 1 },
  workhorse: { n: 'Workhorse', from: 1950, to: 1985, kmh: 56, price: 1.0, run: 1.0, bonnet: 1 },
  boxcab:    { n: 'Box Cab',   from: 1962, to: 1992, kmh: 65, price: 1.15, run: 0.95 },
  highliner: { n: 'Highliner', from: 1972, to: 2002, kmh: 75, price: 1.3, run: 0.9 },
  aero:      { n: 'Aero',      from: 1984, to: 2016, kmh: 85, price: 1.5, run: 0.85 },
  cruiser:   { n: 'Cruiser',   from: 1998, to: 2028, kmh: 95, price: 1.75, run: 0.8 },
  volt:      { n: 'E-Hauler',  from: 2020, to: 9999, kmh: 90, price: 2.3, run: 0.4, electric: 1 },
  hydro:     { n: 'Hydro',     from: 2020, to: 9999, kmh: 100, price: 2.8, run: 0.45, hydrogen: 1, only: 'langtradare' }, // road trains only
};
const truckType = t => t === 'lastbil' || t === 'langtradare';
const cabOk = (c, y = curYear(), type) => { const C = TRUCK_CABS[c]; return !!C && C.from <= y && y <= C.to && (!type || !C.only || C.only === type); };
const cabsNow = type => Object.keys(TRUCK_CABS).filter(c => cabOk(c, curYear(), type));
const newestCab = y => { const k = Object.keys(TRUCK_CABS).filter(c => cabOk(c, y) && !TRUCK_CABS[c].only); return k.filter(c => !TRUCK_CABS[c].electric).pop() || k.pop() || 'workhorse'; };
// trucks from before there were cabs keep the old speed (Workhorse); the rival buys the newest of its year
const cabOf = v => TRUCK_CABS[v.cab] ? v.cab : v.own ? newestCab(baseYear() + Math.floor((v.built || 0) / 360)) : 'workhorse';
const truckKmh = (type, cab) => Math.round(TRUCK_CABS[cab].kmh * (type === 'langtradare' && !TRUCK_CABS[cab].only ? 0.9 : 1)); // a cab built for road trains runs at its full speed
const truckPrice = (type, cab) => Math.round(VT[type].price * TRUCK_CABS[cab].price / 100) * 100;
const truckRun = (type, cab) => Math.round(VT[type].run * TRUCK_CABS[cab].run / 10) * 10;
const roadSpeed = v => v.type === 'sparv' ? TRAM_MODELS[tramOf(v)].kmh / 40 : truckType(v.type) ? truckKmh(v.type, cabOf(v)) / 40 : v.type === 'buss' ? BUS_MODELS[busOf(v)].kmh / 40 : VT[v.type].speed;
const roadRun = v => v.type === 'sparv' ? tramRun(tramOf(v)) : truckType(v.type) ? truckRun(v.type, cabOf(v)) : v.type === 'buss' ? busRun(busOf(v)) : VT[v.type].run;

// The cab on the map. x, y = the middle of the cab part; big = a road train (with a sleeper).
function truckCab(x, y, a, col, cab, big) {
  const C = TRUCK_CABS[cab] || TRUCK_CABS.workhorse, W = 0.18, lt = shade(col, 1.3), dk = shade(col, 0.55);
  const fv = rotVec(Math.cos(a), Math.sin(a)), front = fv[0] + fv[1] > 0, parts = [];
  const glass = cab === 'cruiser' || cab === 'aero' || cab === 'volt' || cab === 'hydro' ? '#2e4256' : '#9cc2de';
  if (C.bonnet) {
    const cl = big ? 0.12 : 0.09, [cx, cy] = tFwd(x, y, a, big ? -0.03 : -0.02), [nx, ny] = tFwd(x, y, a, big ? 0.075 : 0.06);
    parts.push(() => {
      isoBox(cx, cy, a, cl, 0.16, 1, 2, '#262626');
      isoBox(cx, cy, a, cl, W, 3, C.round ? 8 : 9, col, lt, glass);
      if (C.round) isoBox(cx, cy, a, cl * 0.8, W * 0.85, 11, 1, col, lt); // a rounded roof
      sideQuad(cx, cy, a, W, cl / 2 - 0.045, cl / 2 - 0.008, 7.5, 10.5, glass);
      if (big) { const [sx, sy] = tFwd(cx, cy, a, -cl / 2 + 0.03); isoBox(sx, sy, a, 0.05, 0.16, 12, 2, col, shade(col, 0.8)); } // roof fairing
    });
    parts.push(() => {
      isoBox(nx, ny, a, 0.09, 0.16, 1, 2, '#262626');
      if (C.round) { // a rounded bonnet between black mudguards, the old way
        isoBox(nx, ny, a, 0.09, 0.2, 2.5, 2.2, '#1a1a1a', '#2a2a2a');
        isoBox(nx, ny, a, 0.085, 0.11, 3, 4, col, lt, '#c8c8c8'); isoBox(nx, ny, a, 0.06, 0.08, 7, 0.8, col, lt);
      } else {
        isoBox(nx, ny, a, 0.09, 0.15, 3, 4.5, col, lt, '#c8c8c8');
        const [bx, by] = tFwd(nx, ny, a, 0.05); isoBox(bx, by, a, 0.014, 0.19, 2, 2.2, '#c8c8c8');
      }
    });
    (front ? parts : parts.reverse()).forEach(p => p());
    if (big) { const { n } = sideOf(a), [sx, sy] = tFwd(cx, cy, a, cl / 2 - 0.01); isoBox(sx + n[0] * 0.1, sy + n[1] * 0.1, a, 0.016, 0.016, 3, 13, '#d0d0d0', '#f0f0f0'); } // chrome stack
    return;
  }
  // cab-over cabs: flat front, the cab right over the front wheels
  const low = { boxcab: 4, highliner: 5, aero: 5, cruiser: 6, volt: 6, hydro: 6 }[cab], up = { boxcab: 4.5, highliner: 6, aero: 5.5, cruiser: 6.5, volt: 6.5, hydro: 7 }[cab];
  const frontLow = cab === 'volt' ? col : cab === 'cruiser' ? '#3a3a3a' : dk;
  if (big && cab === 'hydro') { const [sx, sy] = tFwd(x, y, a, -0.095); parts.push(() => { // a rack of white hydrogen tanks with teal bands
    isoBox(sx, sy, a, 0.06, 0.16, 1, 2, '#262626'); isoBox(sx, sy, a, 0.06, 0.17, 3, low + up - 1, '#e8eef0', '#f6fafa');
    for (const z of [5, 9, 13]) sideQuad(sx, sy, a, 0.17, -0.03, 0.03, z, z + 0.8, '#2ab0a0'); }); }
  else if (big) { const [sx, sy] = tFwd(x, y, a, -0.095); parts.push(() => { isoBox(sx, sy, a, 0.06, 0.16, 1, 2, '#262626'); isoBox(sx, sy, a, 0.06, W, 3, low + up, col, lt); }); } // sleeper
  parts.push(() => {
    isoBox(x, y, a, 0.13, 0.16, 1, 2, '#262626');
    isoBox(x, y, a, 0.13, W, 3, low, col, null, frontLow);
    isoBox(x, y, a, 0.13, W, 3 + low, up, col, lt, glass);
    sideQuad(x, y, a, W, 0.005, 0.06, 4 + low, 2 + low + up, glass);
    const top = 3 + low + up;
    if (cab === 'boxcab') { isoBox(x, y, a, 0.13, W, top - 1.5, 1.5, '#e8e8e0', '#f4f4ee'); }
    if (cab === 'highliner') { sideQuad(x, y, a, W, -0.065, 0.065, 4.5, 5.5, '#f0f0e8'); sideQuad(x, y, a, W, -0.065, 0.065, 3.6, 4.5, '#e08a1a'); const [vx, vy] = tFwd(x, y, a, 0.06); isoBox(vx, vy, a, 0.02, W, top - 1, 1, '#222222'); }
    if (cab === 'aero' || cab === 'cruiser' || cab === 'volt' || cab === 'hydro') { const [dx, dy] = tFwd(x, y, a, -0.02); isoBox(dx, dy, a, 0.08, 0.15, top, cab === 'aero' ? 2.5 : 3, col, lt); } // roof deflector
    if (cab === 'cruiser' || cab === 'volt' || cab === 'hydro') sideQuad(x, y, a, W, -0.065, 0.065, 3, 3.8, cab === 'volt' ? '#4ad0ff' : cab === 'hydro' ? '#2ab0a0' : '#c8c8c8'); // side skirt line
    const [bx, by] = tFwd(x, y, a, 0.07); isoBox(bx, by, a, 0.014, 0.19, 2, 2.2, cab === 'volt' ? '#4ad0ff' : cab === 'hydro' ? '#2ab0a0' : '#c8c8c8');
  });
  (front ? parts.reverse() : parts).forEach(p => p()); // the sleeper is behind the cab
}
function drawTruck(v, cx, cy, fv) {
  const T = VT[v.type], col = v.own && G.rival ? rivalOf(v).col : T.col, c = v.cargo, a = v.dir, front = fv[0] + fv[1] > 0, cab = cabOf(v);
  const nose = !!TRUCK_CABS[cab].bonnet, parts = [];
  if (v.type === 'langtradare') {
    const tp = trailerPt(v, 0.21), ta = Math.atan2(v.py - tp[1], v.px - tp[0]), tr = [-Math.sin(ta), Math.cos(ta)], o = busLaneOffset(v);
    const tw = [tp[0] + tr[0] * o, tp[1] + tr[1] * o], tc = [cx + (tw[0] - cx) / VEH_SCALE, cy + (tw[1] - cy) / VEH_SCALE]; // drawn at half size round the cab
    const box = tFwd(cx, cy, a, nose ? -0.06 : -0.08), cab0 = tFwd(cx, cy, a, 0.16), half = v.load > capOf(v) / 2;
    parts.push(() => { truckBody(tc[0], tc[1], ta, c, half, 0.32, col); for (const q of [-0.1, 0.1]) wheel(tc[0], tc[1], ta, 0.19, q, 2, null); });
    parts.push(() => { truckBody(box[0], box[1], a, c, v.load > 0, nose ? 0.26 : 0.22, col); for (const q of [-0.08, 0.03]) wheel(box[0], box[1], a, 0.19, q, 2, null); });
    parts.push(() => { truckCab(cab0[0], cab0[1], a, col, cab, true); wheel(cab0[0], cab0[1], a, 0.19, nose ? 0.08 : 0, 2, null); });
  } else {
    const box = tFwd(cx, cy, a, nose ? -0.09 : -0.07), cab0 = tFwd(cx, cy, a, nose ? 0.12 : 0.17);
    parts.push(() => { truckBody(box[0], box[1], a, c, v.load > 0, nose ? 0.27 : 0.3, col); for (const q of [-0.1, 0.02]) wheel(box[0], box[1], a, 0.19, q, 2, null); });
    parts.push(() => { truckCab(cab0[0], cab0[1], a, col, cab, false); wheel(cab0[0], cab0[1], a, 0.19, nose ? 0.04 : 0, 2, null); });
  }
  (front ? parts : parts.reverse()).forEach(p => p());
}

// ---------- the truck from the side, for the depot and the vehicle panel ----------
const truckPicCache = {};
function truckPicUrl(type, cargo, col, cab) {
  cab = TRUCK_CABS[cab] ? cab : 'workhorse';
  const k = type + '|' + cargo + '|' + col + '|' + cab; if (truckPicCache[k]) return truckPicCache[k];
  const S = truckSpec(cargo), big = type === 'langtradare', nose = !!TRUCK_CABS[cab].bonnet, H = 40, Wd = big ? 118 : 58;
  const cv = document.createElement('canvas'); cv.width = Wd; cv.height = H;
  const g = cv.getContext('2d'), R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const lt = shade(col, 1.3), dk = shade(col, 0.55), y = 36;
  R(0, y, Wd, 2, '#6a6a6a'); R(0, y, Wd, 1, '#8a8a8a'); // road
  const whl = x => { R(x - 4, y - 8, 8, 8, '#141414'); R(x - 5, y - 7, 10, 6, '#141414'); R(x - 2, y - 6, 4, 4, '#9a9a9a'); R(x - 1, y - 5, 2, 2, '#5a5a5a'); };
  const chassis = (x0, x1) => R(x0, y - 9, x1 - x0, 2, '#262626');
  const ribs = (x, w, step, y0, h, c) => { for (let q = x + step - 2; q < x + w - 2; q += step) R(q, y0, 1, h, c); };
  const body = (x, w) => { // the load body, standing on the chassis, from x to x+w
    switch (S.k) {
      case 'tip': R(x, y - 19, w, 10, S.c); R(x, y - 19, w, 2, shade(S.c, 1.15)); ribs(x, w, 7, y - 17, 8, shade(S.c, 0.75)); R(x + 2, y - 22, w - 4, 3, S.l); R(x + 6, y - 24, w - 12, 2, shade(S.l, 1.3)); break;
      case 'logs':
        R(x, y - 11, w, 2, '#5a4030');
        for (let r = 0; r < 3; r++) { R(x + 1, y - 15 - r * 4, w - 4, 4, '#8b5a2b'); R(x + 1, y - 15 - r * 4, w - 4, 1, '#a8784a'); R(x + 1, y - 14 - r * 4, 2, 2, '#d8b080'); }
        for (const s of [x + 1, x + (w >> 1), x + w - 5]) R(s, y - 25, 2, 14, '#222'); R(x + w - 2, y - 25, 2, 16, '#4a4a4a'); break;
      case 'steel': R(x, y - 11, w, 2, '#4a4a4a'); R(x + 1, y - 15, w - 2, 4, S.l); R(x + 1, y - 15, w - 2, 1, '#a8b8c8'); R(x + 3, y - 19, w - 6, 4, S.l); R(x + 3, y - 19, w - 6, 1, '#b8c8d8'); for (const s of [x + 7, x + w - 9]) R(s, y - 19, 2, 8, '#d8a020'); break;
      case 'tank':
        R(x + 1, y - 22, w - 2, 13, S.c); R(x + 3, y - 23, w - 6, 1, S.c); R(x + 1, y - 21, w - 2, 2, shade(S.c, 1.25)); R(x + 1, y - 13, w - 2, 1, shade(S.c, 0.7));
        R(x + 5, y - 18, w - 10, 3, S.l); for (const s of [x + 3, x + w - 4]) R(s, y - 22, 1, 13, shade(S.c, 0.7)); R(x + (w >> 1) - 2, y - 25, 4, 2, '#5a5a5a'); break;
      case 'hopper': R(x, y - 22, w, 13, S.c); R(x, y - 22, w, 1, shade(S.c, 1.15)); ribs(x, w, 6, y - 21, 12, shade(S.c, 0.82)); R(x + 1, y - 24, w - 2, 2, S.l); R(x + 4, y - 25, w - 8, 1, shade(S.l, 1.25)); break;
      case 'open': R(x, y - 19, w, 10, S.c); for (const yy of [y - 16, y - 12]) R(x, yy, w, 1, shade(S.c, 0.65)); R(x + 2, y - 22, w - 4, 3, S.l); R(x + 7, y - 24, w - 14, 2, shade(S.l, 1.2)); break;
      case 'chips': R(x, y - 26, w, 17, S.c); R(x, y - 26, w, 1, shade(S.c, 1.2)); ribs(x, w, 6, y - 25, 16, shade(S.c, 0.78)); R(x + 1, y - 28, w - 2, 2, S.l); break;
      case 'crates':
        R(x, y - 11, w, 2, '#5a4030');
        for (let q = x + 1; q + 8 <= x + w; q += 9) for (const yy of [y - 17, y - 23]) { R(q, yy, 8, 6, S.c); R(q, yy, 8, 1, S.l); R(q + 1, yy - 1, 6, 1, S.l); R(q, yy + 3, 8, 1, shade(S.c, 0.6)); }
        break;
      case 'stock':
        R(x, y - 26, w, 17, S.c); R(x, y - 26, w, 1, shade(S.c, 1.2));
        for (const yy of [y - 23, y - 16]) R(x + 1, yy, w - 2, 4, S.l); ribs(x, w, 5, y - 24, 14, shade(S.c, 0.7));
        break;
      case 'curtain': R(x, y - 27, w, 18, S.c); R(x, y - 27, w, 2, '#d8d8d0'); ribs(x, w, 5, y - 25, 15, S.l); break;
      case 'fridge':
        R(x, y - 27, w, 18, '#f0f0ea'); R(x, y - 27, w, 1, '#ffffff'); R(x, y - 10, w, 1, '#b0b0a8'); R(x + 3, y - 21, w - 6, 5, S.l);
        R(x + w - 7, y - 31, 6, 4, '#5a6a7a'); R(x + w - 7, y - 31, 6, 1, '#8a9aaa'); break;
      default: R(x, y - 27, w, 18, S.c); R(x, y - 27, w, 1, '#ffffff'); R(x, y - 10, w, 1, shade(S.c, 0.75)); R(x + 3, y - 23, w - 6, 6, S.l || col); R(x + 1, y - 26, 1, 16, shade(S.c, 0.8));
    }
  };
  const glass = '#9cc2de', hi = '#d8ecf8', dglass = '#2e4256', dhi = '#5a7a9a', chrome = '#c8c8c8', lamp = '#fff2a0';
  // each cab facing right; x = the back of the cab; sleeper: a road train
  const CABS = {
    roundnose: (x, sl) => {
      if (sl) { R(x - 8, y - 26, 9, 17, col); R(x - 8, y - 26, 9, 1, lt); }
      R(x, y - 23, 12, 14, col); R(x + 1, y - 24, 10, 1, col); R(x + 1, y - 23, 10, 1, lt); R(x + 6, y - 21, 5, 5, glass); R(x + 6, y - 21, 5, 1, hi); R(x + 3, y - 17, 1, 6, dk);
      R(x + 12, y - 16, 9, 6, col); R(x + 12, y - 16, 8, 1, lt); R(x + 21, y - 15, 1, 4, col); R(x + 20, y - 14, 1, 3, chrome);
      R(x + 9, y - 11, 13, 2, '#1a1a1a'); R(x + 11, y - 12, 9, 1, '#1a1a1a'); R(x + 19, y - 15, 2, 2, lamp); R(x + 21, y - 10, 3, 1, '#888');
      if (!sl) R(x - 1, y - 26, 1, 10, '#555'); else R(x - 3, y - 31, 1, 22, '#d0d0d0');
    },
    workhorse: (x, sl) => {
      if (sl) { R(x - 8, y - 27, 9, 18, col); R(x - 8, y - 27, 9, 1, lt); R(x - 8, y - 30, 20, 3, shade(col, 0.8)); R(x - 3, y - 33, 1, 24, '#d0d0d0'); }
      R(x, y - 24, 13, 15, col); R(x + 1, y - 23, 11, 1, lt); R(x + 6, y - 22, 6, 6, glass); R(x + 6, y - 22, 6, 1, hi); R(x + 3, y - 16, 1, 6, dk);
      R(x + 13, y - 16, 10, 7, col); R(x + 13, y - 16, 10, 1, lt); R(x + 21, y - 15, 2, 5, chrome); R(x + 21, y - 16, 2, 1, lamp); R(x + 13, y - 11, 11, 2, chrome);
      if (!sl) R(x - 1, y - 28, 1, 12, '#555');
    },
    boxcab: (x, sl) => {
      if (sl) { R(x - 8, y - 24, 8, 15, col); R(x - 8, y - 24, 8, 3, '#e8e8e0'); }
      R(x, y - 24, 14, 15, col); R(x, y - 24, 14, 3, '#e8e8e0'); R(x + 7, y - 20, 7, 5, glass); R(x + 7, y - 20, 7, 1, hi); R(x + 1, y - 20, 4, 4, glass);
      R(x + 3, y - 15, 1, 5, dk); R(x + 12, y - 14, 2, 3, '#888'); R(x + 13, y - 13, 1, 1, lamp); R(x, y - 11, 15, 2, '#8a8a8a'); R(x - 2, y - 28, 1, 14, '#555');
    },
    highliner: (x, sl) => {
      if (sl) { R(x - 8, y - 28, 8, 19, col); R(x - 8, y - 15, 8, 2, '#f0f0e8'); R(x - 8, y - 13, 8, 1, '#e08a1a'); }
      R(x, y - 28, 14, 19, col); R(x + 1, y - 28, 12, 1, lt); R(x + 5, y - 25, 9, 8, glass); R(x + 5, y - 25, 9, 1, hi); R(x + 5, y - 27, 10, 1, '#222'); R(x + 1, y - 25, 3, 6, glass);
      R(x, y - 15, 14, 2, '#f0f0e8'); R(x, y - 13, 14, 1, '#e08a1a'); R(x + 13, y - 12, 2, 1, lamp); R(x, y - 11, 15, 2, chrome); R(x - 2, y - 31, 1, 17, '#c8c8c8');
    },
    aero: (x, sl) => {
      if (sl) { R(x - 8, y - 27, 8, 18, col); R(x - 8, y - 27, 8, 1, lt); }
      R(x, y - 27, 14, 18, col); R(x + 1, y - 27, 12, 1, lt); R(x + 2, y - 31, 10, 4, col); R(x + 4, y - 32, 7, 1, col); R(x + 2, y - 31, 10, 1, lt);
      R(x + 6, y - 24, 7, 7, dglass); R(x + 13, y - 23, 1, 5, dglass); R(x + 6, y - 24, 6, 1, dhi); R(x + 1, y - 24, 4, 5, dglass);
      R(x + 1, y - 13, 13, 1, shade(col, 0.75)); R(x + 12, y - 13, 3, 1, lamp); R(x, y - 11, 15, 2, shade(col, 0.7)); R(x - 2, y - 29, 1, 15, '#9a9a9a');
    },
    cruiser: (x, sl) => {
      if (sl) { R(x - 8, y - 30, 8, 21, col); R(x - 8, y - 30, 8, 1, lt); R(x - 8, y - 12, 8, 1, chrome); }
      R(x, y - 30, 15, 21, col); R(x + 1, y - 30, 13, 1, lt); R(x + 1, y - 34, 11, 4, col); R(x + 3, y - 35, 8, 1, col); R(x + 1, y - 34, 11, 1, lt);
      R(x + 6, y - 27, 9, 8, dglass); R(x + 7, y - 27, 7, 1, dhi); R(x + 1, y - 27, 4, 5, dglass); R(x + 13, y - 18, 2, 4, '#3a3a3a');
      R(x + 11, y - 14, 4, 1, '#e8f4ff'); R(x, y - 12, 15, 1, chrome); R(x, y - 11, 16, 2, '#d0d0d0');
    },
    volt: (x, sl) => {
      if (sl) { R(x - 8, y - 30, 8, 21, col); R(x - 8, y - 30, 8, 1, lt); R(x - 8, y - 12, 8, 1, '#4ad0ff'); }
      R(x, y - 30, 15, 21, col); R(x + 1, y - 30, 13, 1, lt); R(x + 1, y - 34, 11, 4, col); R(x + 3, y - 35, 8, 1, col); R(x + 1, y - 34, 11, 1, lt);
      R(x + 6, y - 27, 9, 8, dglass); R(x + 7, y - 27, 7, 1, dhi); R(x + 1, y - 27, 4, 5, dglass);
      R(x + 2, y - 20, 2, 2, '#4ad0ff'); R(x + 1, y - 18, 2, 2, '#4ad0ff'); // a lightning bolt on the door
      R(x + 10, y - 14, 5, 1, '#4ad0ff'); R(x, y - 12, 15, 1, '#4ad0ff'); R(x, y - 11, 16, 2, shade(col, 0.7));
    },
    hydro: (x, sl) => { // hydrogen tanks behind the cab, teal bands, H2 on the door
      if (sl) { R(x - 9, y - 30, 9, 20, '#e8eef0'); R(x - 9, y - 30, 9, 1, '#ffffff'); for (const yy of [y - 26, y - 20, y - 14]) R(x - 9, yy, 9, 2, '#2ab0a0'); R(x - 9, y - 11, 9, 2, '#8a9aa0'); }
      R(x, y - 30, 15, 21, col); R(x + 1, y - 30, 13, 1, lt); R(x + 1, y - 34, 11, 4, col); R(x + 3, y - 35, 8, 1, col); R(x + 1, y - 34, 11, 1, lt);
      R(x + 6, y - 27, 9, 8, dglass); R(x + 7, y - 27, 7, 1, dhi); R(x + 1, y - 27, 4, 5, dglass);
      R(x + 1, y - 20, 1, 3, '#ffffff'); R(x + 3, y - 20, 1, 3, '#ffffff'); R(x + 2, y - 19, 1, 1, '#ffffff'); R(x + 5, y - 18, 2, 1, '#2ab0a0'); // H2
      R(x + 10, y - 14, 5, 1, '#2ab0a0'); R(x, y - 12, 15, 1, '#2ab0a0'); R(x, y - 11, 16, 2, shade(col, 0.7));
    },
  };
  const draw = CABS[cab === 'prewar' ? 'roundnose' : cab] || CABS.workhorse;
  if (big) {
    chassis(2, 36); body(2, 34); whl(8); whl(17); R(36, y - 11, 4, 1, '#333');
    chassis(40, 112); body(40, 32); whl(46); whl(55); R(73, y - 12, 7, 2, '#555');
    if (nose) { draw(84, true); whl(98); } else { draw(95, true); whl(104); } whl(78); whl(87);
  } else if (nose) { chassis(2, 56); body(2, 30); whl(9); whl(18); draw(33, false); whl(47); }
  else { chassis(2, 56); body(2, 36); whl(9); whl(18); draw(40, false); whl(49); }
  return (truckPicCache[k] = { u: cv.toDataURL(), w: Wd });
}
const truckPic = (type, cargo, col, cab) => { const p = truckPicUrl(type, cargo, col || VT[type].col, cab); return '<div class="trainpic"><img src="' + p.u + '" alt="" style="width:100%;max-width:' + p.w * 3 + 'px"></div>'; };

// ===================== 🚌 Buses by era (like the truck cabs) =====================
// A bus model can be bought from its first year up to its last; buses you already have keep theirs.
// Old buses from before there were models count as the City Bus (30 seats, 64 km/h, as before).
const BUS_MODELS = {
  coach30:  { n: 'Prewar Coach',  from: 1930, to: 1955, seats: 25, kmh: 45, price: 0.8, run: 1.0, note: 'a round coach with a bonnet and a roof rack' },
  bulldog:  { n: 'Bulldog',       from: 1950, to: 1972, seats: 28, kmh: 56, price: 0.9, run: 1.0, note: 'a round old bus with a bonnet' },
  citybus:  { n: 'City Bus',      from: 1950, to: 1985, seats: 30, kmh: 64, price: 1.0, run: 1.0, note: 'two-tone, round roof' },
  citybendy:{ n: 'City Bendy',    from: 1965, to: 1990, seats: 55, kmh: 60, price: 1.5, run: 1.25, note: 'the City Bus made long, bends in the middle' },
  decker:   { n: 'Double Decker', from: 1962, to: 2000, seats: 60, kmh: 56, price: 1.6, run: 1.4, note: 'two floors' },
  boxliner: { n: 'Boxliner',      from: 1975, to: 2005, seats: 40, kmh: 72, price: 1.25, run: 0.95, note: 'square 70s city bus' },
  bendy:    { n: 'Bendy Bus',     from: 1988, to: 2025, seats: 70, kmh: 72, price: 1.8, run: 1.3, note: 'long, bends in the middle' },
  lowfloor: { n: 'Low-Floor',     from: 2000, to: 2020, seats: 45, kmh: 80, price: 1.4, run: 0.85, note: 'modern, big windows' },
  ebus:     { n: 'E-Bus',         from: 2018, to: 9999, seats: 45, kmh: 80, price: 2.0, run: 0.4, electric: 1, note: 'electric, very cheap to run' },
  hbus:     { n: 'Hydro Bus',     from: 2020, to: 9999, seats: 45, kmh: 85, price: 2.2, run: 0.45, h2: 1, note: 'hydrogen tanks on the roof, cheap to run' },
  hbendy:   { n: 'Hydro Bendy',   from: 2020, to: 9999, seats: 70, kmh: 80, price: 2.6, run: 0.6, h2: 1, note: 'a long bendy bus on hydrogen' },
};
const busOk = (m, y = curYear()) => !!BUS_MODELS[m] && BUS_MODELS[m].from <= y && y <= BUS_MODELS[m].to;
const busesNow = () => Object.keys(BUS_MODELS).filter(m => busOk(m));
const newestBus = y => { const k = Object.keys(BUS_MODELS).filter(m => busOk(m, y)); return k.filter(m => !BUS_MODELS[m].electric && !BUS_MODELS[m].h2 && m !== 'decker' && m !== 'bendy' && m !== 'citybendy').pop() || k.filter(m => m === 'ebus' || m === 'hbus').shift() || k.pop() || 'citybus'; };
const busOf = v => BUS_MODELS[v.bus] ? v.bus : 'citybus';
const busCap = v => BUS_MODELS[busOf(v)].seats;
const busPrice = m => Math.round(VT.buss.price * BUS_MODELS[m].price / 100) * 100;
const busRun = m => Math.round(VT.buss.run * BUS_MODELS[m].run / 10) * 10;

// ---------- on the map ----------
function drawBus(v, cx, cy, fv) {
  const m = busOf(v), col = v.own && G.rival ? rivalOf(v).col : VT.buss.col, a = v.dir, lt = shade(col, 1.25), dk = shade(col, 0.6);
  const glass = '#9cc2de', dglass = '#2e4256', cream = '#eeeee4', W = 0.18;
  const wins = (x, y, L, z0, z1, c) => { for (let q = -L / 2 + 0.04; q < L / 2 - 0.06; q += 0.07) sideQuad(x, y, a, W, q, q + 0.045, z0, z1, c); };
  const wheels = (x, y, L) => { for (const q of [-L * 0.3, L * 0.3]) wheel(x, y, a, W, q, 2, null); };
  if (m === 'bulldog' || m === 'coach30') {
    const [bx, by] = tFwd(cx, cy, a, -0.04), [nx, ny] = tFwd(cx, cy, a, 0.2);
    const body = () => { isoBox(bx, by, a, 0.38, W, 1, 8, col, cream, glass); isoBox(bx, by, a, 0.34, W * 0.85, 9, 1, cream, '#f6f6ee'); wins(bx, by, 0.38, 5.5, 8, glass); sideQuad(bx, by, a, W, -0.19, 0.19, 3.5, 4.3, cream); wheels(bx, by, 0.38); };
    const nose = () => { isoBox(nx, ny, a, 0.1, 0.15, 1, 4.5, col, lt, '#c8c8c8'); if (m === 'coach30') { isoBox(bx, by, a, 0.3, W * 0.7, 10, 1, '#5a5a5a', '#6a6a6a'); isoBox(bx - Math.cos(a) * 0.05, by - Math.sin(a) * 0.05, a, 0.12, W * 0.5, 11, 1.5, '#8a6a4a', '#a8845a'); } };
    (fv[0] + fv[1] > 0 ? [body, nose] : [nose, body]).forEach(f => f());
    return;
  }
  if (m === 'bendy' || m === 'hbendy' || m === 'citybendy') { // two parts with a black bellows between them (hydrogen tanks on the roof of the Hydro Bendy)
    const [fx2, fy2] = tFwd(cx, cy, a, 0.17), [rx, ry] = tFwd(cx, cy, a, -0.19), [jx, jy] = tFwd(cx, cy, a, -0.015);
    const part = m === 'citybendy' ? (x, y, L, front) => () => { isoBox(x, y, a, L, W, 1, 4.5, col, null, dk); isoBox(x, y, a, L, W, 5.5, 4, cream, '#f6f6ee', front ? glass : cream); isoBox(x, y, a, L * 0.9, W * 0.85, 9.5, 0.8, cream, '#ffffff'); wins(x, y, L, 6, 8.8, glass); wheels(x, y, L); }
      : (x, y, L, front) => () => { isoBox(x, y, a, L, W, 1, 9, col, '#d8dcdc', front ? dglass : col); wins(x, y, L, 5, 8.5, dglass); sideQuad(x, y, a, W, -L / 2, L / 2, 2.5, 3.3, m === 'hbendy' ? '#2ad0b8' : '#f0f0e8'); wheels(x, y, L); if (m === 'hbendy') h2Tanks(x, y, a, 10, L * 0.8); };
    const bel = () => isoBox(jx, jy, a, 0.04, W * 0.9, 1.5, 8, '#1e1e1e', '#2a2a2a');
    (fv[0] + fv[1] > 0 ? [part(rx, ry, 0.3, false), bel, part(fx2, fy2, 0.32, true)] : [part(fx2, fy2, 0.32, true), bel, part(rx, ry, 0.3, false)]).forEach(f => f());
    return;
  }
  const L = m === 'lowfloor' || m === 'ebus' || m === 'hbus' ? 0.5 : 0.46;
  if (m === 'citybus') {
    isoBox(cx, cy, a, L, W, 1, 4.5, col, null, dk); isoBox(cx, cy, a, L, W, 5.5, 4, cream, '#f6f6ee', glass); isoBox(cx, cy, a, L * 0.9, W * 0.85, 9.5, 0.8, cream, '#ffffff');
    wins(cx, cy, L, 6, 8.8, glass);
  } else if (m === 'decker') {
    isoBox(cx, cy, a, L, W, 1, 7.5, col, null, glass); isoBox(cx, cy, a, L, W, 8.5, 7, col, '#eeeee4', glass);
    sideQuad(cx, cy, a, W, -L / 2, L / 2, 7.8, 8.6, cream); wins(cx, cy, L, 5, 7.5, glass); wins(cx, cy, L, 11.5, 14, glass);
  } else if (m === 'boxliner') {
    isoBox(cx, cy, a, L, W, 1, 9, col, '#f0f0e8', dglass); sideQuad(cx, cy, a, W, -L / 2 + 0.02, L / 2 - 0.03, 5, 8.6, '#1e2a34');
    sideQuad(cx, cy, a, W, -L / 2, L / 2, 3, 3.8, '#f0f0e8');
  } else { // low-floor and e-bus
    isoBox(cx, cy, a, L, W, 1, 9.5, col, '#d8dcdc', dglass); sideQuad(cx, cy, a, W, -L / 2 + 0.02, L / 2 - 0.02, 4, 9, dglass);
    for (let q = -L / 2 + 0.1; q < L / 2 - 0.05; q += 0.1) sideQuad(cx, cy, a, W, q, q + 0.008, 4, 9, col);
    const [rx, ry] = tFwd(cx, cy, a, -0.05);
    if (m === 'hbus') { h2Tanks(rx, ry, a, 10.5, 0.32); sideQuad(cx, cy, a, W, -L / 2, L / 2, 2.4, 3, '#2ad0b8'); }
    else isoBox(rx, ry, a, 0.24, 0.12, 10.5, 1.5, m === 'ebus' ? '#5a7a90' : '#b8bcc0', m === 'ebus' ? '#7aa0c0' : '#d0d4d8'); // roof pod (batteries on the e-bus)
    if (m === 'ebus') sideQuad(cx, cy, a, W, -L / 2, L / 2, 2.4, 3, '#4ad0ff');
  }
  wheels(cx, cy, L);
}

// ---------- from the side, for the depot and the bus panel ----------
const busPicCache = {};
function busPicUrl(m, col) {
  m = BUS_MODELS[m] ? m : 'citybus'; const k = m + '|' + col; if (busPicCache[k]) return busPicCache[k];
  const Wd = m === 'bendy' || m === 'hbendy' || m === 'citybendy' ? 78 : 58, H = 40, y = 36, cv = document.createElement('canvas'); cv.width = Wd; cv.height = H;
  const g = cv.getContext('2d'), R = (x, yy, w, h, c) => { g.fillStyle = c; g.fillRect(x, yy, w, h); };
  const lt = shade(col, 1.25), dk = shade(col, 0.6), glass = '#9cc2de', hi = '#d8ecf8', dglass = '#2e4256', cream = '#eeeee4';
  R(0, y, Wd, 2, '#6a6a6a'); R(0, y, Wd, 1, '#8a8a8a');
  const whl = x => { R(x - 4, y - 8, 8, 8, '#141414'); R(x - 5, y - 7, 10, 6, '#141414'); R(x - 2, y - 6, 4, 4, '#9a9a9a'); R(x - 1, y - 5, 2, 2, '#5a5a5a'); };
  const winRow = (x0, x1, yy, h, c, step = 6) => { for (let x = x0; x + 4 <= x1; x += step) { R(x, yy, 4, h, c); if (c === glass) R(x, yy, 4, 1, hi); } };
  if (m === 'bulldog' || m === 'coach30') {
    if (m === 'coach30') { R(8, y - 27, 30, 1, '#5a5a5a'); for (let q = 9; q < 38; q += 5) R(q, y - 26, 1, 2, '#5a5a5a'); R(12, y - 29, 10, 2, '#8a6a4a'); R(24, y - 28, 8, 1, '#6a5040'); }
    R(4, y - 22, 38, 17, col); R(5, y - 23, 36, 1, col); R(6, y - 24, 32, 1, cream); R(4, y - 22, 38, 1, lt); R(4, y - 11, 38, 2, cream);
    winRow(7, 40, y - 19, 6, glass, 6); R(42, y - 14, 10, 9, col); R(42, y - 14, 10, 1, lt); R(50, y - 13, 2, 6, '#c8c8c8'); R(50, y - 14, 2, 1, '#fff2a0'); R(41, y - 21, 2, 7, glass);
    whl(12); whl(46);
  } else if (m === 'citybus') {
    R(4, y - 24, 48, 9, cream); R(5, y - 25, 46, 1, cream); R(4, y - 15, 48, 9, col); R(4, y - 15, 48, 1, lt);
    winRow(6, 46, y - 22, 6, glass); R(48, y - 23, 4, 9, glass); R(51, y - 9, 2, 2, '#fff2a0'); R(4, y - 8, 49, 2, dk); whl(12); whl(44);
  } else if (m === 'decker') {
    R(4, y - 33, 48, 27, col); R(5, y - 34, 46, 1, col); R(4, y - 33, 48, 1, lt); R(4, y - 21, 48, 2, cream);
    winRow(6, 50, y - 31, 6, glass); winRow(6, 46, y - 18, 6, glass); R(48, y - 18, 4, 8, glass); R(51, y - 9, 2, 2, '#fff2a0'); R(4, y - 8, 49, 2, dk); whl(12); whl(44);
  } else if (m === 'boxliner') {
    R(4, y - 26, 48, 20, col); R(4, y - 27, 48, 1, '#f0f0e8'); R(4, y - 23, 48, 9, '#1e2a34'); for (let x = 10; x < 50; x += 8) R(x, y - 23, 1, 9, col);
    R(4, y - 12, 48, 2, '#f0f0e8'); R(49, y - 23, 3, 13, dglass); R(51, y - 9, 2, 2, '#fff2a0'); R(4, y - 7, 49, 1, dk); whl(12); whl(44);
  } else if (m === 'citybendy') { // two City Bus halves with a bellows between
    const part = x => { R(x, y - 24, 33, 9, cream); R(x + 1, y - 25, 31, 1, cream); R(x, y - 15, 33, 9, col); R(x, y - 15, 33, 1, lt); winRow(x + 2, x + 31, y - 22, 6, glass); R(x, y - 8, 33, 2, dk); };
    part(3); R(36, y - 23, 4, 16, '#1e1e1e'); for (let q = y - 22; q < y - 8; q += 3) R(36, q, 4, 1, '#3a3a3a'); part(40);
    R(70, y - 23, 3, 9, glass); R(71, y - 9, 2, 2, '#fff2a0'); whl(10); whl(30); whl(66);
  } else if (m === 'bendy' || m === 'hbendy') {
    const h2 = m === 'hbendy', part = (x, w) => { R(x, y - 26, w, 20, col); R(x, y - 27, w, 1, '#d8dcdc'); R(x, y - 23, w, 10, dglass); for (let q = x + 7; q < x + w - 2; q += 8) R(q, y - 23, 1, 10, col); R(x, y - 11, w, 1, h2 ? '#2ad0b8' : '#f0f0e8'); if (h2) { R(x + 4, y - 30, w - 8, 3, '#e8eef0'); R(x + 4, y - 30, w - 8, 1, '#ffffff'); for (let q = x + 8; q < x + w - 5; q += 7) R(q, y - 30, 1, 3, '#2ad0b8'); } };
    part(3, 33); R(36, y - 25, 4, 18, '#1e1e1e'); for (let q = y - 24; q < y - 8; q += 3) R(36, q, 4, 1, '#3a3a3a'); part(40, 34);
    if (h2) { const hx = 44; R(hx, y - 21, 1, 5, '#ffffff'); R(hx + 3, y - 21, 1, 5, '#ffffff'); R(hx + 1, y - 19, 2, 1, '#ffffff'); R(hx + 5, y - 17, 2, 1, '#2ad0b8'); } // H2 in the front window
    R(72, y - 24, 2, 14, dglass); R(73, y - 9, 2, 2, '#fff2a0'); whl(10); whl(30); whl(66);
  } else { // low-floor and e-bus
    R(3, y - 27, 50, 21, col); R(3, y - 28, 50, 1, '#d8dcdc'); R(4, y - 24, 47, 15, dglass); for (let x = 11; x < 50; x += 8) R(x, y - 24, 1, 15, col);
    R(50, y - 26, 3, 18, dglass); R(51, y - 8, 2, 1, '#e8f4ff');
    if (m === 'hbus') { R(10, y - 31, 32, 3, '#e8eef0'); R(10, y - 31, 32, 1, '#ffffff'); for (let q = 14; q < 40; q += 7) R(q, y - 31, 1, 3, '#2ad0b8'); R(3, y - 8, 50, 1, '#2ad0b8'); R(6, y - 21, 1, 3, '#ffffff'); R(8, y - 21, 1, 3, '#ffffff'); R(7, y - 20, 1, 1, '#ffffff'); R(10, y - 19, 2, 1, '#2ad0b8'); } // H2 on the side
    else R(14, y - 31, 22, 3, m === 'ebus' ? '#5a7a90' : '#b8bcc0');
    if (m === 'hbus') {} else if (m === 'ebus') { R(3, y - 8, 50, 1, '#4ad0ff'); R(8, y - 21, 2, 2, '#4ad0ff'); R(7, y - 19, 2, 2, '#4ad0ff'); } else R(3, y - 8, 50, 1, dk);
    whl(12); whl(44);
  }
  return (busPicCache[k] = { u: cv.toDataURL(), w: Wd });
}
const busPic = (m, col) => { const p = busPicUrl(m, col || VT.buss.col); return '<div class="trainpic"><img src="' + p.u + '" alt="" style="width:100%;max-width:' + p.w * 3 + 'px"></div>'; };
