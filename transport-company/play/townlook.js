'use strict';
// ===================== 🏘️ More kinds of houses, and trees along the streets =====================
// Every level of house has three or four more designs, mixed with the ones in town.js. Half of the town streets
// have a row of trees on the grass between the sidewalk and the houses, of a kind that grows in the landscape.

// ---------- the houses ----------
const NH = (() => {
  const W = (g, x0, x1, y, z0, z1, n, r, c) => winY(g, x0, x1, y, z0, z1, n, r, c || (() => '#56708e')), X = (g, y0, y1, x, z0, z1, n, r, c) => winX(g, y0, y1, x, z0, z1, n, r, c || (() => '#3c4c64'));
  const door = (g, u, v, w, h, c) => poly(g, [P(u - w, v, 0), P(u + w, v, 0), P(u + w, v, h), P(u - w, v, h)], c);
  const hip = (g, x0, y0, x1, y1, z, h, ins, col, top) => { // a steep roof with a flat top (mansard)
    const a = x0 + ins, b = y0 + ins, c = x1 - ins, d = y1 - ins;
    poly(g, [P(x0, y1, z), P(x1, y1, z), P(c, d, z + h), P(a, d, z + h)], shade(col, 0.95)); poly(g, [P(x1, y0, z), P(x1, y1, z), P(c, d, z + h), P(c, b, z + h)], shade(col, 0.7)); poly(g, [P(a, b, z + h), P(c, b, z + h), P(c, d, z + h), P(a, d, z + h)], top || shade(col, 1.15)); };
  const lit = s => litWin(s);
  const small = { // a quarter of a tile each, round (u, v)
    1: [
      { n: 'red cottage', f: (g, u, v) => { const a = 0.15, b = 0.1; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, 7, '#9c3a2a'); W(g, u - a, u + a, v + b, 1.5, 6.5, 3, 1, () => '#f0ece0'); X(g, v - b, v + b, u + a, 1.5, 6.5, 1, 1, () => '#c8c4b8'); door(g, u, v + b, 0.02, 5, '#f0ece0'); roof(g, u - a - 0.02, v - b - 0.02, u + a + 0.02, v + b + 0.02, 7, 6, '#3a3e46', '#9c3a2a', true); block(g, u + 0.05, v - 0.02, u + 0.08, v + 0.01, 10, 5, '#8a8a86'); } },
      { n: 'bungalow', f: (g, u, v) => { const a = 0.17, b = 0.12; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, 6, '#e6d8b0'); W(g, u - a, u + 0.02, v + b, 1.2, 5.4, 2, 1); X(g, v - b, v + b, u + a, 1.2, 5.4, 2, 1); door(g, u + 0.09, v + b, 0.025, 5, '#4a7a6a'); block(g, u - a - 0.03, v - b - 0.03, u + a + 0.03, v + b + 0.05, 6, 1.6, '#5a7a6a', '#7a9a88'); } },
      { n: 'turf roof', f: (g, u, v) => { const a = 0.13, b = 0.12; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, 6.5, '#7a5636'); W(g, u - a, u + a, v + b, 1.5, 6, 2, 1, () => '#e8d890'); X(g, v - b, v + b, u + a, 1.5, 6, 2, 1); roof(g, u - a - 0.03, v - b - 0.03, u + a + 0.03, v + b + 0.03, 6.5, 5.5, '#5a8a34', '#7a5636', false); } },
    ],
    2: [
      { n: 'white villa', f: (g, u, v) => { const a = 0.17, b = 0.13; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, 7, '#f0eee6', '#c8c8c0'); W(g, u - a, u + a, v + b, 1.5, 6, 2, 1, () => '#3e5c78'); X(g, v - b, v + b, u + a, 1.5, 6, 2, 1); block(g, u - a, v - b, u + 0.05, v + b, 7, 7, '#f0eee6', '#a8aaa8'); W(g, u - a, u + 0.05, v + b, 8.5, 13, 2, 1, () => '#3e5c78'); X(g, v - b, v + b, u + 0.05, 8.5, 13, 1, 1); } },
      { n: 'half-timbered', f: (g, u, v) => { const a = 0.14, b = 0.13, z = 13; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, z, '#f0e6cc'); g.strokeStyle = '#4a3020'; g.lineWidth = 1; const L = (p, q) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }; for (const k of [0, 0.5, 1]) { L(P(u - a + 2 * a * k, v + b, 0), P(u - a + 2 * a * k, v + b, z)); L(P(u + a, v - b + 2 * b * k, 0), P(u + a, v - b + 2 * b * k, z)); } L(P(u - a, v + b, 6.5), P(u + a, v + b, 6.5)); L(P(u + a, v - b, 6.5), P(u + a, v + b, 6.5)); W(g, u - a, u + a, v + b, 7, 13, 2, 1); X(g, v - b, v + b, u + a, 7, 13, 2, 1); door(g, u, v + b, 0.022, 5.5, '#6a4a2a'); roof(g, u - a - 0.03, v - b - 0.03, u + a + 0.03, v + b + 0.03, z, 9, '#a04a30', '#f0e6cc', false); } },
      { n: 'wooden villa', f: (g, u, v) => { const a = 0.15, b = 0.12, z = 12; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, z, '#e2b84a'); W(g, u - a, u + a, v + b, 6.5, z, 3, 1, () => '#f4f0e4'); X(g, v - b, v + b, u + a, 1, z, 2, 2, () => '#d8d4c4'); roof(g, u - a - 0.02, v - b - 0.02, u + a + 0.02, v + b + 0.02, z, 7, '#6a4438', '#e2b84a', true); block(g, u - 0.09, v + b, u + 0.09, v + b + 0.05, 0, 5.5, '#f4f0e4', '#6a4438'); } },
    ],
    3: [
      { n: 'stepped gables', f: (g, u, v, k) => { const c = ['#b85a3c', '#d8a050', '#5a7a8a', '#c8c0a8'][k % 4], a = 0.2, b = 0.18, z = 19; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, z, c, '#5e6470'); W(g, u - a, u + a, v + b, 2, z, 3, 3, lit(k)); X(g, v - b, v + b, u + a, 2, z, 3, 3, lit(k + 9)); roof(g, u - a, v - b, u + a, v + b, z, 7, '#5e6470', c, false); for (const [w, h] of [[0.2, 2.5], [0.13, 5.5], [0.06, 9]]) poly(g, [P(u - w, v + b, z), P(u + w, v + b, z), P(u + w, v + b, z + h), P(u - w, v + b, z + h)], shade(c, 0.95)); door(g, u, v + b, 0.03, 5, '#3a2a20'); } },
      { n: 'shop house', f: (g, u, v, k) => { const c = ['#f0e8d8', '#e0b8a0', '#b8c8c0', '#e8d8a0'][k % 4], a = 0.2, b = 0.18, z = 20; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, z, c, '#8a8a86'); W(g, u - a, u + a, v + b, 8, z - 1, 3, 2, lit(k)); X(g, v - b, v + b, u + a, 8, z - 1, 3, 2, lit(k + 5)); poly(g, [P(u - a + 0.02, v + b, 0.5), P(u + a - 0.02, v + b, 0.5), P(u + a - 0.02, v + b, 5), P(u - a + 0.02, v + b, 5)], '#f4e09a'); for (let q = 0; q < 8; q++) { const x0 = u - a + q * 0.05; poly(g, [P(x0, v + b, 7), P(x0 + 0.05, v + b, 7), P(x0 + 0.05, v + b + 0.06, 5), P(x0, v + b + 0.06, 5)], q % 2 ? '#ffffff' : ['#c0392b', '#2a6aa8', '#3a8a5a', '#d88a2a'][k % 4]); } block(g, u - a - 0.01, v - b - 0.01, u + a + 0.01, v + b + 0.01, z, 1.6, '#d8d4c8', '#9a9a94'); } },
      { n: 'copper roof', f: (g, u, v, k) => { const c = k % 2 ? '#d8c8a8' : '#c8a890', a = 0.2, b = 0.19, z = 16; shadow(g, u - a, v - b, u + a, v + b); block(g, u - a, v - b, u + a, v + b, 0, z, c); W(g, u - a, u + a, v + b, 2, z, 4, 2, lit(k)); X(g, v - b, v + b, u + a, 2, z, 3, 2, lit(k + 4)); hip(g, u - a - 0.01, v - b - 0.01, u + a + 0.01, v + b + 0.01, z, 8, 0.05, '#5aa088'); for (const q of [-0.09, 0.05]) block(g, u + q, v + b - 0.05, u + q + 0.05, v + b - 0.01, z + 1, 5, '#e8e4d8', '#5aa088'); } },
    ],
  };
  const big = {
    4: [
      { n: 'balconies', f: (g, v) => { const a = 0.38, b = 0.3, z = 38; shadow(g, -a, -b, a, b, 0.3); block(g, -a, -b, a, b, 0, z, '#d8b070', '#8a8a86'); W(g, -a, a, b, 1, z, 6, 6, lit(v)); X(g, -b, b, a, 1, z, 4, 6, lit(v + 3)); for (let k = 1; k < 6; k++) { const q = k * z / 6; block(g, -a + 0.04, b, a - 0.04, b + 0.06, q, 2.2, '#f4f0e6'); } block(g, -0.1, -0.12, 0.12, 0.1, z, 5, '#a89c8c'); } },
      { n: 'stone house', f: (g, v) => { const a = 0.4, b = 0.38, z = 28; shadow(g, -a, -b, a, b, 0.3); block(g, -a - 0.01, -b - 0.01, a + 0.01, b + 0.01, 0, 6, '#c8c0a8'); block(g, -a, -b, a, b, 6, z - 6, '#8aa890'); W(g, -a, a, b + 0.01, 0.5, 5.5, 5, 1, () => '#f4e09a'); W(g, -a, a, b, 7, z, 7, 3, lit(v)); X(g, -b, b, a, 7, z, 6, 3, lit(v + 7)); hip(g, -a - 0.02, -b - 0.02, a + 0.02, b + 0.02, z, 10, 0.08, '#7a3a30', '#5e6470'); for (let q = -0.3; q < 0.3; q += 0.15) block(g, q, b - 0.08, q + 0.06, b - 0.02, z + 1.5, 6, '#e8e4d8', '#7a3a30'); } },
      { n: 'brick yard', f: (g, v) => { shadow(g, -0.4, -0.4, 0.4, 0.4, 0.3); const B = (x0, y0, x1, y1, z) => { block(g, x0, y0, x1, y1, 0, z, '#a4553c', '#6a6a68'); W(g, x0, x1, y1, 2, z - 1, Math.round((x1 - x0) * 9), Math.round(z / 7), lit(v)); X(g, y0, y1, x1, 2, z - 1, Math.round((y1 - y0) * 9), Math.round(z / 7), lit(v + 2)); block(g, x0, y0, x1, y1, z, 1.5, '#e0d8c4', '#7a7a78'); }; B(-0.4, -0.4, 0.4, -0.12, 34); B(-0.4, -0.12, -0.12, 0.4, 26); const [bx, by] = P(0.12, 0.14); yardTree(g, bx, by, 0.6); const [cx, cy] = P(0.3, 0.3); yardTree(g, cx, cy, 0.5); } },
      { n: 'round corner', f: (g, v) => { const z = 34, a = 0.38; shadow(g, -a, -a, a, a, 0.3); block(g, -a, -a, 0.2, a, 0, z, '#f0ece2', '#9a9a96'); block(g, 0.2, -a, a, 0.2, 0, z, '#f0ece2', '#9a9a96'); for (let k = 0; k < 5; k++) { poly(g, [P(-a, a, 3 + k * 6.4), P(0.2, a, 3 + k * 6.4), P(0.2, a, 6 + k * 6.4), P(-a, a, 6 + k * 6.4)], '#4a6a88'); poly(g, [P(a, -a, 3 + k * 6.4), P(a, 0.2, 3 + k * 6.4), P(a, 0.2, 6 + k * 6.4), P(a, -a, 6 + k * 6.4)], '#36506a'); } const [ox, oy] = P(0.2, 0.2), R = 0.18 * TW * 0.72; const cyl = (z0, h, c1, c2) => { const G2 = g.createLinearGradient(ox - R, 0, ox + R, 0); G2.addColorStop(0, c1); G2.addColorStop(1, c2); g.fillStyle = G2; g.beginPath(); g.ellipse(ox, oy - z0, R, R / 2, 0, 0, Math.PI); g.lineTo(ox - R, oy - z0 - h); g.ellipse(ox, oy - z0 - h, R, R / 2, 0, Math.PI, 0, true); g.closePath(); g.fill(); }; cyl(0, z + 4, '#f4f0e6', '#a8a498'); for (let k = 0; k < 5; k++) cyl(3 + k * 6.4, 3, '#5a7a98', '#2e4660'); g.fillStyle = '#b8b8b2'; g.beginPath(); g.ellipse(ox, oy - z - 4, R, R / 2, 0, 0, 7); g.fill(); } },
    ],
    5: [
      { n: 'stepped tower', f: (g, v) => { shadow(g, -0.4, -0.4, 0.4, 0.4, 0.5); let z = 0; for (const [a, h] of [[0.4, 30], [0.31, 26], [0.22, 22], [0.12, 12]]) { block(g, -a, -a, a, a, z, h, '#d0b48a', '#b89a70'); W(g, -a, a, a, z + 1, z + h - 1, Math.round(a * 16), Math.round(h / 6), lit(v + z)); X(g, -a, a, a, z + 1, z + h - 1, Math.round(a * 16), Math.round(h / 6), lit(v + z + 1)); z += h; } block(g, -0.02, -0.02, 0.02, 0.02, z, 14, '#8a8a8a'); } },
      { n: 'glass tower', f: (g, v) => { const a = 0.32, z = 92; shadow(g, -a, -a, a, a, 0.5); block(g, -0.4, -0.4, 0.4, 0.4, 0, 8, '#c8ccd0', '#a8acb0'); block(g, -a, -a, a, a, 8, z, '#2f7f78', '#3a5a58'); W(g, -a, a, a, 8, z + 8, 7, 15, (r, c) => (r * 5 + c * 3 + v) % 11 ? '#6ac0b4' : '#f4e49a'); X(g, -a, a, a, 8, z + 8, 7, 15, (r, c) => (r * 3 + c * 7 + v) % 13 ? '#348880' : '#d8c880'); block(g, -a + 0.06, -a + 0.06, a - 0.06, a - 0.06, z + 8, 7, '#24605a', '#e0e4e4'); } },
      { n: 'balcony tower', f: (g, v) => { const a = 0.3, z = 84; shadow(g, -a, -a, a, a, 0.5); block(g, -a, -a, a, a, 0, z, '#e4dccc', '#8a8a86'); W(g, -a, a, a, 1, z, 5, 13, lit(v)); X(g, -a, a, a, 1, z, 5, 13, lit(v + 9)); for (let k = 1; k < 13; k++) { const q = k * z / 13; block(g, -a - 0.0, a, 0.02, a + 0.05, q, 2, '#c06a48'); block(g, a, -0.02, a + 0.05, a, q, 2, '#c06a48'); } block(g, -0.12, -0.12, 0.14, 0.14, z, 6, '#b8a890'); } },
      { n: 'roof garden', f: (g, v) => { shadow(g, -0.4, -0.34, 0.4, 0.34, 0.5); const B = (x0, y0, x1, y1, z, c) => { block(g, x0, y0, x1, y1, 0, z, c, '#6a9a44'); W(g, x0, x1, y1, 2, z - 1, 5, Math.round(z / 6), lit(v)); X(g, y0, y1, x1, 2, z - 1, 5, Math.round(z / 6), lit(v + 6)); }; B(-0.4, -0.36, -0.02, 0.3, 82, '#8a94a4'); B(-0.02, -0.3, 0.4, 0.36, 52, '#c8ccd4'); for (const [u, w, z] of [[-0.28, -0.1, 82], [-0.12, 0.12, 82], [0.12, 0.02, 52], [0.28, 0.2, 52]]) { const [bx, by] = P(u, w, z); yardTree(g, bx, by, 0.42); } } },
    ],
  };
  return { small, big };
})();
const nhBase = townSprite;
townSprite = function (x, y, t) {
  const i = idx(x, y), l = levelOf(t, i), L = civicAt(t, i) ? null : NH.small[l] || NH.big[l]; if (!L) return nhBase(x, y, t);
  const d = Math.floor(hash(x * 31 + 2, y * 17 + 9) * (L.length + 2)), v = (hash(x * 7, y * 3) * 8) | 0; if (d >= L.length) return nhBase(x, y, t); // the old designs stay among them
  return sprite('nh' + l + '_' + d + '_' + v + (l >= 4 ? clim() : ''), TW + 8, 190, 190 - TH / 2 - 4, g => {
    if (l >= 4) return L[d].f(g, v);
    for (const [u, w] of QUARTERS) L[d].f(g, u, w - 0.02, (v * 4 + (u + 0.5) * 2 + (w + 0.5)) | 0);
  });
};

