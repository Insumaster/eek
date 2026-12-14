'use strict';
// ===================== More industries and cargo =====================
// New chains:
//   ⛏️ Iron Ore Mine → iron ore → ⚙️ Steel Mill → steel → big towns
//   🛢️ Oil Well → crude oil → 🏭 Oil Refinery → fuel → ⛽ Fuel Depot (tanks)
//   🔨 Sawmill → wood chips → 📜 Paper Mill → paper → 📰 Printing Works → newspapers → towns
//   🌾 Farm, 🍎 Apple Orchard, 🐖 Pig Farm → 🍞 Food Factory → food → towns (apples go to towns too)
// Not every map has every part: the island's maps each have their own mix, and ⚓ harbours and ✈️ airports
// carry cargo between them.

Object.assign(CARGO, {
  malm:    { n: 'Iron Ore',    i: '🪨', rate: 2.0, c: '#8a4a3a' },
  stal:    { n: 'Steel',       i: '🔩', rate: 2.8, c: '#7a8a9a' },
  olja:    { n: 'Crude Oil',   i: '🛢️', rate: 2.2, c: '#26221e' },
  bransle: { n: 'Fuel',        i: '⛽', rate: 2.6, c: '#d8a020' },
  flis:    { n: 'Wood Chips',  i: '🍂', rate: 1.8, c: '#c8a060' },
  papper:  { n: 'Paper',       i: '📜', rate: 2.6, c: '#ece6d6' },
  tidning: { n: 'Newspapers',  i: '📰', rate: 3.0, c: '#c8c8c8' },
  apple:   { n: 'Apples',      i: '🍎', rate: 2.2, c: '#c83a2a' },
  gris:    { n: 'Pigs',        i: '🐖', rate: 2.4, c: '#e8a0a0' },
  mat:     { n: 'Food',        i: '🥫', rate: 2.8, c: '#c87a3a' },
});
Object.assign(IND, {
  jarngruva:   { n: 'Iron Ore Mine',   i: '⛏️', prod: 'malm',    acc: [],          col: '#7a4a38' },
  stalverk:    { n: 'Steel Mill',      i: '⚙️', prod: 'stal',    acc: ['malm'],    col: '#5a5650' },
  oljekalla:   { n: 'Oil Well',        i: '🛢️', prod: 'olja',    acc: [],          col: '#b8a070' },
  raffinaderi: { n: 'Oil Refinery',    i: '🏭', prod: 'bransle', acc: ['olja'],    col: '#8c8a80' },
  bransledepa: { n: 'Fuel Depot',      i: '⛽', prod: null,      acc: ['bransle'], col: '#9a968c' },
  pappersbruk: { n: 'Paper Mill',      i: '📜', prod: 'papper',  acc: ['flis'],    col: '#8a8478' },
  tryckeri:    { n: 'Printing Works',  i: '📰', prod: 'tidning', acc: ['papper'],  col: '#9a968e' },
  appel:       { n: 'Apple Orchard',   i: '🍎', prod: 'apple',   acc: [],          col: '#5f8a3a' },
  gris:        { n: 'Pig Farm',        i: '🐖', prod: 'gris',    acc: [],          col: '#7a6448' },
});
IND.sagverk.prod2 = 'flis';                    // the sawmill also makes wood chips for the paper mill
IND.kvarn.prod = 'mat'; IND.kvarn.acc = ['spannmal', 'apple', 'gris']; // the food factory makes food
const FREIGHT = Object.keys(CARGO).filter(c => c !== 'pass');
VT.lastbil.cargos = FREIGHT.slice(); VT.tag.cargos = ['pass', ...FREIGHT]; VT.langtradare.cargos = VT.lastbil.cargos; // road trains carry what trucks carry
const prodsOf = D => [D.prod, D.prod2].filter(Boolean);
// What towns take, and how big a town must be (houses the station reaches).
const TOWN_TAKES = { varor: 4, mat: 2, apple: 2, tidning: 4, stal: 10 };

