'use strict';
// ===================== 🏢 The head office and the offices, drawn anew =====================
// The same 11 + 5 steps as in company.js (same names), with real roofs, framed windows, entrances, signs, gardens
// and parked cars in their bays. Whatever stands on a wall shows on whichever sides are seen.
const HQL = t => {
  const { poly, toW, proj, vis, light, rawBox, S, g } = t.kit, sh = hexShade;
  // the walls seen of a box: cb(f, side) with side 'l' (long, by the garden) or 'e' (the ends)
  const faces = (x, y, w, d, cb) => {
    const o = toW(0, 0);
    for (const [side, a, b, n] of [['l', [x, y], [x + w, y], [0, -1]], ['l', [x, y + d], [x + w, y + d], [0, 1]], ['e', [x, y], [x, y + d], [-1, 0]], ['e', [x + w, y], [x + w, y + d], [1, 0]]]) {
      const q = toW(n[0], n[1]), W = [q[0] - o[0], q[1] - o[1]], r = vis(W); if (r[0] + r[1] <= 0) continue;
      const L = light(W), at = (s, z, out = 0) => { const p = toW(a[0] + (b[0] - a[0]) * s + n[0] * out, a[1] + (b[1] - a[1]) * s + n[1] * out); return proj(p[0], p[1], z); };
      const rect = (s0, s1, z0, z1, c, out) => poly([at(s0, z0, out), at(s1, z0, out), at(s1, z1, out), at(s0, z1, out)], sh(c, L));
      const f = {
        at, rect, L,
        band: (z0, z1, c, out) => rect(0, 1, z0, z1, c, out),
        win: (z0, z1, rows, per, o = {}) => {
          const c = o.c || '#5c7d9c', m = o.m == null ? 0.2 : o.m, s0 = o.s0 || 0, s1 = o.s1 || 1;
          for (let k = 0; k < rows; k++) for (let j = 0; j < per; j++) {
            const ds = (s1 - s0) / per, dz = (z1 - z0) / rows, A = s0 + ds * (j + m), B = s0 + ds * (j + 1 - m), za = z0 + dz * (k + (o.b == null ? 0.22 : o.b)), zb = z0 + dz * (k + (o.t == null ? 0.82 : o.t));
            const warm = hash(k * 7 + j * 3 + (side === 'l' ? 1 : 5), per * 5 + rows) < (o.lit == null ? 0.3 : o.lit), e = 0.12 * ds;
            if (o.fr) rect(A - e, B + e, za - 0.9, zb + 0.9, o.fr);
            poly([at(A, za), at(B, za), at(B, zb), at(A, zb)], sh(warm ? '#ffe9a0' : c, warm ? 0.7 + L * 0.35 : L + 0.12));
            if (o.arch) { const p = at((A + B) / 2, zb + (at(0, 0).y - at(0, 1).y > 0 ? 2.2 : 2.2)); poly([at(A, zb), p, at(B, zb)], sh(warm ? '#ffe9a0' : c, L + 0.12)); }
          }
        },
        door: (s, w, h, c, c2) => { rect(s - w, s + w, 0, h + 1.2, c2 || '#f2ecdc'); rect(s - w * 0.72, s + w * 0.72, 0, h, c); },
        awn: (s0, s1, z, c1, c2, out = 0.07) => { const n = 6; for (let k = 0; k < n; k++) { const A = s0 + (s1 - s0) * k / n, B = s0 + (s1 - s0) * (k + 1) / n; poly([at(A, z + 3), at(B, z + 3), at(B, z, out), at(A, z, out)], sh(k % 2 ? c2 : c1, L + 0.2)); } },
        slab: (s0, s1, z, h, c, out = 0.07) => { poly([at(s0, z + h), at(s1, z + h), at(s1, z + h, out), at(s0, z + h, out)], sh(c, 1.1)); rect(s0, s1, z, z + h, c, out); },
        sign: (s0, s1, z0, z1, c = SIGN) => { rect(s0, s1, z0, z1, '#f4efdf', 0.01); poly([at(s0 + 0.02, z0 + 0.8, 0.012), at(s1 - 0.02, z0 + 0.8, 0.012), at(s1 - 0.02, z1 - 0.8, 0.012), at(s0 + 0.02, z1 - 0.8, 0.012)], sh(c, L + 0.25)); const m = (s0 + s1) / 2, w = (s1 - s0) * 0.3; poly([at(m - w, (z0 + z1) / 2 - 0.6, 0.014), at(m + w, (z0 + z1) / 2 - 0.6, 0.014), at(m + w, (z0 + z1) / 2 + 0.7, 0.014), at(m - w, (z0 + z1) / 2 + 0.7, 0.014)], '#fff6d8'); },
      };
      cb(f, side);
    }
  };
  const wall = (x, y, w, d, z, h, c, dec, top) => t.item(x, y, w, d, z, z + h, () => { rawBox(x, y, w, d, z, h, c, top); if (dec) faces(x, y, w, d, dec); });
  // a sloped roof: ins = how far the ridge is drawn in at the ends (0: a gable, more: hipped); flat on top with cap
  const roof = (x, y, w, d, z, h, col, o = {}) => t.item(x, y, w, d, z, z + h, () => {
    const i = o.ins == null ? 0.2 : o.ins, m = o.cap == null ? d / 2 : o.cap, q = (a, b, c) => { const p = toW(a, b); return proj(p[0], p[1], c); };
    const A = [x + i, y + m, z + h], B = [x + w - i, y + m, z + h], C = [x + w - i, y + d - m, z + h], D = [x + i, y + d - m, z + h];
    const N = [[[0, -1], [x, y], [x + w, y], B, A], [[0, 1], [x, y + d], [x + w, y + d], C, D], [[-1, 0], [x, y], [x, y + d], D, A], [[1, 0], [x + w, y], [x + w, y + d], C, B]], o0 = toW(0, 0), F = [];
    for (const [n, a, b, c, e] of N) { const p = toW(n[0], n[1]), W = [p[0] - o0[0], p[1] - o0[1]], r = vis(W), end = n[0] !== 0; F.push([r[0] + r[1], () => poly([q(a[0], a[1], z), q(b[0], b[1], z), q(...c), q(...e)], end && i === 0 ? sh(o.wall || '#e8e0d0', light(W)) : sh(col, light(W) + 0.18))]); }
    F.sort((a, b) => a[0] - b[0]).forEach(f => f[1]());
    if (o.cap != null) poly([q(...A), q(...B), q(...C), q(...D)], sh(o.top || col, 1.12));
  });
  const tree = (x, y, s = 0.4, kind) => t.item(x - 0.04, y - 0.04, 0.08, 0.08, 0, 14 * s, () => { const p = t.kit.P(x, y, 0); g.save(); g.translate(p.x, p.y); g.scale(S, S); (kind && typeof STREET_TREES !== 'undefined' ? STREET_TREES[kind] : yardTree)(g, 0, 0, s); g.restore(); });
  const hedge = (x, y, w, d, h = 3.5) => t.box(x, y, w, d, 0, h, '#3f7a34', '#5a9a48');
  const car = (x, y, c) => t.item(x, y, 0.12, 0.25, 0, 6.4, () => { // parked nose in, in a bay
    rawBox(x + 0.005, y + 0.03, 0.11, 0.19, 0.2, 1.4, '#1e1e20'); rawBox(x, y, 0.12, 0.25, 1.3, 2.4, c, sh(c, 1.2)); rawBox(x + 0.012, y + 0.06, 0.096, 0.13, 3.7, 2.2, '#8fb4d0', sh(c, 1.25));
  });
  const COLS = ['#c8402a', '#3a6a9a', '#e8e4da', '#2e3034', '#3a8a5a', '#d8a030'];
  // a car park from x to the end: bays along both sides, cars in some of them
  const park = (x, w, n, take, paint = true) => { for (const [row, y] of [[0, 0.05], [1, 0.67]]) { if (paint) for (let k = 0; k <= n; k++) t.ground(x + k * w / n - 0.006, y, 0.014, 0.28, '#e8e8e0'); for (let k = 0; k < n; k++) { const c = take[row * n + k]; if (c != null && c >= 0) car(x + (k + 0.5) * w / n - 0.06, y + 0.02, COLS[c]); } } };
  const lamp = (x, y) => t.item(x, y, 0.01, 0.01, 0, 15, () => { const p = t.kit.P(x, y, 0); g.fillStyle = '#3a3a3a'; g.fillRect(p.x - 0.6 * S, p.y - 14 * S, 1.2 * S, 14 * S); g.fillStyle = '#ffe9a0'; g.fillRect(p.x - 1.6 * S, p.y - 16 * S, 3.2 * S, 2.6 * S); });
  const vent = (x, y, z, c = '#9a9ea4') => { t.box(x, y, 0.12, 0.1, z, 4, c); t.box(x + 0.16, y + 0.02, 0.07, 0.07, z, 3, '#b8bcc0'); };
  const parapet = (x, y, w, d, z, h, c, floor) => t.box(x - 0.02, y - 0.02, w + 0.04, d + 0.04, z, h, c, floor || sh(c, 1.1));
  return Object.assign({}, t, { faces, wall, roof, tree, hedge, car, park, lamp, vent, parapet });
};
const GRASS = '#5f9a3c', PATH = '#cfc2a2', STONE = '#d8ccb2', BRICK = '#a8553f', TILE = '#b8553a', SLATE = '#4e5a68';
const HQ_NEW = [
  // 1 wooden house
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.05, 0.4, 0.95, 0.2, PATH); t.ground(1.25, 0.15, 0.35, 0.7, PATH);
    t.wall(0.3, 0.22, 0.75, 0.56, 0, 13, '#a87444', (f, s) => { for (let z = 2; z < 13; z += 2.2) f.band(z, z + 0.5, '#8a5a32'); f.band(0, 1.6, '#8a8478'); if (s === 'l') { f.win(3, 12, 1, 4, { fr: '#f2ecdc', lit: 0.6 }); } else { f.door(0.5, 0.13, 9, '#4a7a4a'); f.sign(0.2, 0.8, 11.2, 15.4); } });
    t.roof(0.24, 0.14, 0.87, 0.72, 13, 14, '#8a3e2c', { ins: 0, wall: '#a87444' }); t.box(0.45, 0.3, 0.08, 0.08, 18, 11, '#8a8478', '#5a5650'); t.tree(0.14, 0.2, 0.5); t.tree(0.14, 0.82, 0.42); t.car(1.36, 0.16, '#2e3034'); t.hedge(1.92, 0.05, 0.05, 0.3); t.hedge(1.92, 0.65, 0.05, 0.3); },
  // 2 two-storey wooden house
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.12, 0.06, 0.84, 0.88, GRAVEL);
    t.wall(0.18, 0.18, 0.82, 0.64, 0, 24, '#e0b85a', (f, s) => { f.band(0, 2, '#8a8478'); f.band(12, 13, '#f8f2e2'); f.rect(0, 0.04, 2, 24, '#f8f2e2'); f.rect(0.96, 1, 2, 24, '#f8f2e2'); if (s === 'l') { f.win(13, 23, 1, 4, { fr: '#f8f2e2' }); f.win(3, 12, 1, 4, { fr: '#f8f2e2', lit: 0.6 }); } else { f.win(13, 23, 1, 3, { fr: '#f8f2e2' }); f.win(3, 12, 1, 3, { fr: '#f8f2e2' }); f.door(0.5, 0.13, 9.5, '#8a3a2c', '#f8f2e2'); f.slab(0.3, 0.7, 10.6, 1.4, '#f8f2e2', 0.1); } });
    t.roof(0.12, 0.1, 0.94, 0.8, 24, 15, '#6a4034', { ins: 0, wall: '#e0b85a' }); t.box(0.35, 0.28, 0.09, 0.09, 30, 13, '#a8553f', '#5a5650'); t.tree(0.08, 0.5, 0.45); t.park(1.16, 0.78, 4, [3, -1, -1, 0, -1, 1, -1, -1], false); t.hedge(1.05, 0.02, 0.9, 0.035); },
  // 3 white house with a big gravel parking
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.02, 0.03, 0.96, 0.94, GRAVEL);
    t.wall(0.12, 0.16, 0.84, 0.68, 0, 15, '#f2ead8', (f, s) => { f.band(0, 2, '#a89c88'); if (s === 'l') { f.win(3, 14, 1, 5, { fr: '#8a5a3a', lit: 0.5 }); f.awn(0.05, 0.95, 11.5, '#c8402a', '#f8f2e2'); } else { f.win(3, 14, 1, 2, { fr: '#8a5a3a', s0: 0.02, s1: 0.34 }); f.win(3, 14, 1, 2, { fr: '#8a5a3a', s0: 0.66, s1: 0.98 }); f.door(0.5, 0.12, 9.5, '#2a5a9a'); f.sign(0.2, 0.8, 12.4, 17.4); } });
    t.roof(0.06, 0.08, 0.96, 0.84, 15, 12, TILE, { ins: 0.3 }); t.box(0.5, 0.46, 0.08, 0.08, 23, 9, '#f2ead8', '#5a5650'); t.park(1.08, 0.86, 5, [1, -1, 0, 3, -1, -1, 4, 2, -1, 5], false); t.hedge(0.02, 0.05, 0.04, 0.9); },
  // 4 two-storey brick office
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.12, 0.03, 0.86, 0.94, GRAVEL);
    t.wall(0.1, 0.12, 0.96, 0.76, 0, 27, BRICK, (f, s) => { f.band(0, 2.5, STONE); f.band(13.5, 14.8, STONE); f.band(25.6, 27, STONE); if (s === 'l') { f.win(3, 13.5, 1, 6, { fr: '#f2ecdc' }); f.win(15, 26, 1, 6, { fr: '#f2ecdc' }); } else { f.win(15, 26, 1, 4, { fr: '#f2ecdc' }); f.win(3, 13.5, 1, 4, { fr: '#f2ecdc' }); f.door(0.5, 0.13, 9.5, '#2e4a3a'); f.slab(0.28, 0.72, 11, 1.6, STONE, 0.1); f.sign(0.22, 0.78, 13.2, 17.6); } });
    t.roof(0.05, 0.06, 1.06, 0.88, 27, 11, SLATE, { ins: 0.3, cap: 0.3, top: '#6a7684' }); t.box(0.3, 0.3, 0.08, 0.1, 32, 11, BRICK, '#5a5650'); t.box(0.78, 0.6, 0.08, 0.1, 32, 11, BRICK, '#5a5650'); t.park(1.16, 0.8, 4, [3, 1, -1, 2, 0, -1, 3, -1], false); t.tree(0.04, 0.05, 0.4); t.hedge(0.1, 0.92, 0.9, 0.05); },
  // 5 brick office with a tarmac parking
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.14, 0, 0.86, 1, ASPH);
    t.wall(0.08, 0.1, 1.0, 0.8, 0, 33, BRICK, (f, s) => { f.band(0, 13, STONE); f.band(13, 14.4, '#efe6d0'); if (s === 'l') { f.win(1.5, 13, 1, 5, { m: 0.12, lit: 0.6, c: '#6a92b0' }); f.win(15, 32, 1, 5, { fr: '#f2ecdc', m: 0.24, arch: 1, t: 0.72 }); f.awn(0.04, 0.96, 10.6, '#2a5a9a', '#f4efdf'); } else { f.win(15, 32, 1, 4, { fr: '#f2ecdc', m: 0.24, arch: 1, t: 0.72 }); f.win(1.5, 13, 1, 4, { m: 0.12, lit: 0.6, c: '#6a92b0' }); f.door(0.5, 0.13, 10, '#2a4a6a'); } });
    t.parapet(0.08, 0.1, 1.0, 0.8, 33, 4, '#efe6d0', '#8a8278'); t.wall(0.3, 0.02 + 0.28, 0.56, 0.4, 37, 9, '#efe6d0', f => f.sign(0.1, 0.9, 38, 45)); t.park(1.2, 0.78, 4, [3, 1, -1, 0, -1, 0, 2, -1]); t.tree(0.04, 0.95, 0.4); t.tree(0.55, 0.95, 0.4); t.tree(1.06, 0.95, 0.4); t.lamp(1.17, 0.5); },
  // 6 three-storey office
  t => { t.ground(0, 0, 2, 1, GRASS); t.ground(1.22, 0, 0.78, 1, ASPH);
    t.wall(0.08, 0.08, 1.06, 0.84, 0, 48, '#b0604a', (f, s) => { f.band(0, 15, STONE); f.band(15, 16.4, '#efe6d0'); f.band(31, 32, '#efe6d0'); f.win(1, 15, 1, s === 'l' ? 6 : 4, { arch: 1, t: 0.7, c: '#6a92b0', lit: 0.5 }); f.win(16, 47, 2, s === 'l' ? 6 : 4, { fr: '#f2ecdc' }); f.rect(0, 0.035, 15, 48, '#efe6d0'); f.rect(0.965, 1, 15, 48, '#efe6d0'); if (s === 'e') { f.door(0.5, 0.13, 11, '#2a4a6a'); f.slab(0.3, 0.7, 13, 1.6, '#efe6d0', 0.1); f.sign(0.2, 0.8, 29.4, 34); } });
    t.parapet(0.08, 0.08, 1.06, 0.84, 48, 3, '#efe6d0', '#8a8278'); t.roof(0.16, 0.16, 0.9, 0.68, 51, 11, SLATE, { ins: 0.14, cap: 0.16, top: '#6a7684' }); t.flag(0.6, 0.5, 62, '#c8402a'); t.park(1.28, 0.68, 4, [3, 1, -1, -1, 0, -1, -1, 2]); for (const x of [0.2, 0.6, 1.0]) t.tree(x, 0.97, 0.36); t.lamp(1.2, 0.5); },
  // 7 four-storey stone office
  t => { t.ground(0, 0, 2, 1, '#c4baa4'); t.ground(1.28, 0, 0.72, 1, ASPH);
    t.wall(0.06, 0.08, 1.14, 0.84, 0, 58, '#dccfb4', (f, s) => { f.band(0, 14, '#c4b698'); f.band(14, 15.6, '#f2ead6'); f.band(56, 58, '#f2ead6'); f.win(1, 14, 1, s === 'l' ? 7 : 5, { arch: 1, t: 0.7, lit: 0.5 }); f.win(16, 56, 3, s === 'l' ? 7 : 5, { fr: '#f2ead6', c: '#4c6a86' }); if (s === 'e') { f.rect(0.26, 0.74, 0, 34, '#efe6d0', 0.05); for (const q of [0.3, 0.43, 0.57, 0.7]) f.rect(q - 0.03, q + 0.03, 0, 30, '#fffaf0', 0.09); f.door(0.5, 0.07, 12, '#5a3a24'); poly3(f, 0.22, 0.78, 33, 43, '#efe6d0', 0.09); } });
    t.roof(0.04, 0.06, 1.18, 0.88, 58, 13, '#4a8a7a', { ins: 0.13, cap: 0.13, top: '#6aa898' }); t.box(0.52, 0.4, 0.22, 0.2, 71, 7, '#efe6d0', '#4a8a7a'); t.flag(0.63, 0.5, 78, '#c8402a'); t.park(1.34, 0.62, 3, [3, -1, 2, -1, 1, -1]); t.hedge(0.08, 0.95, 1.1, 0.035); t.lamp(1.25, 0.12); t.lamp(1.25, 0.88); },
  // 8 six-storey head office, stepped
  t => { t.ground(0, 0, 2, 1, '#c4baa4'); t.ground(1.42, 0, 0.58, 1, ASPH);
    const st = (n, z0, z1, rows) => (f, s) => { const per = Math.max(3, Math.round(n * (s === 'l' ? 1 : 0.7))); f.win(z0, z1, rows, per, { m: 0.26, b: 0.06, t: 0.94, c: '#4c6a86' }); for (let k = 0; k <= per; k++) f.rect(Math.max(0, k / per - 0.02), Math.min(1, k / per + 0.02), z0, z1 + 2, '#f6eeda'); };
    t.wall(0.04, 0.05, 1.32, 0.9, 0, 30, '#d4c4a4', (f, s) => { f.band(0, 3, '#8a7a64'); st(8, 14, 28, 1)(f, s); f.win(3, 14, 1, s === 'l' ? 8 : 5, { m: 0.14, lit: 0.6 }); if (s === 'e') { f.door(0.5, 0.1, 11, '#c8a040', '#8a7a64'); f.slab(0.3, 0.7, 13, 2, '#c8a040', 0.12); } });
    t.wall(0.16, 0.13, 1.08, 0.74, 30, 46, '#dccfb0', st(6, 31, 73, 4)); t.wall(0.34, 0.24, 0.72, 0.52, 76, 18, '#e4d8bc', st(4, 77, 91, 1)); t.roof(0.32, 0.22, 0.76, 0.56, 94, 13, '#4a8a7a', { ins: 0.24, cap: 0.24, top: '#c8a040' }); t.flag(0.7, 0.5, 107, '#c8402a');
    t.park(1.46, 0.5, 3, [3, -1, 1, 2, -1, -1]); t.tree(0.22, 0.97, 0.34); t.tree(1.2, 0.97, 0.34); t.lamp(1.4, 0.5); },
  // 9 eight-storey office
  t => { t.ground(0, 0, 2, 1, '#b8b4aa');
    t.wall(1.3, 0.1, 0.62, 0.8, 0, 22, '#e4e2da', (f) => { f.win(2, 21, 1, 5, { m: 0.05, b: 0.05, t: 0.9, c: '#6aa0bc', lit: 0.35 }); }, '#5f9a3c'); for (const [x, y] of [[1.45, 0.28], [1.75, 0.3], [1.72, 0.7]]) t.item(x - 0.03, y - 0.03, 0.06, 0.06, 22, 30, () => { const p = t.kit.P(x, y, 22), g = t.kit.g, S = t.kit.S; g.fillStyle = '#3f7a34'; g.beginPath(); g.arc(p.x, p.y - 3 * S, 3.6 * S, 0, 7); g.fill(); g.fillStyle = '#5fa04a'; g.beginPath(); g.arc(p.x - S, p.y - 4 * S, 2.2 * S, 0, 7); g.fill(); });
    t.wall(0.08, 0.08, 1.2, 0.84, 0, 116, '#eae6dc', (f, s) => { f.win(0, 13, 1, 5, { m: 0.05, b: 0.05, t: 0.95, c: '#6aa0bc', lit: 0.6 }); for (let k = 0; k < 7; k++) { const z = 15 + k * 14.2; f.rect(0.04, 0.96, z + 3, z + 11.5, '#4f86a8'); for (let j = 0; j < 7; j++) if (hash(k * 5 + j, s === 'l' ? 3 : 9) < 0.28) f.rect(0.05 + j * 0.13, 0.05 + j * 0.13 + 0.11, z + 3.6, z + 11, '#ffe9a0'); for (let j = 1; j < 7; j++) f.rect(0.04 + j * 0.131, 0.05 + j * 0.131, z + 3, z + 11.5, '#dcd8cc'); } if (s === 'e') { f.door(0.5, 0.1, 10, '#2a4a6a'); } f.slab(0.2, 0.8, 12.4, 1.8, '#2a5a9a', 0.12); });
    t.parapet(0.08, 0.08, 1.2, 0.84, 116, 3, '#d4d0c4', '#8a8e94'); t.wall(0.35, 0.28, 0.6, 0.44, 119, 11, '#e4e2da', f => f.sign(0.08, 0.92, 120.5, 128.5)); t.vent(1.02, 0.2, 119); t.flag(0.65, 0.5, 130, '#c8402a'); t.tree(0.2, 0.97, 0.34); t.tree(0.7, 0.97, 0.34); t.tree(1.2, 0.97, 0.34); },
  // 10 glass tower
  t => { t.ground(0, 0, 2, 1, '#b8b4aa');
    const glass = (z0, z1, rows, c) => (f, s) => { const per = s === 'l' ? 7 : 5; for (let k = 0; k < rows; k++) { const a = z0 + (z1 - z0) * k / rows, b = z0 + (z1 - z0) * (k + 1) / rows; for (let j = 0; j < per; j++) { const h = hash(k * 3 + j, s === 'l' ? 2 : 8); f.rect(j / per + 0.012, (j + 1) / per - 0.012, a + 0.9, b, h < 0.13 ? '#ffe9a0' : hexHex(c, 0.95 + (k / rows) * 0.45 + h * 0.14)); } } };
    t.wall(0.05, 0.05, 1.9, 0.9, 0, 18, '#e4e2da', (f, s) => { f.win(1, 16, 1, s === 'l' ? 9 : 5, { m: 0.06, b: 0.05, t: 0.95, c: '#6aa0bc', lit: 0.5 }); }, '#c8c4ba'); t.ground(1.4, 0.1, 0.5, 0.8, GRASS);
    t.box(1.46, 0.14, 0.42, 0.72, 18, 1, '#5f9a3c', '#6fae4a'); t.wall(0.2, 0.1, 1.15, 0.8, 18, 130, '#2f5f80', glass(18, 148, 17, '#3f7ea4')); t.wall(0.2, 0.1, 0.75, 0.8, 148, 24, '#2f5f80', glass(148, 172, 3, '#4f96bc')); t.box(1.0, 0.15, 0.3, 0.7, 148, 1.2, '#5f9a3c', '#6fae4a');
    t.parapet(0.2, 0.1, 0.75, 0.8, 172, 3, '#dfe6ea', '#9ab0bc'); t.wall(0.38, 0.3, 0.4, 0.4, 175, 8, '#dfe6ea', f => f.sign(0.05, 0.95, 176, 182)); t.vent(0.24, 0.16, 175); t.item(0.57, 0.5, 0.01, 0.01, 183, 206, () => { const p = t.kit.P(0.57, 0.5, 183), g = t.kit.g, S = t.kit.S; g.fillStyle = '#d8dce0'; g.fillRect(p.x - 0.8 * S, p.y - 22 * S, 1.6 * S, 22 * S); g.fillStyle = '#e8402a'; g.fillRect(p.x - 1.2 * S, p.y - 23 * S, 2.4 * S, 2.4 * S); }); },
  // 11 skyscraper with the logo
  t => { t.ground(0, 0, 2, 1, '#b8b4aa');
    const gl = (z0, z1, rows, c, per0) => (f, s) => { const per = s === 'l' ? per0 : Math.max(3, per0 - 2); for (let k = 0; k < rows; k++) { const a = z0 + (z1 - z0) * k / rows, b = z0 + (z1 - z0) * (k + 1) / rows; for (let j = 0; j < per; j++) { const h = hash(k * 3 + j, s === 'l' ? 4 : 6); f.rect(j / per + 0.012, (j + 1) / per - 0.012, a + 0.9, b, h < 0.13 ? '#ffe9a0' : hexHex(c, 0.9 + (k / rows) * 0.4 + h * 0.14)); } } for (const q of [0, 0.485, 0.97]) f.rect(q, q + 0.03, z0, z1, '#d8b04a'); };
    t.wall(0.05, 0.05, 1.9, 0.9, 0, 22, '#e8e2d2', (f, s) => { f.win(1, 19, 1, s === 'l' ? 9 : 5, { m: 0.08, b: 0.05, t: 0.95, c: '#6aa0bc', lit: 0.55 }); f.band(19.6, 22, '#d8b04a'); }, '#c8c4ba');
    t.box(1.5, 0.14, 0.4, 0.72, 22, 1, '#5f9a3c', '#6fae4a'); t.wall(0.16, 0.1, 1.3, 0.8, 22, 86, '#24506e', gl(22, 108, 11, '#2f6e94', 8)); t.wall(0.26, 0.15, 1.1, 0.7, 108, 70, '#24506e', gl(108, 178, 9, '#3a80a8', 7)); t.wall(0.38, 0.21, 0.86, 0.58, 178, 42, '#24506e', gl(178, 220, 5, '#4a96bc', 5));
    t.wall(0.44, 0.24, 0.74, 0.52, 220, 14, '#e8e2d2', f => { f.rect(0.06, 0.94, 221.5, 232.5, '#d8b04a', 0.02); f.rect(0.12, 0.88, 223, 231, '#1e3a5a', 0.022); f.rect(0.3, 0.7, 225.6, 228.4, '#ffe9a0', 0.024); }, '#8a8e94'); t.pad(0.81, 0.5, 234.4); },
];
function poly3(f, a, b, z0, z1, c, out) { const m = (a + b) / 2, g = f.at; HQL.tri(g(a, z0, out), g(b, z0, out), g(m, z1, out), hexShade(c, f.L + 0.08)); }
function hexHex(c, k) { const n = parseInt(c.slice(1), 16), q = s => Math.min(255, ((n >> s) & 255) * k | 0).toString(16).padStart(2, '0'); return '#' + q(16) + q(8) + q(0); }
const OFFICE_NEW = [
  t => { t.ground(0, 0, 1, 1, GRASS); t.ground(0.6, 0.1, 0.38, 0.8, GRAVEL);
    t.wall(0.08, 0.16, 0.48, 0.68, 0, 16, '#ecdcb8', (f, s) => { f.band(0, 2, '#a89c88'); f.win(2.5, 14, 1, 3, { fr: '#8a5a3a', m: 0.16, lit: 0.6 }); f.awn(0.04, 0.96, 11, '#c8402a', '#f8f2e2'); if (s === 'e') f.door(0.5, 0.11, 9.5, '#3a6a4a'); }); t.roof(0.03, 0.1, 0.58, 0.8, 16, 10, TILE, { ins: 0.16 }); t.car(0.72, 0.16, '#2e3034'); t.tree(0.9, 0.86, 0.38); },
  t => { t.ground(0, 0, 1, 1, GRASS); t.ground(0.6, 0.04, 0.38, 0.92, GRAVEL);
    t.wall(0.06, 0.1, 0.5, 0.8, 0, 19, '#d8a878', (f, s) => { f.band(0, 2.4, STONE); f.band(17, 19, '#f2ead6'); f.win(2.5, 16, 1, s === 'l' ? 3 : 4, { fr: '#f2ead6', m: 0.14, lit: 0.6 }); f.awn(0.04, 0.96, 12.4, '#2a5a9a', '#f4efdf'); if (s === 'e') f.door(0.5, 0.1, 10, '#2a4a6a'); }); t.parapet(0.06, 0.1, 0.5, 0.8, 19, 3, '#f2ead6', '#8a8278'); t.wall(0.16, 0.3, 0.3, 0.4, 22, 7, '#f2ead6', f => f.sign(0.06, 0.94, 22.6, 28.4)); t.car(0.72, 0.08, '#3a6a9a'); t.car(0.72, 0.66, '#c8402a'); },
  t => { t.ground(0, 0, 1, 1, GRASS); t.ground(0.64, 0, 0.36, 1, ASPH);
    t.wall(0.05, 0.08, 0.54, 0.84, 0, 32, '#dccfb4', (f, s) => { f.band(0, 13, '#c4b698'); f.band(13, 14.4, '#f2ead6'); f.win(1.5, 13, 1, s === 'l' ? 3 : 4, { m: 0.12, lit: 0.6, c: '#6a92b0' }); f.win(15, 31, 1, s === 'l' ? 3 : 4, { fr: '#f2ead6', arch: 1, t: 0.72, m: 0.24 }); if (s === 'e') { f.door(0.5, 0.1, 10.5, '#2a4a6a'); f.sign(0.2, 0.8, 12, 16.4); } }); t.roof(0.02, 0.05, 0.6, 0.9, 32, 11, SLATE, { ins: 0.14, cap: 0.16, top: '#6a7684' }); t.park(0.68, 0.3, 2, [0, -1, -1, 3]); t.tree(0.08, 0.96, 0.32); },
  t => { t.ground(0, 0, 1, 1, '#c4baa4'); t.ground(0.7, 0, 0.3, 1, ASPH);
    t.wall(0.05, 0.06, 0.6, 0.88, 0, 48, '#b0604a', (f, s) => { f.band(0, 15, STONE); f.band(15, 16.4, '#efe6d0'); f.win(1, 15, 1, s === 'l' ? 3 : 4, { arch: 1, t: 0.7, c: '#6a92b0', lit: 0.6 }); f.win(16, 47, 2, s === 'l' ? 3 : 4, { fr: '#f2ecdc', m: 0.24 }); f.rect(0, 0.05, 15, 48, '#efe6d0'); f.rect(0.95, 1, 15, 48, '#efe6d0'); if (s === 'e') { f.door(0.5, 0.1, 11, '#2a4a6a'); f.sign(0.16, 0.84, 29, 34); } }); t.parapet(0.05, 0.06, 0.6, 0.88, 48, 3.5, '#efe6d0', '#8a8278'); t.box(0.22, 0.32, 0.26, 0.34, 51, 7, '#b0604a', SLATE); t.flag(0.35, 0.5, 58, '#c8402a'); t.park(0.72, 0.26, 2, [1, -1, -1, 2]); },
  t => { t.ground(0, 0, 1, 1, '#b8b4aa');
    const gl = (z0, z1, rows) => (f, s) => { for (let k = 0; k < rows; k++) { const a = z0 + (z1 - z0) * k / rows, b = z0 + (z1 - z0) * (k + 1) / rows; for (let j = 0; j < 5; j++) { const h = hash(k * 3 + j, s === 'l' ? 2 : 8); f.rect(j / 5 + 0.015, (j + 1) / 5 - 0.015, a + 0.9, b, h < 0.15 ? '#ffe9a0' : hexHex('#3f7ea4', 0.95 + (k / rows) * 0.4 + h * 0.14)); } } };
    t.wall(0.05, 0.05, 0.9, 0.9, 0, 14, '#e4e2da', f => { f.win(1, 13, 1, 5, { m: 0.06, b: 0.05, t: 0.95, c: '#6aa0bc', lit: 0.5 }); }, '#6fae4a'); t.wall(0.14, 0.14, 0.72, 0.72, 14, 78, '#2f5f80', gl(14, 92, 9)); t.parapet(0.14, 0.14, 0.72, 0.72, 92, 3, '#dfe6ea', '#9ab0bc'); t.wall(0.28, 0.28, 0.44, 0.44, 95, 9, '#dfe6ea', f => f.sign(0.05, 0.95, 96, 103)); t.vent(0.18, 0.18, 95); },
];
HQ_NEW.forEach((f, k) => { HQ_STEPS[k].d = t => { HQL.tri = (a, b, c, col) => t.kit.poly([a, b, c], col); f(HQL(t)); }; });
OFFICE_NEW.forEach((f, k) => { OFFICE_STEPS[k].d = t => f(HQL(t)); });
