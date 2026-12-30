'use strict';
// ===================== 🖼️ Cars and wagons as ready pictures (speed) =====================
// Every car and wagon used to be drawn line by line in every frame – half the time of a frame on an old phone.
// Now each kind is drawn once per direction, turn of the map and zoom step, and the picture is used again.
// What moves by itself (steam, sparks at a pantograph) is still drawn every time.
const VS_ANG = 72;            // directions round the circle (5 degrees)
const VS_MAX = 6e6;           // at most this many pixels are kept (about 24 MB), then it starts over
const vsCache = new Map(); let vsPix = 0;
const vsAngle = a => Math.round(a / (Math.PI * 2) * VS_ANG);
// pixels in the picture per unit on the map: a few fixed steps, at least as sharp as the screen
const vsScale = k => Math.pow(2, Math.ceil(Math.log2(Math.max(0.1, k)) * 2 - 0.01) / 2);
// key: what it looks like; w, up, dn: how far the picture reaches from the point; k: the scale it is shown in now
function vsDraw(key, cx, cy, a, w, up, dn, k, draw) {
  const q = vsAngle(a), S = vsScale(k), id = key + '|' + ((q % VS_ANG) + VS_ANG) % VS_ANG + '|' + ROT + '|' + S, p = iso(cx, cy);
  let c = vsCache.get(id);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.ceil(w * 2 * S); c.height = Math.ceil((up + dn) * S);
    if (vsPix > VS_MAX) { vsCache.clear(); vsPix = 0; }
    vsPix += c.width * c.height; vsCache.set(id, c);
    const main = ctx, g = c.getContext('2d'); g.setTransform(S, 0, 0, S, (w - p.x) * S, (up - p.y) * S);
    ctx = g; try { draw(q / VS_ANG * Math.PI * 2); } finally { ctx = main; }
  }
  const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, p.x - w, p.y - up, c.width / S, c.height / S);
  ctx.imageSmoothingEnabled = s;
}
const vsCar = drawCar;
drawCar = function (px, py, dir, c) {
  vsDraw((c.van ? 'v' : 'c') + c.col, px, py, dir, 14, 14, 10, cam.z * dpr, a => vsCar(px, py, a, c));
};
const vsWagon = drawWagon;
drawWagon = function (cx, cy, a, v, look, k) {
  if ((look.mirror || look.twin) && k === v.wagons) return vsWagon(cx, cy, a, v, look, k); // a cab with a pantograph
  const c = v.mix ? (v.mix[k - 1] || v.cargo) : v.cargo, tender = k === 0 && look.tender;
  const full = tender || look.fixed ? 0 : (v.mix ? mixLoaded(v, k - 1) : v.load > (k - 1) * capOf(v) / Math.max(1, v.wagons) + 0.5) ? 1 : 0;
  vsDraw('w' + look.name + '|' + (tender ? 'T' : look.fixed ? 'F' : c + full), cx, cy, a, 32, 32, 20, cam.z * dpr * VEH_SCALE, b => vsWagon(cx, cy, b, v, look, k));
};
// the blue fences along the track: one picture for each shape
const vsFence = drawFence;
drawFence = function (pts) {
  const S = vsScale(cam.z * dpr), a = pts[0], m = pts[pts.length >> 1], b = pts[pts.length - 1], r = v => Math.round(v * 50);
  const id = 'f' + pts.length + '|' + r(m[0] - a[0]) + '|' + r(m[1] - a[1]) + '|' + r(b[0] - a[0]) + '|' + r(b[1] - a[1]) + '|' + ROT + '|' + S, p = iso(a[0], a[1]);
  let c = vsCache.get(id);
  if (!c) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { const e = iso(q[0], q[1]); x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y); y1 = Math.max(y1, e.y); }
    x0 -= 2; x1 += 2; y0 -= FENCE_H + 3; y1 += 2;
    c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * S); c.height = Math.ceil((y1 - y0) * S); c._x = p.x - x0; c._y = p.y - y0;
    if (vsPix > VS_MAX) { vsCache.clear(); vsPix = 0; }
    vsPix += c.width * c.height; vsCache.set(id, c);
    const main = ctx, g = c.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); ctx = g; try { vsFence(pts); } finally { ctx = main; }
  }
  const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(c, p.x - c._x, p.y - c._y, c.width / S, c.height / S);
  ctx.imageSmoothingEnabled = s;
};
