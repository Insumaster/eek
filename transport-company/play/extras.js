'use strict';
// ===================== Small helpers: overview map, buy another, stuck vehicles, first-time guide =====================

// ---------- 🗺️ an overview map of the whole island at the top of the island page – tap it to go there ----------
function miniMapUrl() {
  const S = N, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  for (let i = 0; i < N * N; i++) {
    const o = occ[i]; let c = G.terrain[i] === 1 ? [47, 98, 168] : G.terrain[i] === 2 ? [58, 106, 42] : [86, 140, 62];
    if (G.road[i]) c = [150, 150, 150];
    if (G.rail[i]) c = [120, 80, 48];
    if (o && o.k === 'h') c = [214, 170, 120];
    if (o && o.k === 'i') c = [232, 168, 32];
    if (o && (o.k === 's' || o.k === 'd')) c = [240, 220, 90];
    if (G.land && !owned(i)) c = c.map(v => v * 0.5);
    const x = i % N, y = (i / N) | 0, j = (y * S + x) * 4;
    d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (G.land) { g.strokeStyle = 'rgba(255,214,77,.35)'; g.lineWidth = 1; for (let k = 1; k < PLOTS; k++) { g.beginPath(); g.moveTo(k * PLOT, 0); g.lineTo(k * PLOT, S); g.moveTo(0, k * PLOT); g.lineTo(S, k * PLOT); g.stroke(); } }
  // where you are looking now
  const c = s2t(vw / 2, vh / 2); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(c.x - 12, c.y - 12, 24, 24);
  return cv.toDataURL();
}
// the map is put on the island page; a tap on it moves the view there
const miniOpenLand = openLand;
openLand = function (focus) {
  miniOpenLand(focus);
  const top = pageStack[pageStack.length - 1]; if (!top || top._mini) return;
  const base = top.render; top._mini = true;
  top.render = () => { const r = base(); if (r) r.html = `<div class="row muted" style="font-size:12px">Tap the map to go there.</div><img id="miniMap" src="${miniMapUrl()}" style="width:100%;max-width:340px;display:block;margin:4px auto;image-rendering:pixelated;border-radius:6px;border:2px solid #3a5a44" alt="">` + r.html; return r; };
  drawPage();
};
el('pgList').addEventListener('click', e => {
  if (e.target.id !== 'miniMap') return;
  const r = e.target.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
  closePageAll(); centerOn(Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(N - 1, y)));
});

// ---------- ➕ buy another vehicle just like this one, on the same route ----------
function buyAnother(v) {
  const dep = typeof nearestDepot === 'function' ? nearestDepot(v) : null;
  if (!dep) return toast(v.type === 'tag' ? 'Build a train depot 🔧 first' : 'Build a depot of the right kind first', 3000);
  const stops = v.orders.map(stById); if (stops.some(s => !s) || stops.length < 2) return toast('Its route has a stop that is gone – change the route first');
  const n0 = G.vehicles.length;
  buyTrainAt({ depot: dep, type: v.type, cargo: v.cargo, wagons: v.wagons, model: v.model, cab: v.cab, bus: v.bus, tram: v.tram }, stops);
  if (G.vehicles.length > n0) { const w = G.vehicles[G.vehicles.length - 1]; w.full = v.full; }
}

// ---------- ⚠️ a vehicle that has not moved for a month ----------
const stuckMonthly = monthly;
monthly = function () {
  const r = stuckMonthly();
  const stuck = [];
  for (const v of G.vehicles) {
    if (v.own) continue;
    const key = Math.round(v.px * 10) + ',' + Math.round(v.py * 10);
    const still = v.state === 'moving' && key === v._lastKey && !(v.broken > G.day) && v.redSince == null;
    v._lastKey = key; v._still = still ? (v._still || 0) + 1 : 0;
    if (v._still === 1) stuck.push(v);
  }
  if (stuck.length) toast(`⚠️ ${stuck.slice(0, 3).map(v => esc(v.name) + (v.status ? ' (' + esc(v.status) + ')' : '')).join(', ')}${stuck.length > 3 ? ' and ' + (stuck.length - 3) + ' more' : ''} ${stuck.length === 1 ? 'has' : 'have'} not moved for a month – tap ${stuck.length === 1 ? 'it' : 'them'} in 🏢 → Vehicles`, 6000);
  return r;
};

