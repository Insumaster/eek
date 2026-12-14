'use strict';
// ===================== 🌍 Landscapes: Temperate, South Seas and Desert =====================
// You pick the landscape when you start a new game. It changes how the island is made (more water in the
// South Seas, dry land with oases in the desert, rivers down to the sea) and how it looks (grass, sand,
// water and trees: palms and cacti).
const CLIMS = {
  temperate: { n: 'Temperate', i: '🌲', d: 'Green fields, woods and lakes – the classic.' },
  south:     { n: 'South Seas', i: '🏝️', d: 'Turquoise sea, white beaches and palms. Many islands, sounds and rivers – good for ships.' },
  desert:    { n: 'Desert', i: '🏜️', d: 'Sand and sun. Green oases with palms, and rivers with green banks that run to the sea.' },
  nordic:    { n: 'Nordic', i: '❄️', d: 'Dark fir forests, grey rock and snow. Long fjords cut deep into the land.' },
  archi:     { n: 'Archipelago', i: '🛶', d: 'Hundreds of small islands and skerries of red granite. Boats and bridges are a must.' },
};
let CLIM_NEXT = 'temperate'; // the landscape the next new game gets
const clim = () => (G && G.clim) || 'temperate';

// ---------- making the island ----------
let climPending = null;
const climBaseNew = newGame;
newGame = function (company) {
  climPending = CLIMS[CLIM_NEXT] ? CLIM_NEXT : 'temperate';
  try { return climBaseNew(company); } finally { climPending = null; CLIM_NEXT = 'temperate'; climGreenMap = null; }
};
// the land and sea are made first, then the towns: so the land is shaped just before the first town is placed
const climBaseTowns = genRegionTowns;
genRegionTowns = function (k, want, used) {
  if (climPending) { const c = climPending; climPending = null; G.clim = c; try { climShape(c); } catch (e) { console.error(e); } }
  return climBaseTowns(k, want, used);
};
function edgeSea() { // water joined to the edge of the map
  const m = new Uint8Array(N * N), q = [];
  for (let k = 0; k < N; k++) for (const i of [idx(k, 0), idx(k, N - 1), idx(0, k), idx(N - 1, k)]) if (G.terrain[i] === 1 && !m[i]) { m[i] = 1; q.push(i); }
  for (let h = 0; h < q.length; h++) { const x = q[h] % N, y = (q[h] / N) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (!m[n] && G.terrain[n] === 1) { m[n] = 1; q.push(n); } } }
  return m;
}
function carve(x, y, r, t = 1) { for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) { if (dx * dx + dy * dy > r * r || !inb(x + dx, y + dy)) continue; G.terrain[idx(x + dx, y + dy)] = t; } }
// a river: from inland, winding its way to the nearest coast, wide enough for ships
function river(w) {
  const sea = edgeSea();
  for (let tries = 0; tries < 60; tries++) {
    const x0 = RI(60, N - 61), y0 = RI(60, N - 61); if (G.terrain[idx(x0, y0)] === 1) continue;
    const ds = [[x0, 0, -Math.PI / 2], [N - 1 - x0, 0, Math.PI / 2], [y0, 1, Math.PI], [N - 1 - y0, 1, 0]].sort((a, b) => a[0] - b[0]);
    let a = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][[x0, N - 1 - x0, y0, N - 1 - y0].indexOf(Math.min(x0, N - 1 - x0, y0, N - 1 - y0))]; // towards the nearest edge
    let x = x0, y = y0; const a0 = a;
    for (let s = 0; s < 500; s++) {
      a += (Math.random() - 0.5) * 0.5; a = a0 + Math.max(-0.9, Math.min(0.9, a - a0)); // it winds, but keeps going the same way
      x += Math.cos(a); y += Math.sin(a);
      const ix = Math.round(x), iy = Math.round(y); if (!inb(ix, iy)) break;
      carve(ix, iy, w / 2);
      if (sea[idx(ix, iy)]) break;
    }
    return true;
  }
  return false;
}
// a fjord: a long, narrow arm of the sea that cuts deep into the land from the coast
function fjord() {
  const side = RI(0, 3), p = RI(40, N - 41);
  let [x, y, a] = side === 0 ? [p, 1, Math.PI / 2] : side === 1 ? [N - 2, p, Math.PI] : side === 2 ? [p, N - 2, -Math.PI / 2] : [1, p, 0];
  const a0 = a, len = RI(50, 110), w = 2.6 + Math.random();
  for (let s = 0; s < len; s++) {
    a += (Math.random() - 0.5) * 0.45; a = a0 + Math.max(-0.7, Math.min(0.7, a - a0));
    x += Math.cos(a); y += Math.sin(a); const ix = Math.round(x), iy = Math.round(y); if (!inb(ix, iy)) break;
    carve(ix, iy, Math.max(1.2, w / 2 * (1 - s / len * 0.5))); // narrower further in
  }
}
function climShape(c) {
  if (c === 'nordic') {
    for (let k = 0; k < 12; k++) fjord();
    for (let k = 0; k < 2; k++) river(3);
    const f = noise(7); for (let i = 0; i < N * N; i++) if (G.terrain[i] === 0 && f(i % N, (i / N) | 0) > 0.55 && Math.random() < 0.6) G.terrain[i] = 2; // big fir forests
  } else if (c === 'archi') {
    const f = noise(7), g = noise(3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = idx(x, y); if (G.terrain[i] !== 1 && f(x, y) * 0.7 + g(x, y) * 0.3 < 0.33) G.terrain[i] = 1; } // sounds between hundreds of islands
    for (let k = 0; k < 4; k++) river(3);
  } else if (c === 'south') {
    const f = noise(9), g = noise(4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = idx(x, y); if (G.terrain[i] !== 1 && f(x, y) * 0.75 + g(x, y) * 0.25 < 0.24) G.terrain[i] = 1; } // lagoons, sounds and small islands
    for (let k = 0; k < 7; k++) river(3.2);
    for (let i = 0; i < N * N; i++) if (G.terrain[i] === 2 && Math.random() < 0.35) G.terrain[i] = 0; // palm groves, not a jungle everywhere
  } else if (c === 'desert') {
    const sea = edgeSea();
    // most lakes dry up: a few stay as big oases
    const seen = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (G.terrain[i] !== 1 || sea[i] || seen[i]) continue;
      const comp = [i]; seen[i] = 1;
      for (let h = 0; h < comp.length; h++) { const x = comp[h] % N, y = (comp[h] / N) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (!seen[n] && G.terrain[n] === 1 && !sea[n]) { seen[n] = 1; comp.push(n); } } }
      if (Math.random() > 0.2) for (const n of comp) G.terrain[n] = 0;
    }
    for (let i = 0; i < N * N; i++) if (G.terrain[i] === 2 && Math.random() < 0.9) G.terrain[i] = 0; // few trees out in the sand: those left are cacti
    for (let k = 0; k < 3; k++) river(3.2);
    // oases: a pool of water with palms round it – a few on every map of the island
    for (let k = 0; k < 30; k++) for (let tries = 0; tries < 40; tries++) {
      const x = RI(10, N - 11), y = RI(10, N - 11); if (G.terrain[idx(x, y)] === 1) continue;
      const r = 1.4 + Math.random() * 1.8; carve(x, y, r);
      for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const d = Math.hypot(dx, dy), i = inb(x + dx, y + dy) ? idx(x + dx, y + dy) : -1; if (i < 0 || G.terrain[i] === 1) continue; if (d > r + 0.8 && d < r + 4 && Math.random() < 0.45) G.terrain[i] = 2; }
      break;
    }
  }
}

