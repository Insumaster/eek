'use strict';
// ===================== 📖 vehicle history: Wikipedia texts and the 🏛️ fleet history =====================
// ---------- 📖 a little history for each vehicle, with a link to the English Wikipedia ----------
// The vehicles in the game are our own designs; the text tells about the real kind of vehicle of that time, and
// the link goes to the Wikipedia article on that kind (not on any one real model).
const WIKI = {
  steam: ['Steam_locomotive', 'Steam engines pulled almost every train until the 1950s – coal and water in, smoke and steam out.'],
  diesel: ['Diesel_locomotive', 'From the 1950s diesel engines took over from steam: they needed less care and ran longer without a stop.'],
  electric: ['Electric_locomotive', 'Electric engines take their power from wires over the track – strong, quiet and cheap to run.'],
  hydrogen: ['Hydrail', 'Hydrogen trains make their own electricity on board in fuel cells, so they need no wires – only water comes out.'],
  railcar: ['Multiple_unit', 'Railcars and train sets have their engines under the floor or in the cars, so no locomotive is needed.'],
  streamliner: ['Streamliner', 'In the 1930s fast trains got smooth, rounded shapes – streamliners – to cut through the air.'],
  highspeed: ['High-speed_rail', 'High-speed trains run at 200 km/h and more on long, gentle lines.'],
  metro: ['Rapid_transit', 'A metro runs in its own tunnels, so it never waits in traffic – it carries very many people through a big city.'],
  maglev: ['Maglev', 'A maglev floats on magnets above its guideway – no wheels touch, so it can go very fast.'],
  bus: ['Bus', 'Buses carry people from stop to stop through towns and between them.'],
  coach: ['Coach_(bus)', 'The first motor coaches of the 1930s often had a bonnet in front, like a lorry.'],
  bendy: ['Articulated_bus', 'A bendy bus has two parts joined by a bellows, so a long bus can still turn in town streets.'],
  decker: ['Double-decker_bus', 'Double-deckers carry twice as many people on the same piece of road.'],
  ebus: ['Electric_bus', 'Electric buses run on batteries – quiet and clean in the town centre.'],
  hbus: ['Fuel_cell_bus', 'Fuel cell buses make electricity from hydrogen on board.'],
  truck: ['Truck', 'Trucks take freight from door to door – to places trains do not go.'],
  roadtrain: ['Road_train', 'A road train is a truck with one or more trailers – much more cargo for one driver.'],
  etruck: ['Electric_truck', 'Electric trucks are cheap to run and quiet, but need to charge between trips.'],
  tram: ['Tram', 'Trams run on rails in the streets. Many towns had them early on – and many built new ones from the 1990s.'],
  ship: ['Cargo_ship', 'Cargo ships carry heavy freight along the coasts and across the sea.'],
  steamship: ['Steamship', 'Steamships burned coal in boilers – the first big ships that did not need the wind.'],
  container: ['Container_ship', 'From the 1970s more and more freight went in standard containers, loaded by crane in minutes.'],
  bulk: ['Bulk_carrier', 'Bulk carriers take coal, grain and ore loose in big holds.'],
  barge: ['Barge', 'Barges are flat boats for canals and rivers – slow, but they carry a lot.'],
  tug: ['Pusher_(boat)', 'A tug or pusher boat moves a row of barges tied together.'],
  ferry: ['Ferry', 'Ferries take people – and often cars – across the water on a fixed line.'],
  cruise: ['Cruise_ship', 'Cruise ships are floating hotels: the trip itself is the holiday.'],
  hydrofoil: ['Hydrofoil', 'A hydrofoil lifts its hull out of the water on wings under it, and skims along fast.'],
  plane: ['Airliner', 'Airliners fly passengers and light freight between airports.'],
  propliner: ['Propeller_(aeronautics)', 'Early airliners had propellers driven by piston engines.'],
  regional: ['Regional_jet', 'Regional jets are small jet airliners for short and medium trips.'],
  jet: ['Jet_airliner', 'Jet airliners from the 1960s flew higher, faster and further than any plane before.'],
};
function wikiKey(kind, id) {
  if (kind === 'loco') { const L = LOCOS[id] || {}; if (id === 'streamliner') return 'streamliner'; if (L.kmh >= 180) return 'highspeed'; if (L.set) return 'railcar'; return WIKI[L.kind] ? L.kind : 'diesel'; }
  if (kind === 'bus') return id === 'coach30' ? 'coach' : /bendy/.test(id || '') ? 'bendy' : id === 'decker' ? 'decker' : id === 'ebus' ? 'ebus' : /^h/.test(id || '') ? 'hbus' : 'bus';
  if (kind === 'truck' || kind === 'roadtrain') { const C = (typeof TRUCK_CABS !== 'undefined' && TRUCK_CABS[id]) || {}; return C.electric ? 'etruck' : kind; }
  if (kind === 'ship') return { steamer: 'steamship', container: 'container', bulk: 'bulk', barge: 'barge', tug: 'tug', ferry: 'ferry', carferry: 'ferry', eferry: 'ferry', sightsee: 'ferry', cruise: 'cruise', hydrofoil: 'hydrofoil' }[id] || 'ship';
  if (kind === 'plane') return id === 'propliner' ? 'propliner' : id === 'regional' ? 'regional' : 'plane';
  return kind;
}
function vehInfo(kind, id) {
  const W = WIKI[wikiKey(kind, id)]; if (!W) return '';
  return `<div class="row muted" style="font-size:13px;font-style:italic;margin-top:4px">${W[1]}</div><div class="row"><a href="#" onclick="openWiki('${W[0]}');return false" style="color:#7ab8ff">📖 Read about it on Wikipedia</a></div>`;
}
function openWiki(slug) {
  const url = 'https://en.wikipedia.org/wiki/' + slug;
  try { if (window.AndroidApp && window.AndroidApp.openUrl) return window.AndroidApp.openUrl(url); } catch (e) { }
  window.open(url, '_blank', 'noopener');
}

