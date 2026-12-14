'use strict';
// ===================== The island: up to 9 maps =====================
// The game world is an island of 3 x 3 maps. You start on the Heartland in the middle; the others lie round
// it along the coast. When every industry on a map is connected (a vehicle picks up or delivers there), you
// may open one new map next to a map you already have. Money, the date and the company are shared.
// Only the map you look at runs in full. The others keep earning what they earned on average, but their
// vehicles and towns wait until you come back.

const MAP_NAMES = ['North-West Coast', 'North Coast', 'North-East Coast', 'West Coast', 'Heartland', 'East Coast', 'South-West Coast', 'South Coast', 'South-East Coast'];
const SHARED_KEYS = ['company', 'money', 'loan', 'day', 'nextId', 'vcount', 'incomeYear', 'costYear', 'lastIncome', 'lastCost', 'world', 'railV'];
let REGION_COAST = null; // while a new map is made: which of its sides face the sea

const mapXY = k => [k % 3, (k / 3) | 0];
const mapNeighbours = k => { const [x, y] = mapXY(k); return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && a < 3 && b >= 0 && b < 3).map(([a, b]) => b * 3 + a); };
const coastOf = k => { const [x, y] = mapXY(k); return { n: y === 0, s: y === 2, w: x === 0, e: x === 2 }; };
// Sea along the outer sides of an outer map: a wavy coast 4–10 tiles deep.
function seaAt(x, y, h) {
  const c = REGION_COAST; if (!c) return false;
  const band = 4 + h * 7 + Math.sin((x + y) * 0.35) * 1.5;
  return (c.n && y < band) || (c.s && N - 1 - y < band) || (c.w && x < band) || (c.e && N - 1 - x < band);
}
// Town names already used anywhere on the island, so every map gets new ones.
let REGION_W = null; // the island while a new map is made
function worldNames() {
  const W = REGION_W; if (!W) return [];
  const out = []; for (const m of W.maps) if (m) for (const t of m.towns) out.push(t.name);
  return out;
}
function worldInit() {
  if (G.land && !G.world) return { active: 4, open: Array(9).fill(true), done: Array(9).fill(true), rate: Array(9).fill(0), maps: Array(9).fill(null), paidFree: Array(9).fill(true) }; // the one big island has no separate maps
  if (!G.world) G.world = { active: 4, open: [false, false, false, false, true, false, false, false, false], done: Array(9).fill(false), rate: Array(9).fill(0), maps: Array(9).fill(null) };
  if (!G.world.paidFree) G.world.paidFree = G.world.open.map((o, k) => o && k !== 4); // opened before the full island was sold
  return G.world;
}
const perMapKeys = () => Object.keys(G).filter(k => !SHARED_KEYS.includes(k));
function takeMap() { const m = {}; for (const k of perMapKeys()) m[k] = G[k]; return m; }
// What a map earns a day on average: last year's result, or this year's so far.
function mapRate(vs) {
  let r = 0; const into = Math.max(30, G.day % 360);
  for (const v of vs) r += v.profitLast ? v.profitLast / 360 : (v.profitThis || 0) / into;
  return r;
}
// Is every industry on this map served? (some vehicle picks up its product or brings what it takes)
function industryStats(m) {
  let ok = 0;
  let all = 0;
  for (const d of m.inds) {
    const D = IND[d.type]; if (D.hub) continue; // harbours and airports are yours, not industries to connect
    all++;
    const served = m.stations.some(st => (st.inds || []).includes(d.id) && m.vehicles.some(v => v.orders.includes(st.id) && (prodsOf(D).includes(v.cargo) || D.acc.includes(v.cargo))));
    if (served) ok++;
  }
  return { ok, all };
}
const mapKeys = W => W.done.filter(Boolean).length - (W.open.filter(Boolean).length - 1); // maps you may still open
const canOpen = (W, k) => !W.open[k] && mapKeys(W) > 0 && mapNeighbours(k).some(n => W.open[n]);