// ---------- farms and forests grow on green land ----------
const GREEN_INDS = ['gard', 'kofarm', 'potatisfarm', 'kycklingfarm', 'appel', 'gris', 'skog'];
function indSpotOk(type, x, y) {
  if (clim() !== 'desert' || !GREEN_INDS.includes(type)) return true;
  return climGreen(idx(x, y)) && climGreen(idx(x + 1, y + 1));
}
const climBaseInds = genRegionInds;
genRegionInds = function (k) {
  const n0 = G.inds.length, r = climBaseInds(k);
  if (clim() !== 'temperate' && clim() !== 'archi') for (const d of G.inds.slice(n0)) if (d.type === 'skog') for (const i of forestTiles(d)) if (G.terrain[i] === 0 && !occ[i] && !G.road[i] && Math.random() < 0.65) G.terrain[i] = 2; // a palm forest round it
  return r;
};

// ---------- in the desert, the land near water is green ----------
let climGreenMap = null, climGreenG = null;
function climGreen(i) {
  if (clim() !== 'desert') return true;
  if (!climGreenMap || climGreenG !== G) {
    const d = new Uint8Array(N * N).fill(9), q = [], sea = edgeSea();
    for (let k = 0; k < N * N; k++) if (G.terrain[k] === 1) { d[k] = sea[k] ? 2 : 0; q.push(k); } // by the sea only a thin green strip
    for (const f of G.inds) if (GREEN_INDS.includes(f.type)) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const k = idx(f.x + dx, f.y + dy); if (d[k] > 1) { d[k] = 1; q.push(k); } } // watered fields and woods
    for (let h = 0; h < q.length; h++) { const c = q[h]; if (d[c] >= 4) continue; const x = c % N, y = (c / N) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (d[n] > d[c] + 1) { d[n] = d[c] + 1; q.push(n); } } }
    climGreenMap = d; climGreenG = G;
  }
  return climGreenMap[i] <= 4;
}
const climAfterLoad = afterLoad;
afterLoad = function () { climGreenMap = null; return climAfterLoad(); };
const climApply = applyBuild;
applyBuild = function (kind, i) { const r = climApply(kind, i); if (kind === 'canal') climGreenMap = null; return r; };