// ---------- 🏛️ the fleet's history: every model you have had, how many, when, and what they earned ----------
for (const k of ['fleetHist']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);
const fleetHist = () => G.fleetHist || (G.fleetHist = {});
// what a vehicle is: its kind and model, a name, and how it is found on Wikipedia
function vehModel(v) {
  if (v.type === 'tag') { const m = v.model || 'ranger'; return { k: 'tag:' + m, n: (LOCOS[m] || {}).n || m, i: '🚂', wk: ['loco', m], yrs: LOCOS[m] }; }
  if (v.type === 'buss') { const m = typeof busOf === 'function' ? busOf(v) : v.bus; return { k: 'buss:' + m, n: BUS_MODELS[m].n, i: '🚌', wk: ['bus', m], yrs: BUS_MODELS[m] }; }
  if (v.type === 'sparv') { const m = tramOf(v); return { k: 'sparv:' + m, n: TRAM_MODELS[m].n + ' tram', i: '🚋', wk: ['tram', m], yrs: TRAM_MODELS[m] }; }
  if (v.type === 'lastbil' || v.type === 'langtradare') { const c = cabOf(v); return { k: v.type + ':' + c, n: (v.type === 'langtradare' ? 'Road train' : 'Truck') + ' · ' + TRUCK_CABS[c].n + ' cab', i: v.type === 'langtradare' ? '🚛' : '🚚', wk: [v.type === 'langtradare' ? 'roadtrain' : 'truck', c], yrs: TRUCK_CABS[c] }; }
  return null;
}
const lineModelOf = L => { const m = lineModelKey(L), M = LINE_MODELS[L.kind][m]; return { k: L.kind + ':' + m, n: M.n, i: LINE[L.kind].i, wk: [L.kind === 'jet' ? 'jet' : L.kind, m], yrs: M }; };
function histNote(mo, v, yr) { const H = fleetHist(); const h = H[mo.k] || (H[mo.k] = { k: mo.k, n: mo.n, i: mo.i, wk: mo.wk, from: mo.yrs ? mo.yrs.from : null, to: mo.yrs ? mo.yrs.to : null, had: 0, gone: 0, profit: 0, first: yr, last: yr }); h.had++; h.last = Math.max(h.last, yr); h.first = Math.min(h.first, yr); v._hk = mo.k; }
function histGone(v, mo) { const h = fleetHist()[v._hk || (mo && mo.k)]; if (!h) return; h.gone++; h.profit += (typeof profitTotal === 'function' ? profitTotal(v) : 0); h.last = curYear(); }
// keep count: new vehicles and new models (a 🔄 replace) are noted, sold ones leave their profit behind
function histScan() {
  if (!G) return; const yr = curYear();
  const all = G.vehicles.filter(v => !v.own).map(v => [v, vehModel(v)]).concat(lines().map(L => [L, lineModelOf(L)])).concat(G.mag ? G.mag.tr.map(t => [t, { k: 'mag:arrowhead', n: 'Arrowhead maglev', i: '🚝', wk: ['maglev'], yrs: { from: 2010, to: 9999 } }]) : []).concat(G.metro ? G.metro.tr.map(q => [q, { k: 'metro:' + q.model, n: metroOf(q).n + ' metro', i: '🚇', wk: ['metro'], yrs: metroOf(q) }]) : []);
  for (const [v, mo] of all) { if (!mo) continue; if (!v._hk) histNote(mo, v, yr); else if (v._hk !== mo.k) { histGone(v); histNote(mo, v, yr); } }
}
const histSell = sellVehicle;
sellVehicle = function (v) { histScan(); histGone(v); return histSell(v); };
const histMonthly = monthly;
monthly = function () { const r = histMonthly(); try { histScan(); } catch (e) { } return r; };
// the picture of a model, as in the depot when you buy it (trains with as many wagons as they can pull)
function histPic(k) {
  const [t, m] = k.split(':');
  try {
    if (t === 'tag') { const L = LOCOS[m]; return L ? trainPic(m, L.set && !L.flex ? 0 : maxWagonsOf(m), 'pass') : ''; }
    if (t === 'buss') return busPic(m);
    if (t === 'lastbil' || t === 'langtradare') return truckPic(t, 'varor', null, m);
    if (t === 'sparv') return tramPic(m);
    if (t === 'mag') return magPic();
    if ((t === 'ship' || t === 'plane' || t === 'jet') && typeof linePic === 'function') return linePic(t, m);
  } catch (e) { }
  return '';
}
function historyHtml() {
  histScan();
  const H = Object.values(fleetHist()), now = {};
  const live = G.vehicles.filter(v => !v.own).concat(lines()).concat(G.mag ? G.mag.tr : [], G.metro ? G.metro.tr : []);
  for (const v of live) if (v._hk) { now[v._hk] = now[v._hk] || { n: 0, p: 0 }; now[v._hk].n++; now[v._hk].p += (typeof profitTotal === 'function' ? profitTotal(v) : 0); }
  H.sort((a, b) => a.first - b.first || (a.from || 0) - (b.from || 0));
  if (!H.length) return '<div class="box"><p class="mut">Your company has no history yet – buy your first vehicles.</p></div>';
  const tot = H.reduce((a, h) => a + h.had, 0);
  return `<div class="box"><h4>🏛️ Every model you have had: ${H.length}</h4><p class="mut">${tot} vehicles bought in all. Sold and replaced ones are remembered here with what they earned.</p></div>` +
    H.map(h => { const n = now[h.k] || { n: 0, p: 0 }, earned = h.profit + n.p, W = WIKI[wikiKey(...h.wk)];
      return `<div class="box"><b>${h.i} ${esc(h.n)}</b>${h.from ? ` <small class="mut">built ${h.from}${h.to < 9999 ? '–' + h.to : ' and on'}</small>` : ''}${histPic(h.k)}
      <div class="row" style="margin:3px 0">Had <b>${h.had}</b>${n.n ? ` · <b>${n.n}</b> running now` : ' · none left'} · with you ${h.first}${h.last > h.first ? '–' + h.last : ''}</div>
      <div class="row">Earned in all: <b class="${earned >= 0 ? 'pos' : 'neg'}">${fmt(Math.round(earned))}</b>${h.had ? ` · ${fmt(Math.round(earned / h.had))} each` : ''}</div>
      ${W ? `<div class="row"><a href="#" onclick="openWiki('${W[0]}');return false" style="color:#7ab8ff">📖 Read about it on Wikipedia</a></div>` : ''}</div>`; }).join('');
}

