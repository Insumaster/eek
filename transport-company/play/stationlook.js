'use strict';
// ===================== 🏛️ train stations that grow =====================
// A passenger train station connected to other kinds of stations (hubs.js: h.kinds) gets a bigger look. Only the look: same tiles.
// 1 track:         2 kinds a small house · 3 a brick house with canopies · 4+ canopies along the other side too
// 2 and 3 tracks:  2 kinds a curved glass roof · 3 low houses on both sides · 4 bigger houses · 5 the biggest
// 4 tracks:        3+ kinds one big curved glass roof behind the station building
const RF = { steel: '#e8ecee', dark: '#2f5d50', glass: [200, 226, 238], brick: '#a5543a', stone: '#efe6d2', copper: '#5a9a86' };
function roofSprite(hz, r, w, lvl, endF, endB) { // r = the row as you see it, w = tracks; endF/endB = the end of the station towards you / away
  return sprite(['rf', +hz, r, w, lvl, +endF, +endB].join(), TW + 60, 190, 190 - TH / 2 - 4, g => {
    const Z = 20 + (lvl - 2) * 3, R = [0, 12, 19, 24, 28][w] + (lvl - 2) * 2, p = hz ? (al, ac, z) => P(al, ac, z) : (al, ac, z) => P(ac, al, z);
    const T = ac => (r + 0.5 + ac) / w, arc = ac => Z + R * Math.sin(Math.PI * Math.min(1, Math.max(0, T(ac)))), n = 8;
    const line = (pts, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
    const curve = al => { const o = []; for (let k = 0; k <= n; k++) { const ac = -0.5 + k / n; o.push(p(al, ac, arc(ac))); } return o; };
    const box = (al0, al1, ac0, ac1, z0, h, col, top) => hz ? block(g, al0, ac0, al1, ac1, z0, h, col, top) : block(g, ac0, al0, ac1, al1, z0, h, col, top);
    const gable = al => { // the glass end wall over the trains
      const C = curve(al), base = []; for (let k = n; k >= 0; k--) base.push(p(al, -0.5 + k / n, Z - 2));
      poly(g, C.concat(base), lvl > 2 ? 'rgba(150,190,212,.72)' : 'rgba(190,216,230,.5)');
      for (let k = 0; k <= n; k += 2) { const ac = -0.5 + k / n; line([p(al, ac, Z - 2), p(al, ac, arc(ac))], RF.steel, 0.9); }
      line([p(al, -0.5, Z + R * 0.4), p(al, 0.5, Z + R * 0.4)].map((q, k) => arc(k ? 0.5 : -0.5) > Z + R * 0.4 ? q : p(al, k ? 0.5 : -0.5, arc(k ? 0.5 : -0.5))), RF.steel, 0.9);
      line([p(al, -0.5, Z - 2), p(al, 0.5, Z - 2)], lvl > 2 ? RF.stone : RF.dark, lvl > 2 ? 3 : 2); line(C, lvl > 2 ? RF.brick : RF.dark, lvl > 2 ? 4.5 : 2.6); if (lvl > 2) line(C.map(q => [q[0], q[1] - 2.4]), RF.stone, 1.4);
    };
    for (const s of [-0.5, 0.5]) if ((s < 0 && r === 0) || (s > 0 && r === w - 1)) { // what carries the roof at the sides
      for (const al of [-0.46, 0, 0.46]) box(al - 0.02, al + 0.02, s * 0.96 - 0.02, s * 0.96 + 0.02, 0, Z, RF.dark);
    }
    if (endB) gable(-0.5);
    for (let k = 0; k < n; k++) { // the glass: light on the side of the sun, darker on the other
      const a = -0.5 + k / n, b = a + 1 / n, m = T((a + b) / 2), L = 1.08 - 0.32 * m, c = RF.glass.map(v => Math.min(255, Math.round(v * L)));
      poly(g, [p(-0.5, a, arc(a)), p(0.5, a, arc(a)), p(0.5, b, arc(b)), p(-0.5, b, arc(b))], `rgba(${c},${0.42 + 0.14 * Math.abs(m - 0.5) * 2})`);
    }
    for (let k = 0; k <= n; k += 2) { const ac = -0.5 + k / n; line([p(-0.5, ac, arc(ac)), p(0.5, ac, arc(ac))], 'rgba(232,236,238,.75)', 0.8); }
    for (const al of [-0.5, -0.25, 0, 0.25, 0.5]) line(curve(al), al === 0 || Math.abs(al) === 0.5 ? RF.dark : RF.steel, Math.abs(al) === 0.25 ? 0.9 : 1.6);
    for (const s of [-0.5, 0.5]) if ((s < 0 && r === 0) || (s > 0 && r === w - 1)) line([p(-0.5, s, Z), p(0.5, s, Z)], RF.dark, 2.6); // gutter
    if (endF) {
      gable(0.5);
      const mid = w / 2 - r - 0.5;
      if (lvl > 2 && Math.abs(mid) <= 0.5) { const [x, y] = p(0.51, mid, Z + R * 0.62); g.fillStyle = RF.brick; g.beginPath(); g.arc(x, y, w === 1 ? 4.6 : 6, 0, 7); g.fill(); g.fillStyle = '#f7f3e4'; g.beginPath(); g.arc(x, y, w === 1 ? 3.5 : 4.6, 0, 7); g.fill(); line([[x, y - 2.6], [x, y], [x + 2.4, y + 0.8]], '#222', 1); }
    }
  });
}
function bigRoofParts(st, tx, ty, base, lvl) {
  const kinds = lvl, houses = (st.w || 1) < 4 && kinds > 2;
  if ((st.w || 1) > 3) lvl = 3; else lvl = kinds < 4 ? 2 : kinds === 4 ? 3 : 5; // 2 and 3 tracks: the side houses do the growing
  const L = stationLayout(st, tx, ty), mid = L.a === Math.floor(L.len / 2), hz = railHoriz(tx, ty) !== (ROT % 2 === 1), dir = st.dir || 0;
  const pv = viewDir(dir === 0 ? 2 : 1), av = viewDir(dir === 0 ? 1 : 2), r = pv === 2 || pv === 1 ? L.b : L.w - 1 - L.b, fwd = av === 1 || av === 2, last = L.len - 1;
  const big = L.w > 3, out = []; // 4 tracks keep their station building at one end (a = 0)
  if (big && L.a === 0) { const o = viewDir(dir === 0 ? 3 : 0), front = o === 1 || o === 2; return [{ d: base + 0.55, s: overBuildingSprite(hz, L.b, L.w, front && !trackOut(st, tx, ty)) }]; }
  const end = L.a === last, start = !big && L.a === 0;
  out.push({ d: base + 0.5, s: roofSprite(hz, r, L.w, lvl, fwd ? end : start, fwd ? start : end) });
  if (houses) for (const [on, d] of [[L.b === 0, dir === 0 ? 0 : 3], [L.b === L.w - 1, dir === 0 ? 2 : 1]]) if (on) { const vd = viewDir(d), far = vd === 0 || vd === 3; if (kinds > 3 || mid) out.push({ d: base + (far ? -0.4 : 0.6), s: sideHouseSprite(vd, kinds - 2, mid) }); }
  if (big) for (const [on, d] of [[L.b === 0, dir === 0 ? 0 : 3], [L.b === L.w - 1, dir === 0 ? 2 : 1]]) if (on) { const vd = viewDir(d); out.push({ d: base + (vd === 0 || vd === 3 ? -0.4 : 0.45), s: shedWallSprite(vd) }); }
  return out;
}

// a brick body with stone bands, built from the ground up so that no band covers the wall above it
function bandWall(g, vd, a0, a1, b0, b1, H, bands, t) {
  let z = 0; for (const b of bands.concat([H])) { if (b > z) sideBox(g, vd, a0, a1, b0, b1, z, b - z, RF.brick); if (b < H) sideBox(g, vd, a0 - 0.008, a1 + 0.008, b0 - 0.008, b1 + 0.008, b, t, RF.stone); z = b < H ? b + t : b; }
}
function oneTrackParts(st, tx, ty, base, kinds) {
  const L = stationLayout(st, tx, ty), dir = st.dir || 0, mid = L.a === Math.floor(L.len / 2), out = [], roof = vd => canopySprite(vd, '#7a3b2a');
  const put = (d, f) => { const vd = viewDir(d); out.push({ d: base + (vd === 0 || vd === 3 ? -0.4 : 0.45), s: f(vd) }); };
  if (kinds === 2) { if (mid) put(dir === 0 ? 0 : 3, smallHouseSprite); } else put(dir === 0 ? 0 : 3, mid ? brickHouseSprite : roof);
  put(dir === 0 ? 2 : 1, kinds > 3 ? roof : lampsSprite);
  return out;
}
// The houses along both sides of a 2 or 3 track station: size 1 a low house in the middle, 2 two floors along the whole side, 3 three floors with a wide middle part under a copper roof
function sideHouseSprite(vd, size, mid) {
  return sprite(['shs', vd, size, +mid].join(), TW + 16, 190, 190 - TH / 2 - 4, g => {
    const far = vd === 0 || vd === 3, c0 = 0.2, c1 = 0.5, F = 10, H = [0, 13, 21, 31][size], SL = '#4a4f5a';
    const len = 0.5, box = (a0, a1, b0, b1, z, h, c, t) => sideBox(g, vd, a0, a1, b0, b1, z, h, c, t);
    const face = (a, z, w, h, c, o) => { const f = far ? c0 - (o || 0) : c1 + (o || 0); box(a - w, a + w, f - 0.004, f + 0.004, z, h, c); };
    bandWall(g, vd, -len, len, c0, c1, H, [0, F, 2 * F].slice(0, size), 1.2);
    for (let k = 0; k < size; k++) {
      for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) if (!(mid && (size === 3 || (Math.abs(a) < 0.1 && k === 0)))) face(a, k * F + 3, 0.045, 5, k ? '#f2d488' : '#8fb4c8');
    }
    if (mid && size < 3) { face(0, 1.6, 0.07, 7.5, '#4a2a1a'); face(0, 9, 0.1, 1.2, RF.stone); }
    box(-len - 0.01, len + 0.01, c0 - 0.015, c1 + 0.015, H, 1.5, RF.stone); // cornice and slate roof
    box(-len, len, c0, c1, H + 1.5, 2.2, SL); box(-len + (size === 1 ? 0.05 : 0), len - (size === 1 ? 0.05 : 0), c0 + 0.07, c1 - 0.07, H + 3.7, 2.4, '#3e434d');
    if (size === 1 || !mid) box(-0.26, -0.2, 0.32, 0.38, H + 4, 6, RF.brick, RF.stone);
    if (mid && size === 2) { box(-0.17, 0.17, c0 - 0.01, c1 + 0.01, H, 6, RF.brick); box(-0.18, 0.18, c0 - 0.02, c1 + 0.02, H + 6, 1.4, RF.stone); box(-0.1, 0.1, c0 + 0.03, c1 - 0.03, H + 7.4, 2.5, RF.copper); }
    if (mid && size === 3) { // a wider, taller middle part with a copper roof
      const T = H + 9, e = 0.025; bandWall(g, vd, -0.42, 0.42, c0 - e, c1 + e, T, [0, F, 2 * F, H - 1], 1.2);
      for (let k = 0; k < 3; k++) for (const a of [-0.31, -0.16, 0, 0.16, 0.31]) if (k || a) face(a, k * F + 3, 0.045, 5.5, k ? '#f2d488' : '#8fb4c8', e + 0.004);
      face(0, 1.2, 0.07, 7.5, '#4a2a1a', e + 0.004); for (const a of [-0.31, 0.31]) face(a, H + 2, 0.045, 4.5, '#f2d488', e + 0.004);
      box(-0.44, 0.44, c0 - e - 0.015, c1 + e + 0.015, T, 1.5, RF.stone); box(-0.41, 0.41, c0 - 0.01, c1 + 0.01, T + 1.5, 3, RF.copper); box(-0.36, 0.36, c0 + 0.04, c1 - 0.04, T + 4.5, 2.5, '#4f8a78');
    }
    if (mid && size > 1) { const z = size === 3 ? H + 4.5 : H + 3, e = size === 3 ? 0.035 : 0.01, pts = [sidePt(vd, 0, far ? c0 - e : c1 + e, z)];
      for (const [x, y] of pts) { const q = size === 3 ? 3.3 : 2.6; g.fillStyle = '#f7f3e4'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - q * 0.7); g.moveTo(x, y); g.lineTo(x + q * 0.5, y + 0.4); g.stroke(); } }
  });
}

const plainStation = passStationParts;
passStationParts = function (st, tx, ty, base) {
  const h = stHub(st), k = h ? h.kinds : 1, w = st.w || 1;
  if (k < 2 || (w > 3 && k < 3)) return plainStation(st, tx, ty, base);
  return w === 1 ? oneTrackParts(st, tx, ty, base, k) : bigRoofParts(st, tx, ty, base, k);
};