Object.assign(PAD, { jarngruva: '#6a4234', stalverk: '#5e5a54', oljekalla: '#b8a070', raffinaderi: '#8c8a80', bransledepa: '#9a968c', pappersbruk: '#8a8478', tryckeri: '#9a968e', appel: '#5c8a36', gris: '#7a6448' });
Object.assign(SMOKE, { stalverk: [[-0.68, -0.68, 70], [-0.34, -0.72, 62]], raffinaderi: [[0.62, 0.55, 58]], pappersbruk: [[-0.66, -0.62, 66]] });

// ---------- which industries each map of the island gets (15 each) ----------
const REGION_INDS = [
  ['skog', 'skog', 'skog', 'skog', 'sagverk', 'sagverk', 'pappersbruk', 'pappersbruk', 'gard', 'appel', 'kvarn', 'kolgruva', 'kraftverk', 'skog', 'gard'],                 // North-West: forests and paper
  ['jarngruva', 'jarngruva', 'jarngruva', 'kolgruva', 'kolgruva', 'stalverk', 'kraftverk', 'skog', 'sagverk', 'gard', 'gris', 'kvarn', 'jarngruva', 'kolgruva', 'skog'],    // North: iron, coal and steel
  ['jarngruva', 'jarngruva', 'oljekalla', 'oljekalla', 'kolgruva', 'skog', 'gard', 'gris', 'kvarn', 'jarngruva', 'oljekalla', 'skog', 'sagverk', 'kraftverk', 'gard'],      // North-East: ore and oil, no mill
  ['gard', 'gard', 'gard', 'appel', 'appel', 'appel', 'gris', 'gris', 'gris', 'skog', 'skog', 'sagverk', 'kolgruva', 'kraftverk', 'gard'],                                // West: farms, no food factory
  ['kolgruva', 'kraftverk', 'skog', 'sagverk', 'gard', 'kvarn', 'kolgruva', 'skog', 'gard', 'kraftverk', 'appel', 'gris', 'gard', 'sagverk', 'kvarn'],                     // Heartland: every chain complete
  ['oljekalla', 'oljekalla', 'oljekalla', 'oljekalla', 'raffinaderi', 'raffinaderi', 'bransledepa', 'gard', 'gris', 'kvarn', 'skog', 'sagverk', 'kolgruva', 'kraftverk', 'oljekalla'], // East: oil
  ['pappersbruk', 'pappersbruk', 'tryckeri', 'tryckeri', 'skog', 'skog', 'skog', 'sagverk', 'gard', 'appel', 'kvarn', 'kolgruva', 'kraftverk', 'skog', 'gard'],            // South-West: paper and print
  ['stalverk', 'stalverk', 'kolgruva', 'kolgruva', 'kraftverk', 'jarngruva', 'gard', 'gris', 'kvarn', 'skog', 'sagverk', 'kolgruva', 'gard', 'appel', 'skog'],             // South: steel
  ['bransledepa', 'bransledepa', 'bransledepa', 'raffinaderi', 'oljekalla', 'gard', 'appel', 'kvarn', 'skog', 'sagverk', 'kolgruva', 'kraftverk', 'gard', 'gris', 'oljekalla'], // South-East: fuel
];
let REGION_K = null; // the map being made (set by the island code)
// 5 more for every map on the big 128 x 128 maps – mostly more of what the region is known for
const REGION_EXTRA = [
  ['skog', 'skog', 'sagverk', 'appel', 'gard'],          // North-West
  ['jarngruva', 'jarngruva', 'kolgruva', 'skog', 'gard'], // North
  ['oljekalla', 'jarngruva', 'skog', 'gard', 'gris'],      // North-East
  ['gard', 'appel', 'gris', 'skog', 'gard'],               // West
  ['kolgruva', 'skog', 'skog', 'appel', 'gris'],            // Heartland
  ['oljekalla', 'oljekalla', 'skog', 'gard', 'appel'],     // East
  ['skog', 'skog', 'pappersbruk', 'gard', 'appel'],        // South-West
  ['jarngruva', 'kolgruva', 'skog', 'gard', 'gris'],       // South
  ['oljekalla', 'gard', 'skog', 'gris', 'appel'],          // South-East
];
const regionExtra = () => REGION_EXTRA[REGION_K == null ? 4 : REGION_K];
const regionInds = () => REGION_INDS[REGION_K == null ? 4 : REGION_K];