// ---------- the Rail Bus has a page of its own ----------
WIKI.railbus = ['Railbus', 'A railbus is a light passenger railcar built much like a bus – cheap to buy and run on quiet branch lines.'];
const wikiKeyRailbus = wikiKey;
wikiKey = function (kind, id) { return kind === 'loco' && id === 'railbus' ? 'railbus' : wikiKeyRailbus(kind, id); };

// ---------- 🚂 the facts of an engine, shown when you buy a train ----------
function locoFacts(m) {
  const L = LOCOS[m]; if (!L) return '';
  const kind = { steam: '💨 Steam', diesel: '🛢️ Diesel', electric: '⚡ Electric – needs wires over the track', hydrogen: '💧 Hydrogen' }[L.kind] || L.kind;
  const mx = maxWagonsOf(m), row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const pulls = L.flex ? `${L.set} to ${mx} cars · ${L.seatsPer} seats each` : L.set ? `${L.set} car${L.set > 1 ? 's' : ''} · ${L.seats} seats` : `up to ${mx} wagon${mx === 1 ? '' : 's'} · ${VT.tag.cap} t or seats each`;
  const run = L.flex ? `${fmt(L.run)}/yr + ${fmt(L.carRun)} per extra car` : L.set ? `${fmt(L.run)}/yr` : `${fmt(L.run)}/yr + ${fmt(VT.tag.wagonRun)} per wagon`;
  return `<table class="fintab" style="margin-top:4px">${row('Type', kind)}${row('Power', `${L.hp.toLocaleString('en-US')} hp (${Math.round(L.hp * 0.746)} kW)`)}${row('Top speed', `${L.kmh} km/h · ${Math.round(L.kmh / 40 * 10) / 10} tiles a day`)}${row('Pulls', pulls)}${row('Engine price', fmt(L.price))}${row('Running cost', run)}${row('Built', L.from + (L.to < 9999 ? '–' + L.to : ' and on'))}</table>`;
}
