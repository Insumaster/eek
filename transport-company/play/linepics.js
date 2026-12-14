'use strict';
// ===================== 🚢 ✈️ pictures of the boats and planes, seen from the side (like the trains and buses) =====================
const linePicCache = {};
function picCanvas(W, H) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), R = (x, y, w, h, c) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  return { cv, R };
}
// A boat with its bow to the right, in the water. The look (colours, decks, funnel, load) is the one used on the map.
function shipPicUrl(m) {
  const k = 'ship|' + m; if (linePicCache[k]) return linePicCache[k];
  const S = SHIP_LOOK[m] || SHIP_LOOK.motor, W = Math.round(64 * S.L) + 8, H = 46, wl = 37, { cv, R } = picCanvas(W, H);
  const glass = '#9cc2de', win = '#1e2a34', lift = S.foil ? 6 : 0, hh = S.low ? 5 : 7, top = wl - hh + 2 - lift, x0 = 3, x1 = W - 3, Lw = x1 - x0;
  // the hull
  for (let r = 0; r < hh; r++) { const a = x0 + Math.max(0, r - hh + 3), b = x1 - Math.round(r * (S.low ? 0.6 : 1.2)); R(a, top + r, b - a, 1, r === 0 ? shade(S.hull, 1.25) : S.hull); }
  if (!S.low && !S.foil) R(x0 + 2, wl - 1, Lw - 10, 1, '#8a2a2a');
  if (S.foil) for (const fx of [x0 + 8, x1 - 12]) { R(fx, top + hh, 1, lift + 2, '#5a5e64'); R(fx - 3, wl + 1, 7, 1, '#5a5e64'); }
  const heaps = (a, b, c) => { for (let x = a; x + 9 <= b; x += 10) for (let q = 0; q < 4; q++) R(x + 3 - q, top - 4 + q, 3 + 2 * q, 1, q ? c : shade(c, 1.4)); };
  const funnel = (fx, fy) => {
    if (!S.fun) return; R(fx, fy - 6, 4, 6, S.fun); R(fx, fy - 6, 4, 1, '#1a1a1a');
    if (S.smoke) { R(fx - 1, fy - 10, 3, 2, '#8a8a8a'); R(fx - 6, fy - 13, 5, 3, '#a8a8a8'); R(fx - 12, fy - 15, 5, 2, '#c4c4c4'); }
  };
  if (S.tug) { // a little push boat at the back, barges with heaps in front
    R(x0 + 2, top - 12, 9, 12, S.deck); R(x0 + 2, top - 13, 9, 1, shade(S.deck, 1.3)); R(x0 + 3, top - 11, 7, 3, glass); R(x0 + 13, top, 1, hh - 2, '#1a1a1a');
    heaps(x0 + 16, x1 - 4, '#3a3632');
  } else if (S.load && S.load !== 'cars') { // a freighter: bridge at the back, the load in front
    const bw = 12, bx = x0 + 3, bh = S.decks ? 10 : 0;
    if (bh) { R(bx, top - bh, bw, bh, S.deck); R(bx, top - bh, bw, 1, shade(S.deck, 1.3)); for (let x = bx + 2; x < bx + bw - 1; x += 3) R(x, top - bh + 2, 2, 2, win); funnel(bx + 3, top - bh); }
    const a = x0 + 18, b = x1 - 10;
    if (S.load === 'box') for (let x = a; x + 8 <= b; x += 11) { R(x, top - 4, 8, 4, '#8a6a4a'); R(x, top - 4, 8, 1, '#a8885e'); }
    else if (S.load === 'cont') { const C = ['#c0392b', '#2a68c0', '#e0a020', '#3a8a5a', '#8a8a8a', '#d06a2a']; let n = 0; for (let x = a; x + 6 <= b; x += 7) for (let lv = 0; lv < 2; lv++) { const c = C[(n++ * 7 + lv * 3) % C.length]; R(x, top - 4 - lv * 4, 6, 3, c); R(x, top - 4 - lv * 4, 6, 1, shade(c, 1.3)); } }
    else if (S.load === 'hatch') for (let x = a; x + 9 <= b; x += 11) { R(x, top - 3, 9, 3, '#6a6e74'); R(x, top - 3, 9, 1, '#8a8e94'); R(x + 4, top - 3, 1, 3, '#4a4e54'); }
    else if (S.load === 'heap') heaps(a, b, '#3a3632');
    R(x1 - 12, top - 9, 1, 9, '#4a4a4a'); R(x1 - 15, top - 7, 7, 1, '#4a4a4a');
  } else { // people: decks of cabins with rows of windows
    let a = x0 + Math.round(Lw * 0.12), b = x1 - Math.round(Lw * 0.2), y = top;
    if (S.load === 'cars') { const C = ['#c0392b', '#2a68c0', '#e0a020', '#e8e8e0', '#3a8a5a']; for (let x = x0 + 6, n = 0; x + 4 < x1 - 8; x += 6, n++) R(x, top + 2, 4, 2, C[n % C.length]); R(x0 + 4, top + 1, Lw - 12, 1, '#1a1a1a'); }
    for (let d = 0; d < Math.max(1, S.decks); d++) {
      y -= 5; R(a, y, b - a, 5, S.glass ? glass : S.deck); R(a, y, b - a, 1, shade(S.deck, 1.2));
      if (S.glass) for (let x = a; x < b; x += 5) R(x, y, 1, 5, '#2a5a7a'); else for (let x = a + 2; x < b - 2; x += 3) R(x, y + 2, 2, 1, win);
      a += 3 + d; b -= 4;
    }
    R(b - 3, y + 1, 3, 3, win); // the bridge window at the front
    funnel(Math.round((a + b) / 2) - 2, y);
    if (m === 'eferry') { R(a + 2, y - 2, 6, 2, '#2a3a4a'); R(a + 2, y - 2, 6, 1, '#4ad0ff'); }
  }
  // the water
  R(0, wl + 1, W, H - wl - 1, '#3a8ac8'); for (let x = 2, r = 0; x < W; x += 7, r++) R(x, wl + 1 + (r % 2) * 3, 3, 1, '#8ccaf0');
  return (linePicCache[k] = { u: cv.toDataURL(), w: W });
}
// A plane standing on the ground, nose to the right, in the colours it has on the map.
function planePicUrl(kind, m) {
  const k = kind + '|' + m; if (linePicCache[k]) return linePicCache[k];
  const big = kind === 'jet', prop = m === 'propliner' || m === 'airliner', reg = m === 'regional';
  const tail = big ? '#2a68c0' : m === 'propliner' ? '#5a6a3a' : reg ? '#3a8a5a' : '#c0392b', body = m === 'propliner' ? '#c8ccc8' : '#f2f2ee';
  const W = big ? 96 : m === 'propliner' ? 64 : reg ? 74 : 72, bh = big ? 9 : 7, fh = big ? 13 : reg ? 11 : 10, top = fh + 3;
  const gy = top + bh + 4, H = gy + 3, { cv, R } = picCanvas(W, H), x0 = 3, x1 = W - 3, xm = Math.round(x0 + (x1 - x0) * 0.5), win = '#26384a';
  R(0, gy, W, 1, '#7a7a76'); R(0, gy + 1, W, 2, '#5a5a56'); for (let x = 4; x < W; x += 12) R(x, gy + 1, 5, 1, '#c8c8b0'); // the apron with its painted line
  // the fin, swept back, with a white band, and the tail plane
  for (let r = 0; r < fh; r++) { const a = x0 + 2 + Math.round(r * 0.55), b = x0 + 15 - Math.round(r * 0.25); R(a, top - 1 - r, b - a, 1, r === fh - 1 ? shade(tail, 1.25) : tail); }
  R(x0 + 6, top - Math.round(fh * 0.6), 7, 1, '#ffffff');
  // the body: lighter on top, darker underneath, the tail cone turned up, a rounded nose
  const shadeRow = r => r === 0 ? '#ffffff' : r >= bh - 2 ? shade(body, 0.82) : body;
  for (let x = x0; x < x1; x++) {
    const t = x - x0, n = x1 - x, lift = t < 12 ? Math.round((12 - t) * 0.35) : 0, cut = n < 6 ? [0, 0, 1, 2, 3, 4][Math.max(0, 6 - n)] : 0;
    const y0 = top + Math.round(cut * 0.4), y1 = top + bh - lift - Math.round(cut * 0.6);
    for (let y = y0; y < y1; y++) R(x, y, 1, 1, shadeRow(y - top));
  }
  if (reg) R(x0 + 3, top - fh, 10, 2, shade(tail, 0.8)); else R(x0 + 1, top + 1, 10, 2, shade(tail, 0.75));
  if (big) for (let x = x1 - 34; x < x1 - 8; x++) { const h = Math.min(3, Math.round((x - (x1 - 34)) / 4), Math.round((x1 - 8 - x) / 2)); if (h > 0) { R(x, top - h, 1, h, body); R(x, top - h, 1, 1, '#ffffff'); } } // the upper deck
  R(x0 + 12, top + bh - 3, x1 - x0 - 18, 1, tail); // the cheat line
  for (let x = x0 + 14; x < x1 - 10; x += 2) R(x, top + 2, 1, 2, win);
  if (big) for (let x = x1 - 30; x < x1 - 12; x += 2) R(x, top - 1, 1, 1, win);
  R(x1 - 9, top + 1, 1, bh - 3, shade(body, 0.75)); R(x0 + 13, top + 1, 1, bh - 3, shade(body, 0.75)); // doors
  R(x1 - 6, top + 1, 3, 1, win); R(x1 - 5, top + 2, 2, 1, win); // the cockpit
  // the wing seen from the side, and the engines
  R(xm - 11, top + bh - 2, 22, 2, '#8a8e94'); R(xm - 11, top + bh - 2, 22, 1, '#b8bcc0');
  if (prop) for (const ex of m === 'airliner' ? [xm - 7, xm + 3] : [xm + 1]) { R(ex, top + bh - 4, 7, 3, '#5a5e64'); R(ex, top + bh - 4, 7, 1, '#7a7e84'); R(ex + 7, top + bh - 9, 1, 12, 'rgba(60,60,60,.45)'); R(ex + 7, top + bh - 4, 2, 2, '#2a2a2a'); }
  else if (reg) { R(x0 + 11, top - 3, 11, 3, '#9a9ea4'); R(x0 + 11, top - 3, 11, 1, '#c8ccd0'); R(x0 + 21, top - 3, 1, 3, '#2a2a2a'); }
  else for (const ex of big ? [xm - 8, xm + 2] : [xm - 2]) { R(ex, top + bh - 1, 10, 4, '#9a9ea4'); R(ex, top + bh - 1, 10, 1, '#d0d4d8'); R(ex + 1, top + bh + 2, 8, 1, '#6a6e74'); R(ex + 9, top + bh - 1, 1, 4, '#1a1a1a'); }
  // short legs and wheels on the ground
  for (const wx of [xm - 2, x1 - 9]) { R(wx + 1, top + bh - 1, 1, gy - top - bh - 1, '#4a4a4a'); R(wx, gy - 2, 3, 2, '#141414'); R(wx + 1, gy - 2, 1, 1, '#5a5a5a'); }
  return (linePicCache[k] = { u: cv.toDataURL(), w: W });
}
const linePic = (kind, m) => { const p = kind === 'ship' ? shipPicUrl(m) : planePicUrl(kind, m); return '<div class="trainpic"><img src="' + p.u + '" alt="" style="width:100%;max-width:' + p.w * 3 + 'px"></div>'; };