// ---------- 🧭 a short guide for a new company: the first bus line, step by step ----------
const FIRST_GUIDE = [
  { t: '🚏 Build a bus stop in a town: 🚚 Road → Stops → Bus stop, then tap a road in the town', done: () => G.stations.filter(s => s.net === 'road' && !s.own).length >= 1 },
  { t: '🚏 Build a second bus stop – in another town, or far across the same town', done: () => G.stations.filter(s => s.net === 'road' && !s.own).length >= 2 },
  { t: '🏢 Build a bus depot next to a road: 🚚 Road → Depots → Bus depot', done: () => G.depots.some(d => d.net === 'road' && d.kind !== 'truck') },
  { t: '🚌 Tap the bus depot, pick a bus and tap your two stops. Make sure a road joins them', done: () => G.vehicles.some(v => v.type === 'buss' && !v.own) },
  { t: '🎉 Your first bus line runs! Now a train for longer trips: 🚂 Trains → Stations, and build a station in two towns far apart', done: () => G.stations.filter(s => s.net === 'rail' && !s.own).length >= 2 },
  { t: '🛤️ Lay track between the two stations (🚂 Trains → Track, drag), then build a train depot on it: 🚂 Trains → Depots → Depot', done: () => G.depots.some(d => d.net === 'rail') },
  { t: '🚂 Tap the train depot, buy a train and tap your two stations', done: () => G.vehicles.some(v => v.type === 'tag' && !v.own) },
  { t: '🎉 Your first train runs! Tip: tap a station to see its ⭐ rating – come often and it brings more. Tap ✕ to close', done: () => false },
];
const guideBox = document.createElement('div'); guideBox.id = 'guide';
guideBox.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 64px);z-index:6;background:rgba(20,30,24,.94);border:2px solid #f2c230;border-radius:8px;padding:8px 36px 8px 10px;font-size:14px;color:#fff;max-width:520px;margin:0 auto';
guideBox.innerHTML = '<div id="guideTxt"></div><button id="guideX" style="position:absolute;right:4px;top:4px;min-width:30px;min-height:30px;padding:0">✕</button>';
guideBox.style.display = 'none'; document.body.appendChild(guideBox);
el('guideX').onclick = () => { if (G && G.guide) G.guide.off = true; guideBox.style.display = 'none'; };
function guideCheck() {
  const Gd = G && G.guide; if (!Gd || Gd.off || !inGame) { guideBox.style.display = 'none'; return; }
  while (Gd.step < FIRST_GUIDE.length - 1 && FIRST_GUIDE[Gd.step].done()) Gd.step++;
  el('guideTxt').textContent = `${Gd.step + 1}/${FIRST_GUIDE.length} · ${FIRST_GUIDE[Gd.step].t}`;
  guideBox.style.display = !el('pg').classList.contains('hide') || !el('title').classList.contains('hide') ? 'none' : 'block';
}
setInterval(guideCheck, 1500);
// a new company gets the guide (not test games or old saves)
const guideShowHelp = showHelp;
showHelp = function () { if (G && !G.vehicles.length && !G.guide && SLOT !== 'T') G.guide = { step: 0 }; return guideShowHelp(); };

// ---------- ‹ › pick a vehicle with arrows, and a drop-down list for what it carries ----------
function pickArrows(act, list, cur, label) {
  if (!list.length) return '';
  const k = Math.max(0, list.indexOf(cur)), prev = list[(k - 1 + list.length) % list.length], next = list[(k + 1) % list.length];
  return `<div class="pickrow"><button class="chip pickbtn" data-a="${act}" data-v="${prev}" ${list.length < 2 ? 'disabled' : ''}>‹</button><div class="pickname"><b>${label(list[k])}</b><small>${t('{n} of {m}', { n: k + 1, m: list.length })}</small></div><button class="chip pickbtn" data-a="${act}" data-v="${next}" ${list.length < 2 ? 'disabled' : ''}>›</button></div>`;
}
function pickSelect(act, list, cur, label) {
  return `<select class="picksel" data-s="${act}">${list.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label(v)}</option>`).join('')}</select>`;
}
panelEl.addEventListener('change', e => { const s = e.target.closest && e.target.closest('select[data-s]'); if (!s) return; const f = panelEl._h && panelEl._h[s.dataset.s]; if (f) { f(s.value); refreshPanel(); } });
(function pickStyle() {
  const s = document.createElement('style');
  s.textContent = `.pickrow{display:flex;align-items:center;gap:6px;margin:6px 0}.pickrow .pickbtn{min-width:48px;min-height:46px;font-size:24px;font-weight:700}
  .pickname{flex:1;text-align:center;display:flex;flex-direction:column;gap:1px}.pickname b{font-size:16px}.pickname small{font-size:11px;opacity:.7}
  .picksel{font:inherit;font-size:15px;padding:8px 10px;border-radius:8px;background:#22382c;color:#fff;border:2px solid #4a6a54;min-width:170px}`;
  document.head.appendChild(s);
})();