// ---------- colours ----------
function groundCol(x, y, h, i) {
  const c = clim(); if (c === 'temperate') return null;
  const h2 = hash(y, x);
  const shore = () => DIRS.some(([a, b]) => inb(x + a, y + b) && G.terrain[idx(x + a, y + b)] === 1);
  if (c === 'nordic') {
    const r = Math.sin(x * 0.23 + Math.sin(y * 0.11) * 2.2) * Math.cos(y * 0.19 + Math.sin(x * 0.13) * 2); // the same patches every time
    if (shore() || r > 0.62) return `hsl(${210 + h * 10},${6 + h * 4}%,${52 + h2 * 8}%)`; // grey rock
    if (r < -0.7) return `hsl(200,${18}%,${88 + h2 * 5}%)`; // snow
    return `hsl(${110 + h * 10},${26 + h * 6}%,${31 + h2 * 3}%)`;
  }
  if (c === 'archi') return shore() ? `hsl(${12 + h * 10},${18 + h * 8}%,${58 + h2 * 6}%)` : null; // smooth red granite by the water
  if (c === 'south') {
    if (DIRS.some(([a, b]) => inb(x + a, y + b) && G.terrain[idx(x + a, y + b)] === 1)) return `hsl(${45 + h * 4},${62}%,${80 + h2 * 4}%)`; // white beach
    return `hsl(${100 + h * 8},${56 + h * 6}%,${39 + h2 * 3}%)`;
  }
  if (climGreen(i)) return `hsl(${88 + h * 8},${48 + h * 6}%,${38 + h2 * 3}%)`;
  return `hsl(${38 + h * 6},${50 + h * 6}%,${62 + h2 * 4}%)`; // sand
}
const waterCol = () => ({ south: '#1aa6b8', desert: '#2a78b0', nordic: '#24507e', archi: '#2d64a0' })[clim()] || '#2f62a8';
const shoreCol = () => ({ south: 'rgba(120,225,220,.75)', desert: 'rgba(90,170,200,.6)', nordic: 'rgba(80,120,160,.6)' })[clim()] || 'rgba(90,140,200,.6)';
const beachCol = () => ({ south: '#f2e4b4', desert: '#e0c890', nordic: '#8a8e92', archi: '#b49890' })[clim()] || '#cdbb86';