function leaveMap() {
  while (moveQueue.length) autoPlaceMove();
  endPick(); closePanel(); hideUndo();
  selVeh = null; selSt = null; follow = null; stationDraft = null; tunnelA = null; connectA = null; routeDraft = null;
}
// Go to map k: the map you leave is packed away, the other one is unpacked (or made, the first time).
function switchMap(k) {
  const W = worldInit(); if (k === W.active) return;
  leaveMap();
  W.rate[W.active] = mapRate(G.vehicles);
  W.maps[W.active] = takeMap();
  const shared = {}; for (const key of SHARED_KEYS) shared[key] = G[key];
  if (W.maps[k]) {
    const m = W.maps[k]; W.maps[k] = null;
    for (const v of m.vehicles) { v.fresh = true; if (v.state === 'moving') { v.path = null; v.pts = null; } }
    G = Object.assign({}, m, shared); if (G.terrain.length !== N * N) growMap(k); afterLoad();
  } else {
    REGION_COAST = coastOf(k); REGION_W = W; REGION_K = k; newGame(shared.company); REGION_COAST = null; REGION_W = null; REGION_K = null;
    Object.assign(G, shared);
  }
  W.active = k; W.rate[k] = 0;
  const big = G.towns.reduce((a, b) => (a && townPop(a) >= townPop(b) ? a : b), null);
  if (big) centerOn(big.x, big.y);
  updateTop(); save(true);
  toast('🗺️ ' + MAP_NAMES[k]);
}
// Once a month: is this map now fully connected? Then a new map may be opened.
function checkMapDone() {
  const W = worldInit(), k = W.active; if (W.done[k]) return;
  const s = industryStats(G); if (!s.all || s.ok < s.all) return;
  W.done[k] = true;
  if (W.open.filter(Boolean).length < 9) toast(hasFull() ? `🗺️ All industries on the ${MAP_NAMES[k]} are connected – you can open a new map! (tap 🗺️ next to the money)` : `🗺️ All industries on the ${MAP_NAMES[k]} are connected! Unlock the full island to go on to the next map (tap 🗺️ next to the money)`, 6000);
}
const tickWorld = tick;
tick = function (dt) {
  const m0 = Math.floor(G.day / 30);
  tickWorld(dt);
  const W = G.world;
  if (W) for (let k = 0; k < 9; k++) if (k !== W.active && W.open[k] && W.rate[k]) { const a = W.rate[k] * dt; G.money += a; if (a > 0) G.incomeYear += a; else G.costYear -= a; yrData().maps += a; }
  if (Math.floor(G.day / 30) !== m0) checkMapDone();
};
const afterLoadWorld = afterLoad;
afterLoad = function () { const r = afterLoadWorld(); if (G) worldInit(); return r; };

// ---------- saving: the maps you are not on are packed like the main one ----------
function packMap(m) {
  if (!m) return null;
  return Object.assign({}, m, {
    terrain: Array.from(m.terrain).join(''), road: Array.from(m.road).join(''), rail: Array.from(m.rail, v => String.fromCharCode(48 + v)).join(''),
    sqIndex: null, diag: null, _closed: null,
    stations: m.stations.map(s => Object.assign({}, s, { want: null })),
    vehicles: m.vehicles.map(v => Object.assign({}, v, { path: null, pts: null, trail: v.type === 'tag' ? (v.trail || []).slice(-60) : [] })),
  });
}
function unpackMap(m) {
  if (!m) return null;
  const dec = s => Uint8Array.from(s, ch => +ch);
  m.terrain = dec(m.terrain); m.road = dec(m.road); m.rail = Uint8Array.from(m.rail, ch => ch.charCodeAt(0) - 48);
  for (const s of m.stations) s.want = new Set();
  for (const v of m.vehicles) { v.fresh = true; if (v.state === 'moving') v.path = null; }
  return m;
}
const packWorld = W => W && Object.assign({}, W, { maps: W.maps.map(packMap) });
function unpackWorld(W) { if (W) W.maps = W.maps.map(unpackMap); return W; }

// ---------- 🏝️ The full island: the Heartland is free, the other 8 maps are one purchase ----------
// The purchase itself is made by the Android app through Google Play (window.AndroidApp.buyFull). The app
// tells the game with window.onFullIsland(true) – after a purchase, and when it restores one at start.
// A build without Google Play payments (the browser, test builds) has the whole island open.
const FULL_KEY = 'ptc_full_island';
const storeReady = () => !!(window.AndroidApp && typeof window.AndroidApp.buyFull === 'function');
function hasFull() { if (!storeReady()) return true; try { return localStorage.getItem(FULL_KEY) === '1'; } catch (e) { return false; } }
const fullPrice = () => { try { return storeReady() && window.AndroidApp.fullPrice ? window.AndroidApp.fullPrice() : ''; } catch (e) { return ''; } };
window.onFullIsland = ok => {
  if (!ok) return;
  try { localStorage.setItem(FULL_KEY, '1'); } catch (e) { }
  toast('🏝️ Thank you! The whole island is open', 4000);
  if (G && G.world) openIsland();
};
// A map you may go to without the full island: the Heartland, and maps opened before payments came in.
const mapFree = (W, k) => k === 4 || (W.open[k] && W.paidFree && W.paidFree[k]);
function openFullIsland() {
  const price = fullPrice();
  openPanel(() => ({
    html: `<h3>🏝️ The full island</h3>
    <div class="row">The Heartland is yours to play for free. Unlock the other <b>8 maps</b> of the island once, and keep them for good:</div>
    <div class="row">🗺️ 8 coast maps, each with its own towns and mix of industries</div>
    <div class="row">⛏️ Iron and steel, 🛢️ oil and fuel, 📜 paper and print, 🍎🐖 farms – chains that run between the maps</div>
    <div class="row">⚓ Ship lines and ✈️ flights from map to map</div>
    <div class="row muted">One payment, no ads, no subscription. Your games and saves stay as they are.</div>
    <button class="big" data-a="buy">Unlock the full island${price ? ' – ' + esc(price) : ''}</button>
    <div class="row grid"><button class="chip" data-a="restore">↺ Restore purchase</button></div>`,
    h: {
      buy: () => { try { window.AndroidApp.buyFull(); } catch (e) { toast('The shop could not be opened'); } },
      restore: () => { try { window.AndroidApp.restoreFull && window.AndroidApp.restoreFull(); toast('Checking your purchases…'); } catch (e) { toast('The shop could not be opened'); } },
    },
  }), true);
}