// Put one more industry of this type on free land (for old games that miss the new ones).
function placeIndustry(type) {
  for (let tries = 0; tries < 600; tries++) {
    const x = RI(2, N - 4), y = RI(2, N - 4); let ok = true;
    for (let dy = 0; dy < 2 && ok; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); if (G.terrain[i] === 1 || occ[i] || G.road[i] || G.rail[i]) { ok = false; break; } }
    if (!ok || G.towns.some(t => Math.hypot(t.x - x, t.y - y) < 7) || G.inds.some(d => Math.hypot(d.x - x, d.y - y) < 5)) continue;
    const near = nearestTown(x, y);
    const d = { id: G.inds.length, type, x, y, name: (near ? near.name + ' ' : '') + IND[type].n, rate: RI(60, 140), stock: 0, mProd: 0, mTrans: 0, mDel: 0, lProd: 0, lTrans: 0, lDel: 0 };
    G.inds.push(d);
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = idx(x + dx, y + dy); occ[i] = { k: 'i', id: d.id }; G.terrain[i] = 0; }
    return d;
  }
  return null;
}
// Old games: the food factory now makes food, and the Heartland gets an apple orchard and a pig farm.
const afterLoadInds = afterLoad;
afterLoad = function () {
  for (const v of G.vehicles) if (v.cargo === 'varor' && v.orders.some(id => { const s = stById(id); return s && s.inds.some(i => G.inds[i] && G.inds[i].type === 'kvarn') && !s.inds.some(i => G.inds[i] && G.inds[i].type === 'sagverk'); })) v.cargo = 'mat';
  const r = afterLoadInds();
  const heart = !G.world || G.world.active === 4;
  if (heart && G.inds.length && !G.inds.some(d => d.type === 'appel' || d.type === 'gris' || IND[d.type].hub)) {
    const added = ['appel', 'gris'].map(placeIndustry).filter(Boolean);
    if (added.length) { recalcCatchments(); redrawAll(); setTimeout(() => toast('🍎🐖 New on the Heartland: ' + added.map(d => d.name).join(' and '), 5000), 1500); }
  }
  return r;
};