// ---------- trees: palms and cacti ----------
function palm(g, bx, by, s, lean) {
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(bx + 5 * s, by + 1, 7 * s, 2.6 * s, 0, 0, Math.PI * 2); g.fill();
  let tx = bx, ty = by;
  for (let j = 0; j < 9; j++) { tx = bx + lean * j * j * 0.09 * s; ty = by - j * 2.7 * s; g.fillStyle = j % 2 ? '#7a5a32' : '#94703e'; g.fillRect(tx - 1.6 * s, ty - 2.8 * s, 3.2 * s, 3 * s); }
  g.lineCap = 'round';
  const fr = [[-1, 0.2], [-0.6, -0.5], [0, -0.8], [0.6, -0.5], [1, 0.2], [-0.3, 0.6], [0.4, 0.6]];
  fr.forEach(([dx, dy], k) => {
    g.strokeStyle = k % 2 ? '#2e8a3a' : '#3fa848'; g.lineWidth = 2.6 * s; g.beginPath();
    g.moveTo(tx, ty - 2 * s); g.quadraticCurveTo(tx + dx * 7 * s, ty + dy * 7 * s - 6 * s, tx + dx * 11 * s, ty + dy * 6 * s + 3 * s); g.stroke();
  });
  g.fillStyle = '#6a4a22'; for (const k of [-1, 1]) { g.beginPath(); g.arc(tx + k * 1.6 * s, ty - 0.5 * s, 1.3 * s, 0, Math.PI * 2); g.fill(); }
}
function cactus(g, bx, by, s) {
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(bx + 3 * s, by + 1, 5 * s, 2 * s, 0, 0, Math.PI * 2); g.fill();
  const col = '#4f8a3a', dark = '#3a6a2a';
  g.fillStyle = col; g.fillRect(bx - 2.2 * s, by - 17 * s, 4.4 * s, 17 * s); gcirc(g, bx, by - 17 * s, 2.2 * s);
  g.fillStyle = dark; g.fillRect(bx + 0.8 * s, by - 17 * s, 1.4 * s, 17 * s);
  g.fillStyle = col; g.fillRect(bx - 7 * s, by - 9 * s, 5 * s, 2.6 * s); g.fillRect(bx - 7 * s, by - 14 * s, 2.6 * s, 6 * s); gcirc(g, bx - 5.7 * s, by - 14 * s, 1.3 * s);
  g.fillRect(bx + 2 * s, by - 12 * s, 4.5 * s, 2.4 * s); g.fillRect(bx + 4.2 * s, by - 16 * s, 2.4 * s, 6 * s); gcirc(g, bx + 5.4 * s, by - 16 * s, 1.2 * s);
}
function palmSprite(v) {
  return sprite('palm' + v, TW + 24, 84, 84 - TH / 2 - 8, g => {
    const n = 1 + ((hash(v, 2) * 3) | 0), pts = [];
    for (let k = 0; k < n; k++) pts.push([(hash(v, k * 3 + 1) - 0.5) * 0.7, (hash(v * 7, k * 5 + 2) - 0.5) * 0.7, k]);
    pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    for (const [u, w, k] of pts) { const [bx, by] = P(u, w); palm(g, bx, by, 0.85 + hash(k, v) * 0.4, hash(v, k * 13) < 0.5 ? -1 : 1); }
  });
}
function cactusSprite(v) {
  return sprite('cact' + v, TW + 24, 84, 84 - TH / 2 - 8, g => {
    const n = 1 + ((hash(v, 4) * 2) | 0);
    for (let k = 0; k < n; k++) { const [bx, by] = P((hash(v, k * 3 + 1) - 0.5) * 0.6, (hash(v * 7, k * 5 + 2) - 0.5) * 0.6); cactus(g, bx, by, 0.75 + hash(k, v) * 0.35); }
    g.fillStyle = '#a89070'; const [rx, ry] = P(hash(v, 9) - 0.5, 0.3); g.fillRect(rx - 3, ry - 2, 6, 3); // a stone
  });
}
function firSprite(v) {
  return sprite('fir' + v, TW + 24, 84, 84 - TH / 2 - 8, g => {
    const n = 3 + ((hash(v, 1) * 3) | 0), pts = [];
    for (let k = 0; k < n; k++) pts.push([(hash(v, k * 3 + 1) - 0.5) * 0.72, (hash(v * 7, k * 5 + 2) - 0.5) * 0.72, k]);
    pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    for (const [u, w, k] of pts) { const [bx, by] = P(u, w); tree(g, bx, by, 0.9 + hash(k, v) * 0.5, true); if (hash(v, k * 17) < 0.5) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(bx - 2, by - 22, 4, 2); g.fillRect(bx - 4, by - 15, 3, 1.5); } } // a little snow on some
  });
}
function climTree(x, y) {
  const c = clim(); if (c === 'temperate' || c === 'archi') return null;
  if (c === 'nordic') return firSprite((hash(x * 3 + 1, y * 7 + 2) * 12) | 0);
  const v = (hash(x * 3 + 1, y * 7 + 2) * 12) | 0;
  if (c === 'south') return palmSprite(v);
  return climGreen(idx(x, y)) ? palmSprite(v) : cactusSprite(v);
}