// ---------- the kinds of tree ----------
const crown = (g, x, y, r, c) => { g.fillStyle = shade(c, 0.72); gcirc(g, x + r * 0.3, y + r * 0.25, r); g.fillStyle = c; gcirc(g, x - r * 0.1, y - r * 0.1, r * 0.95); g.fillStyle = shade(c, 1.3); gcirc(g, x - r * 0.4, y - r * 0.45, r * 0.4); };
const treeShade = (g, x, y, s) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 4 * s, y + 1, 7 * s, 3 * s, 0, 0, 7); g.fill(); };
const dots = (g, x, y, r, c, n) => { g.fillStyle = c; for (let k = 0; k < n; k++) { const a = k * 2.4, q = r * Math.sqrt((k + 0.5) / n); g.fillRect(x + Math.cos(a) * q - 0.7, y + Math.sin(a) * q - 0.7, 1.4, 1.4); } };
const STREET_TREES = {
  lime:    (g, x, y, s) => tree(g, x, y, s, false, '#3f8430'),
  maple:   (g, x, y, s) => tree(g, x, y, s, false, '#d08a2a'),
  birch:   (g, x, y, s) => { treeShade(g, x, y, s); g.fillStyle = '#ecece4'; g.fillRect(x - 1.3 * s, y - 13 * s, 2.6 * s, 13 * s); g.fillStyle = '#3a3a38'; for (const k of [3, 7, 10]) g.fillRect(x - 1.3 * s, y - k * s, 1.6 * s, 0.9 * s); crown(g, x, y - 14 * s, 5.6 * s, '#8ab04a'); crown(g, x + 0.5 * s, y - 20 * s, 4 * s, '#96bc54'); },
  fir:     (g, x, y, s) => tree(g, x, y, s, true),
  snowfir: (g, x, y, s) => { tree(g, x, y, s, true); g.fillStyle = '#eef4f8'; for (let j = 0; j < 3; j++) { const w = (5 - j * 1.3) * s, z = y - (9.5 + j * 6.5) * s; g.beginPath(); g.moveTo(x - w, z + 1.5 * s); g.lineTo(x, z - 5.5 * s); g.lineTo(x + w * 0.25, z + 0.5 * s); g.closePath(); g.fill(); } },
  rowan:   (g, x, y, s) => { tree(g, x, y, s * 0.9, false, '#5a8a3a'); dots(g, x, y - 13 * s, 6 * s, '#d8362a', 8); },
  pine:    (g, x, y, s) => { treeShade(g, x, y, s); g.fillStyle = '#a8643a'; g.fillRect(x - 1.3 * s, y - 17 * s, 2.6 * s, 17 * s); g.fillStyle = '#7a4a2c'; g.fillRect(x + 0.3 * s, y - 17 * s, 1 * s, 17 * s); for (const [a, b, r] of [[-4, 16, 4], [4, 17.5, 4], [0, 21, 5]]) { g.fillStyle = '#2c5e38'; g.beginPath(); g.ellipse(x + a * s, y - b * s, r * 1.25 * s, r * 0.75 * s, 0, 0, 7); g.fill(); g.fillStyle = '#437a4a'; g.beginPath(); g.ellipse(x + (a - 1) * s, y - (b + 1) * s, r * 0.8 * s, r * 0.4 * s, 0, 0, 7); g.fill(); } },
  apple:   (g, x, y, s) => { tree(g, x, y, s * 0.85, false, '#e8b8c8'); dots(g, x, y - 12 * s, 6 * s, '#ffffff', 9); },
  palm:    (g, x, y, s) => palm(g, x, y, s * 0.95, 0.4),
  flame:   (g, x, y, s) => { treeShade(g, x, y, s); g.fillStyle = '#6a4a30'; g.fillRect(x - 1.4 * s, y - 11 * s, 2.8 * s, 11 * s); for (const [w, h, c] of [[10, 5, '#3a8a3a'], [9, 4, '#e0452a'], [4.5, 2, '#f58a4a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x - (10 - w) * 0.3 * s, y - (13 + (10 - w) * 0.8) * s, w * s, h * s, 0, 0, 7); g.fill(); } },
  bougain: (g, x, y, s) => { tree(g, x, y, s * 0.85, false, '#c83a8a'); dots(g, x, y - 12 * s, 6 * s, '#f49ac8', 8); },
  cypress: (g, x, y, s) => { treeShade(g, x, y, s * 0.6); g.fillStyle = '#5a3a1e'; g.fillRect(x - s, y - 3 * s, 2 * s, 3 * s); g.fillStyle = '#2c5a34'; g.beginPath(); g.ellipse(x, y - 14 * s, 3.4 * s, 12 * s, 0, 0, 7); g.fill(); g.fillStyle = '#457a48'; g.beginPath(); g.ellipse(x - 1 * s, y - 15 * s, 1.4 * s, 9 * s, 0, 0, 7); g.fill(); },
  olive:   (g, x, y, s) => { treeShade(g, x, y, s); g.fillStyle = '#7a6248'; g.fillRect(x - 1.8 * s, y - 8 * s, 3.6 * s, 8 * s); crown(g, x - 3 * s, y - 11 * s, 4.6 * s, '#8a9a6a'); crown(g, x + 3 * s, y - 13 * s, 4.8 * s, '#94a474'); },
  cactus:  (g, x, y, s) => cactus(g, x, y, s),
};
const CLIM_TREES = { temperate: ['lime', 'birch', 'lime', 'maple'], nordic: ['fir', 'birch', 'snowfir', 'rowan'], archi: ['pine', 'birch', 'apple', 'rowan'], south: ['palm', 'flame', 'palm', 'bougain'], desert: ['palm', 'cypress', 'olive'] };
const YARD_TREE = { temperate: 'lime', nordic: 'fir', archi: 'birch', south: 'palm', desert: 'olive' };
function yardTree(g, x, y, s) { STREET_TREES[YARD_TREE[clim()] || 'lime'](g, x, y, s); }
const STREET_TREE = 0.42; // small beside the houses
const streetTreeSprite = k => sprite('st_' + k, 26, 26, 21, g => STREET_TREES[k](g, 0, 0, STREET_TREE));
// two trees half a tile apart along the street as one picture (dx, dy: from the one to the other on the screen)
const treePairSprite = (k, dx, dy) => sprite('sp_' + k + (dx > 0 ? 'r' : 'l') + (dy > 0 ? 'd' : 'u'), 46, 38, 27, g => { for (const s of dy > 0 ? [-1, 1] : [1, -1]) STREET_TREES[k](g, s * dx / 2, s * dy / 2, STREET_TREE); });

// ---------- where they stand ----------
// A street is a whole row or column of the map, so the trees go on from block to block. On a straight piece of
// street they stand on the grass at its edge, on each side where there is a house or open land.
let stMap = new Map(), stG = null, stAt = 0;
function streetTrees(x, y) { // [kind, dx, dy, dx, dy ...] or null
  const i = idx(x, y); if (!G.road[i] || occ[i] || G.rail[i]) return null;
  if (stMap.has(i)) return stMap.get(i);
  const R = (a, b) => inb(x + a, y + b) && G.road[idx(x + a, y + b)], ew = !!(R(1, 0) || R(-1, 0)), ns = !!(R(0, 1) || R(0, -1)); let out = null;
  if (ew !== ns && hash((ew ? y : x) * 13 + 1, ew ? 5 : 9) < 0.5 && isTownStreet(x, y) && !(typeof bridgeAt === 'function' && bridgeAt(i))) {
    let L = CLIM_TREES[clim()] || CLIM_TREES.temperate; if (clim() === 'desert' && !climGreen(i)) L = ['cactus', 'olive', 'palm'];
    const spots = [];
    for (const s of [-1, 1]) {
      const nx = x + (ew ? 0 : s), ny = y + (ew ? s : 0); if (!inb(nx, ny)) continue; const n = idx(nx, ny), o = occ[n];
      if (G.road[n] || G.rail[n] || G.terrain[n] === 1 || (o && o.k !== 'h')) continue;
      for (const a of [0.25, 0.75]) spots.push(ew ? a : 0.5 + s * 0.455, ew ? 0.5 + s * 0.455 : a);
    }
    if (spots.length) out = [L[Math.floor(hash((ew ? y : x) * 7 + 3, ew ? 11 : 23) * L.length)], ...spots];
  }
  stMap.set(i, out); return out;
}
const stPushCars = pushCars;
pushCars = function (D, vis) {
  stPushCars(D, vis);
  if (cam.z < 0.45) return; // too small to see from far away
  const step = cam.z < 0.8 ? 4 : 2; // every other tree when more of the town is in view
  const now = performance.now(); if (stG !== G || now - stAt > 4000) { stMap.clear(); stG = G; stAt = now; } // the town may have grown
  const tb = screenTiles(cam.x - TW, cam.y - TH, cam.x + vw / cam.z + TW, cam.y + vh / cam.z + 40);
  for (let y = tb.y0; y <= tb.y1; y++) for (let x = tb.x0; x <= tb.x1; x++) {
    if (!G.road[idx(x, y)]) continue;
    const T = streetTrees(x, y); if (!T || !vis(iso(x + 0.5, y + 0.5))) continue;
    const s = streetTreeSprite(T[0]);
    if (step === 2) { // close up: the two on each side together
      for (let k = 1; k < T.length; k += 4) { const a = iso(x + T[k], y + T[k + 1]), b = iso(x + T[k + 2], y + T[k + 3]), mx = x + (T[k] + T[k + 2]) / 2, my = y + (T[k + 1] + T[k + 3]) / 2; D.push({ d: depth(mx, my), s: treePairSprite(T[0], b.x - a.x, b.y - a.y), p: iso(mx, my), t: 1 }); }
    } else for (let k = 1; k < T.length; k += step) { const px = x + T[k], py = y + T[k + 1]; D.push({ d: depth(px, py), s, p: iso(px, py), t: 1 }); }
  }
};