// ---------- the island overview ----------
function mapThumb(m, k) {
  const c = document.createElement('canvas'); c.width = N; c.height = N; const g = c.getContext('2d');
  if (!m) { // not made yet: only the sea round the coast is known
    g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, N, N);
    const C = coastOf(k); g.fillStyle = '#2d5a86';
    if (C.n) g.fillRect(0, 0, N, 8); if (C.s) g.fillRect(0, N - 8, N, 8); if (C.w) g.fillRect(0, 0, 8, N); if (C.e) g.fillRect(N - 8, 0, 8, N);
    return c.toDataURL();
  }
  const img = g.createImageData(N, N), put = (i, r, gg, b) => { img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; };
  const houses = new Set(); for (const t of m.towns) for (const h of t.houses) houses.add(h);
  for (let i = 0; i < N * N; i++) {
    const t = m.terrain[i];
    if (houses.has(i)) put(i, 214, 170, 120); else if (m.rail[i]) put(i, 120, 80, 50); else if (m.road[i]) put(i, 90, 90, 92);
    else if (t === 1) put(i, 45, 90, 134); else if (t === 2) put(i, 52, 110, 44); else put(i, 92, 150, 60);
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#e8d04a'; for (const d of m.inds) g.fillRect(d.x, d.y, 2, 2);
  return c.toDataURL();
}
function openIsland() {
  const W = worldInit();
  openPage('🗺️ The island', () => {
    const keys = mapKeys(W), cur = W.active;
    const cell = k => {
      const open = W.open[k], here = k === cur, m = here ? G : W.maps[k], can = canOpen(W, k);
      const st = m ? industryStats(m) : null, rate = Math.round(W.rate[k] * 360);
      const paid = hasFull() || mapFree(W, k);
      const line = here ? '📍 You are here' : !paid ? '🏝️ Full island' : open ? (rate ? `≈ ${fmt(rate)}/yr while away` : 'Open') : can ? '🔓 Tap to open' : '🔒 Locked';
      return `<button class="isl ${here ? 'here' : ''} ${open && paid ? '' : 'locked'}" data-a="go" data-v="${k}" ${open || can || !paid ? '' : 'disabled'}>
        <img src="${mapThumb(m, k)}" alt=""><b>${MAP_NAMES[k]}</b><small>${line}${st ? `<br>🏭 ${st.ok}/${st.all} connected` : ''}</small></button>`;
    };
    return {
      html: `<div class="isl-grid">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(cell).join('')}</div>
      <div class="row muted">Connect every industry on a map (a train, bus or truck picks up or delivers there) to open a new map next to it. ${keys > 0 ? `<b class="acc">You can open ${keys} new map${keys > 1 ? 's' : ''} now.</b>` : ''}</div>
      ${hasFull() ? '' : `<button class="big" data-a="full">🏝️ Unlock the full island${fullPrice() ? ' – ' + esc(fullPrice()) : ''}</button>`}
      <div class="row muted">Only the map you are on runs in full. The others keep earning about what they earned before, while their vehicles and towns wait for you.</div>`,
      h: {
        full: () => { closePageAll(); openFullIsland(); },
        go: v => {
          const k = +v; if (k === W.active) return closePageAll();
          if (!hasFull() && !mapFree(W, k)) { closePageAll(); return openFullIsland(); } // the other maps come with the full island
          if (!W.open[k]) { if (!canOpen(W, k)) return toast('🔒 Connect all industries on a map first'); W.open[k] = true; }
          closePageAll(); switchMap(k);
        },
      },
    };
  });
}
document.getElementById('islandBtn').onclick = () => { if (G) openIsland(); }; // 🗺️ next to the money
(function islandStyle() {
  const s = document.createElement('style');
  s.textContent = `.isl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px auto;max-width:340px}
  .isl{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px;border-radius:8px;background:#22382c;border:2px solid #3a5a44;color:#eee;font:inherit;text-align:center}
  .isl img{width:100%;aspect-ratio:1;image-rendering:pixelated;border-radius:4px}
  .isl b{font-size:12px;line-height:1.1}.isl small{font-size:10px;opacity:.85;line-height:1.2}
  .isl.here{border-color:#f2c230}.isl.locked img{filter:grayscale(.7) brightness(.6)}.isl:disabled{opacity:.6}`;
  document.head.appendChild(s);
})();