// ---------- picking the landscape for a new game: a page of its own ----------
const CLIM_INFO = {
  temperate: ['🌳 Woods of leafy trees and firs', '🏞️ Lakes here and there, the sea round the coast', '🌾 Farms and forests everywhere', '⚖️ The classic game – a bit of everything'],
  south: ['🌴 Palm groves and white beaches', '🌊 Many islands, lagoons and sounds, and 7 rivers to the sea', '🚢 The best land for ships – harbours reach far', '🌉 More bridges are needed for roads and track'],
  nordic: ['🌲 Deep fir forests with snow, grey rock', '🌊 12 long fjords cut into the land – ships reach far inland', '🪵 Plenty of timber; farms on the green land', '🌉 Roads and track must go round the fjords or over bridges'],
  archi: ['🏝️ Hundreds of islands and skerries of red granite', '🛶 Water everywhere – the best map for ships and boats', '🌉 Bridges join the islands for roads and track', '🧩 A puzzle to build on – towns sit on the bigger islands'],
  desert: ['🌵 Sand, stones and cacti', '🏝️ About 30 green oases with palms, and 3 rivers with green banks', '🌾 Farms and forests grow only on the green land by the water', '🛤️ Wide open land – easy to build long roads and track'],
};
function climPreview(c) { // a little picture of the landscape: sea, beach, land and trees
  const cv = document.createElement('canvas'); cv.width = 280; cv.height = 70; const g = cv.getContext('2d');
  const G0 = G; G = { clim: c }; // the colours read the landscape from G
  try {
    g.fillStyle = waterCol(); g.fillRect(0, 0, 280, 70);
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 6; k++) g.fillRect(14 + k * 18, 18 + (k % 3) * 14, 8, 2);
    g.fillStyle = beachCol(); g.beginPath(); g.moveTo(110, 70); g.quadraticCurveTo(122, 30, 150, 0); g.lineTo(280, 0); g.lineTo(280, 70); g.fill();
    const land = c === 'desert' ? 'hsl(40,52%,64%)' : c === 'south' ? 'hsl(104,58%,41%)' : c === 'nordic' ? 'hsl(115,28%,31%)' : 'hsl(94,48%,37%)';
    g.fillStyle = land; g.beginPath(); g.moveTo(126, 70); g.quadraticCurveTo(138, 30, 164, 0); g.lineTo(280, 0); g.lineTo(280, 70); g.fill();
    if (c === 'nordic') { g.fillStyle = 'hsl(200,18%,90%)'; g.beginPath(); g.ellipse(250, 20, 22, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'hsl(210,8%,56%)'; g.beginPath(); g.ellipse(200, 64, 16, 6, 0, 0, Math.PI * 2); g.fill(); }
    if (c === 'archi') { for (const [ix, iy, r] of [[30, 22, 9], [70, 48, 12], [52, 10, 5], [96, 26, 7]]) { g.fillStyle = beachCol(); g.beginPath(); g.ellipse(ix, iy, r + 3, (r + 3) * 0.6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = 'hsl(94,48%,37%)'; g.beginPath(); g.ellipse(ix, iy - 1, r, r * 0.55, 0, 0, Math.PI * 2); g.fill(); } tree(g, 70, 50, 0.7, true); tree(g, 30, 24, 0.6, false, '#3a7a30'); }
    if (c === 'desert') { g.fillStyle = 'hsl(92,50%,40%)'; g.beginPath(); g.moveTo(126, 70); g.quadraticCurveTo(138, 30, 164, 0); g.lineTo(184, 0); g.quadraticCurveTo(156, 34, 150, 70); g.fill(); }
    const T = c === 'temperate' || c === 'archi' || c === 'nordic' ? [[175, 40, 1, 0], [205, 58, 0.9, 1], [232, 36, 1.1, 0], [258, 60, 0.95, 1]] : c === 'south' ? [[170, 42, 1], [198, 60, 0.9], [228, 38, 1.1], [255, 58, 1]] : [[150, 44, 0.9], [168, 64, 1], [215, 46, 0.9], [250, 62, 0.8]];
    T.forEach(([x, y, s, k], j) => { if (c === 'nordic') tree(g, x, y, s, true); else if (c === 'temperate' || c === 'archi') tree(g, x, y, s, !!k, TREE_COLS[j * 2 % TREE_COLS.length]); else if (c === 'south' || j < 2) palm(g, x, y, s, j % 2 ? 1 : -1); else cactus(g, x, y, s); });
  } finally { G = G0; }
  return cv;
}
function renderClimPage() {
  const box = document.getElementById('ngClims'); if (!box) return;
  box.innerHTML = Object.entries(CLIMS).map(([k, C]) => `<button data-clim="${k}" class="climcard${CLIM_NEXT === k ? ' on' : ''}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:8px;border-radius:8px;border:2px solid ${CLIM_NEXT === k ? '#ffd84a' : '#3a3e44'};background:#22262c;color:#fff"><div style="font-weight:700;font-size:16px;margin-bottom:4px">${C.i} ${C.n}${typeof climOpen === 'function' && !climOpen(k) ? ` <span style="float:right;color:#ffd84a">🔒 ${PRODUCTS[climPack(k)].price}</span>` : ''}</div><div class="pv"></div></button>`).join('');
  box.querySelectorAll('button').forEach(b => { b.querySelector('.pv').appendChild(climPreview(b.dataset.clim)).style.cssText = 'width:100%;max-width:360px;height:auto;border-radius:6px;image-rendering:pixelated;display:block'; b.onclick = () => { const k = b.dataset.clim; if (typeof climOpen === 'function' && !climOpen(k)) return openPackOffer(climPack(k)); CLIM_NEXT = k; renderClimPage(); }; });
  document.getElementById('ngClimNote').innerHTML = `<b>${CLIMS[CLIM_NEXT].i} ${CLIMS[CLIM_NEXT].n}</b> – ${CLIMS[CLIM_NEXT].d}<ul style="margin:6px 0 0 18px;padding:0">${CLIM_INFO[CLIM_NEXT].map(t => `<li>${t}</li>`).join('')}</ul>`;
}
const climOpenNew = openNewGame;
openNewGame = function (s) { CLIM_NEXT = 'temperate'; return climOpenNew(s); };