// ---------- the look of the new industries ----------
function pumpjack(g, u, v) {
  block(g, u - 0.13, v - 0.05, u + 0.13, v + 0.05, 0, 2, '#5a5048');
  const s = (a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  s(P(u - 0.06, v, 2), P(u, v, 14), 1.6, '#3a3a3a'); s(P(u + 0.06, v, 2), P(u, v, 14), 1.6, '#3a3a3a');
  s(P(u - 0.2, v, 17), P(u + 0.16, v, 12), 2.6, '#2a2a2a');
  block(g, u + 0.14, v - 0.02, u + 0.2, v + 0.02, 8, 6, '#c8a020');
  s(P(u + 0.17, v, 8), P(u + 0.17, v, 2), 0.8, '#222');
  block(g, u - 0.24, v - 0.03, u - 0.16, v + 0.03, 2, 5, '#a03a2a');
}
function smallTree(g, u, v, fruit) {
  tree(g, ...P(u, v), 0.8, false, '#4a8a34');
  if (fruit) { const [x, y] = P(u, v); g.fillStyle = '#e03a2a'; for (const [a, b] of [[-4, -13], [2, -15], [4, -10], [-1, -9], [-5, -10], [1, -12]]) g.fillRect(x + a, y + b, 1.8, 1.8); }
}
const indSpriteBase = indSprite;
indSprite = function (type) {
  const ok = ['jarngruva', 'stalverk', 'oljekalla', 'raffinaderi', 'bransledepa', 'pappersbruk', 'tryckeri', 'appel', 'gris'];
  if (!ok.includes(type)) return indSpriteBase(type);
  return sprite('i' + type, 2 * TW + 30, 210, 210 - TH - 10, g => {
    if (type === 'jarngruva') {
      cone(g, 0.5, -0.55, 18, 15, '#8a3e2a'); cone(g, 0.15, -0.75, 12, 10, '#7a3424');
      block(g, -0.62, -0.62, -0.52, -0.52, 0, 44, '#7a3a28'); block(g, -0.22, -0.62, -0.12, -0.52, 0, 44, '#7a3a28');
      block(g, -0.66, -0.66, -0.08, -0.48, 44, 4, '#9a5a40');
      const [wx, wy] = P(-0.37, -0.57, 54); g.strokeStyle = '#3a2a22'; g.lineWidth = 2.5; g.beginPath(); g.arc(wx, wy, 7, 0, Math.PI * 2); g.stroke();
      shadow(g, -0.85, -0.1, 0.15, 0.8);
      block(g, -0.85, -0.1, 0.15, 0.8, 0, 14, '#b8a890');
      winY(g, -0.85, 0.15, 0.8, 2, 12, 5, 1, () => '#2e3440');
      roof(g, -0.9, -0.15, 0.2, 0.85, 14, 8, '#7a3a2a', '#b8a890', true);
      block(g, 0.25, 0.05, 0.75, 0.3, 0, 10, '#5a5a5a', '#8a3e2a');
      cone(g, 0.6, 0.6, 13, 10, '#9a4a32');
    } else if (type === 'stalverk') {
      for (const [u, v, h] of [[-0.68, -0.68, 70], [-0.34, -0.72, 62]]) { block(g, u - 0.06, v - 0.06, u + 0.06, v + 0.06, 0, h, '#6a5a50'); block(g, u - 0.06, v - 0.06, u + 0.06, v + 0.06, h - 12, 4, '#c03a2a'); }
      cylinder(g, 0.5, -0.45, 13, 50, '#4a4a4e');
      const [fx, fy] = P(0.5, -0.45, 50); g.fillStyle = 'rgba(255,140,40,.85)'; g.beginPath(); g.ellipse(fx, fy, 9, 4, 0, 0, Math.PI * 2); g.fill();
      block(g, 0.3, -0.2, 0.42, 0.2, 18, 3, '#5a5a5e');
      shadow(g, -0.9, -0.25, 0.4, 0.85, 0.3);
      block(g, -0.9, -0.25, 0.4, 0.85, 0, 24, '#5a5650', '#3e3c38');
      winY(g, -0.9, 0.4, 0.85, 4, 20, 7, 2, () => '#e8a050');
      winX(g, -0.25, 0.85, 0.4, 4, 20, 5, 2, () => '#d89040');
      for (let k = 0; k < 4; k++) roof(g, -0.9 + k * 0.325, -0.25, -0.9 + (k + 1) * 0.325, 0.85, 24, 7, '#4a4a50', '#5a5650', false);
      cylinder(g, 0.72, 0.55, 6, 7, '#e86a20');
    } else if (type === 'oljekalla') {
      pumpjack(g, -0.45, -0.45); pumpjack(g, 0.35, -0.55); pumpjack(g, -0.55, 0.4);
      cylinder(g, 0.5, 0.45, 13, 15, '#d8d4c8', true); { const [a, b] = P(0.5, 0.45, 8); g.fillStyle = '#a03a2a'; g.fillRect(a - 13, b - 1, 26, 2.2); } // a red band round the tank
      block(g, -0.1, 0.05, 0.2, 0.3, 0, 8, '#8a7a60'); roof(g, -0.13, 0.02, 0.23, 0.33, 8, 4, '#5a4a3a', '#8a7a60', true);
    } else if (type === 'raffinaderi') {
      for (const [u, v, h] of [[-0.6, -0.6, 58], [-0.3, -0.7, 50], [-0.65, -0.25, 44]]) { cylinder(g, u, v, 5, h, '#c8c8c0'); for (let z = 10; z < h; z += 12) { const [a, b] = P(u, v, z); g.fillStyle = '#7a7a72'; g.fillRect(a - 5, b - 1, 10, 1.4); } }
      block(g, 0.6, 0.53, 0.66, 0.59, 0, 58, '#6a6a6a');
      const [fx, fy] = P(0.63, 0.56, 60); g.fillStyle = '#ff9a2a'; g.beginPath(); g.ellipse(fx, fy - 3, 2.5, 5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffe070'; g.beginPath(); g.ellipse(fx, fy - 2, 1.2, 2.6, 0, 0, Math.PI * 2); g.fill();
      for (const [u, v] of [[0.35, -0.4], [0.7, -0.15], [0.2, 0.1]]) cylinder(g, u, v, 10, 13, '#e0dcd0');
      block(g, -0.4, 0.2, 0.1, 0.75, 0, 10, '#9a968c'); winY(g, -0.4, 0.1, 0.75, 2, 8, 3, 1, () => '#2e3440');
      block(g, -0.2, -0.4, 0.4, -0.35, 14, 1.5, '#6a6a6a'); block(g, -0.55, -0.1, 0.5, -0.05, 10, 1.5, '#6a6a6a');
    } else if (type === 'bransledepa') {
      for (const [u, v] of [[-0.55, -0.55], [0.05, -0.65], [-0.65, 0.05], [0.0, -0.05]]) { cylinder(g, u, v, 12, 16, '#e4e2da', true); const [a, b] = P(u, v, 10); g.fillStyle = '#c8302a'; g.fillRect(a - 12, b - 1, 24, 2.4); }
      shadow(g, 0.35, 0.3, 0.85, 0.75);
      block(g, 0.35, 0.3, 0.85, 0.75, 0, 9, '#f0ece0'); winY(g, 0.35, 0.85, 0.75, 2, 7, 3, 1, () => '#4a6080');
      block(g, 0.3, -0.35, 0.85, 0.05, 9, 1.5, '#c8302a', '#d8402a');
      for (const [u, v] of [[0.32, -0.33], [0.83, -0.33], [0.32, 0.03], [0.83, 0.03]]) block(g, u - 0.015, v - 0.015, u + 0.015, v + 0.015, 0, 9, '#555');
    } else if (type === 'pappersbruk') {
      block(g, -0.72, -0.68, -0.6, -0.56, 0, 66, '#9a8a7a'); block(g, -0.72, -0.68, -0.6, -0.56, 56, 4, '#e8e8e8');
      cylinder(g, 0.55, -0.55, 10, 34, '#d8d4c8', true);
      shadow(g, -0.9, -0.4, 0.45, 0.6, 0.3);
      block(g, -0.9, -0.4, 0.45, 0.6, 0, 22, '#c8c0b0', '#8a8478');
      winY(g, -0.9, 0.45, 0.6, 3, 19, 7, 2, () => '#36404e'); winX(g, -0.4, 0.6, 0.45, 3, 19, 4, 2, () => '#2a3240');
      roof(g, -0.94, -0.44, 0.49, 0.64, 22, 9, '#6a6a70', '#c8c0b0', true);
      for (let k = 0; k < 3; k++) block(g, 0.2, 0.65 - k * 0.0 + 0, 0.85, 0.78, k * 4, 4, '#8a5a2a', '#b8885a');
      cone(g, 0.7, 0.2, 12, 9, '#d8b060');
    } else if (type === 'tryckeri') {
      shadow(g, -0.85, -0.6, 0.55, 0.55, 0.3);
      block(g, -0.85, -0.6, 0.55, 0.55, 0, 16, '#9a4a3a', '#6a5a50');
      for (let k = 0; k < 5; k++) { const x0 = -0.85 + k * 0.28; poly(g, [P(x0, -0.6, 16), P(x0 + 0.2, -0.6, 24), P(x0 + 0.2, 0.55, 24), P(x0, 0.55, 16)], '#5a5a62'); poly(g, [P(x0 + 0.2, -0.6, 24), P(x0 + 0.28, -0.6, 16), P(x0 + 0.28, 0.55, 16), P(x0 + 0.2, 0.55, 24)], '#bfe0f0'); }
      winY(g, -0.85, 0.55, 0.55, 3, 13, 7, 1, () => '#f2d488'); winX(g, -0.6, 0.55, 0.55, 3, 13, 5, 1, () => '#e8c878');
      block(g, -0.2, 0.53, 0.2, 0.57, 10, 5, '#f4f0e0');
      for (const [u, v] of [[0.75, -0.5], [0.75, -0.2], [0.75, 0.1], [0.5, 0.75]]) cylinder(g, u, v, 5, 7, '#f4f0e6');
    } else if (type === 'appel') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!(r >= 2 && c >= 2)) smallTree(g, -0.8 + c * 0.42, -0.85 + r * 0.42, true);
      shadow(g, 0.4, 0.45, 0.85, 0.85);
      block(g, 0.4, 0.45, 0.85, 0.85, 0, 9, '#c8a878'); roof(g, 0.37, 0.42, 0.88, 0.88, 9, 6, '#8a3a2a', '#c8a878', true);
      for (let k = 0; k < 3; k++) block(g, -0.1 + k * 0.13, 0.62, 0.0 + k * 0.13, 0.72, 0, 3, '#a87a4a', '#d84a3a');
    } else if (type === 'gris') {
      shadow(g, -0.85, -0.85, 0.2, -0.3, 0.3);
      block(g, -0.85, -0.85, 0.2, -0.3, 0, 12, '#d8c8b0'); winY(g, -0.85, 0.2, -0.3, 2, 9, 5, 1, () => '#4a4030');
      roof(g, -0.88, -0.88, 0.23, -0.27, 12, 8, '#7a5a40', '#d8c8b0', true);
      cylinder(g, 0.55, -0.6, 7, 26, '#c8c8c0', true);
      for (const [x0, y0] of [[-0.8, -0.1], [-0.05, -0.1], [-0.8, 0.45], [-0.05, 0.45]]) {
        poly(g, [P(x0, y0), P(x0 + 0.65, y0), P(x0 + 0.65, y0 + 0.45), P(x0, y0 + 0.45)], '#6a5038');
        for (const [a, b] of [[x0, y0], [x0 + 0.65, y0], [x0, y0 + 0.45], [x0 + 0.65, y0 + 0.45]]) block(g, a - 0.01, b - 0.01, a + 0.01, b + 0.01, 0, 4, '#e8e0d0');
        g.strokeStyle = '#e8e0d0'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(...P(x0, y0 + 0.45, 3)); g.lineTo(...P(x0 + 0.65, y0 + 0.45, 3)); g.lineTo(...P(x0 + 0.65, y0, 3)); g.stroke();
        for (let k = 0; k < 3; k++) { const [px, py] = P(x0 + 0.15 + k * 0.18, y0 + 0.15 + (k % 2) * 0.15, 1.5); g.fillStyle = '#f0a8a8'; g.beginPath(); g.ellipse(px, py, 2.6, 1.6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e08888'; g.fillRect(px + 1.8, py - 1, 1.2, 1.2); }
      }
    }
  });
};
