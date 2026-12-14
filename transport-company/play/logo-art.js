'use strict';
// Pixel art for the start page: a 1950 steam locomotive next to a future high-speed train,
// so the logo picture tells the story of the game (from steam to maglev).

function pixelPainter(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const P = {
    c, g,
    px(x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); },
    rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); },
    disc(cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) g.fillRect(cx + x, cy + y, 1, 1); },
    ring(cx, cy, r, col) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d <= r * r + r * 0.6 && d >= (r - 1) * (r - 1) + (r - 1) * 0.6) P.px(cx + x, cy + y, col); } },
    line(x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col); },
    poly(pts, col) {
      g.fillStyle = col; const ys = pts.map(p => p[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay)); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) g.fillRect(Math.round(xs[k]), y, Math.round(xs[k + 1]) - Math.round(xs[k]) + 1, 1);
      }
    },
  };
  return P;
}
const ART_C = { gold: '#f2c14e', red: '#c03030', redD: '#7e1c1c', redL: '#e05a4f', blk: '#141414', dk: '#2e2e2e', gr: '#6e6e6e', grL: '#a8a8a8', win: '#bfe4ff', sm: '#dcdcd4', smD: '#a8a8a0', brown: '#6b4a2a' };

// 1950: steam locomotive with tender on classic track (64 x 34)
function steamLocoArt() {
  const C = ART_C, p = pixelPainter(64, 34);
  p.disc(41, 4, 3, C.sm); p.disc(36, 3, 2, C.sm); p.disc(31, 2, 2, C.smD); p.disc(26, 2, 1, C.smD);
  p.rect(0, 31, 64, 1, C.grL); p.rect(0, 32, 64, 2, C.brown);
  for (let x = 1; x < 64; x += 4) p.rect(x, 32, 2, 2, '#4a3220');
  p.rect(2, 14, 14, 11, C.redD); p.rect(3, 15, 12, 9, C.red); p.rect(3, 13, 12, 2, C.blk); p.rect(4, 18, 10, 1, C.gold);
  p.rect(17, 9, 11, 16, C.redD); p.rect(18, 10, 9, 15, C.red); p.rect(16, 8, 13, 2, C.blk);
  p.rect(20, 12, 5, 4, C.win); p.rect(20, 12, 5, 1, '#8fb8d8');
  p.rect(28, 14, 24, 9, C.dk); p.rect(28, 14, 24, 2, '#4a4a4a'); p.rect(28, 19, 24, 1, C.gold); p.rect(34, 14, 1, 9, C.gold); p.rect(44, 14, 1, 9, C.gold);
  p.rect(52, 15, 3, 7, C.blk);
  p.rect(37, 11, 5, 3, C.gold); p.rect(38, 10, 3, 1, C.gold);
  p.rect(46, 7, 4, 7, C.blk); p.rect(45, 6, 6, 2, C.blk);
  p.rect(16, 23, 41, 2, C.blk); p.rect(56, 21, 3, 2, C.red);
  p.poly([[55, 25], [60, 25], [62, 30], [55, 30]], C.gr);
  for (const x of [23, 35, 47]) { p.disc(x, 26, 5, C.blk); p.ring(x, 26, 5, C.red); p.disc(x, 26, 1, C.gold); }
  for (const x of [6, 12]) { p.disc(x, 28, 3, C.blk); p.ring(x, 28, 3, C.red); p.px(x, 28, C.gold); }
  p.rect(23, 26, 25, 1, C.grL);
  p.rect(53, 12, 2, 2, C.gold);
  return p.c;
}

// Future: high-speed maglev train on an elevated guideway (76 x 34)
function bulletTrainArt(variant = 'a') {
  const C = ART_C, p = pixelPainter(76, 34), o = 12;
  const body = '#eef2f4', shade = '#b8c4cc', dark = '#1e2a40', cyan = '#6fe0ff', cyanD = '#2f7f99';
  const s1 = variant === 'b' ? C.redL : C.gold, s2 = variant === 'b' ? C.gold : C.redL;
  for (const [y, len, col] of [[12, 10, '#9fb0bc'], [15, 7, cyan], [18, 11, '#9fb0bc'], [21, 6, cyan]]) p.rect(o - len - 1, y, len, 1, col);
  p.rect(0, 28, 76, 1, '#8a93a0'); p.rect(0, 29, 76, 2, '#5a6270'); p.rect(0, 31, 76, 1, '#3e4550');
  for (const x of [8, 34, 60]) p.rect(x, 32, 5, 2, '#4a5260');
  p.rect(o + 3, 25, 52, 1, cyan); p.rect(o + 6, 26, 46, 1, cyanD);
  p.poly([[o + 3, 10], [o + 38, 10], [o + 48, 12], [o + 56, 15], [o + 62, 19], [o + 62, 21], [o + 60, 23], [o + 3, 23], [o + 1, 21], [o + 1, 12]], shade);
  p.poly([[o + 3, 10], [o + 38, 10], [o + 48, 12], [o + 55, 15], [o + 60, 19], [o + 60, 20], [o + 3, 20], [o + 2, 18], [o + 2, 12]], body);
  p.rect(o + 3, 10, 35, 1, '#ffffff');
  p.rect(o + 3, 23, 57, 2, '#3a4450');
  p.rect(o + 5, 13, 38, 3, dark);
  for (let x = o + 7; x < o + 43; x += 6) p.px(x, 13, cyan);
  p.poly([[o + 44, 13], [o + 49, 13], [o + 55, 16], [o + 44, 16]], dark);
  p.line(o + 47, 13, o + 52, 15, cyan);
  for (const x of [o + 17, o + 31]) p.rect(x, 13, 1, 9, '#9aa6b0');
  p.rect(o + 1, 18, 59, 1, s1); p.rect(o + 1, 19, 57, 1, s2);
  p.rect(o + 59, 20, 2, 1, '#fff6c0'); p.rect(o + 1, 14, 1, 2, C.red);
  return p.c;
}

// Puts one piece of art into a canvas, scaled up with crisp pixels.
function artInto(target, src, scale) {
  target.width = src.width; target.height = src.height;
  target.style.width = src.width * scale + 'px'; target.style.height = src.height * scale + 'px';
  const g = target.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0);
  return target;
}

// Steam loco and high-speed train side by side (140 x 34 art pixels)
function evolutionArt(target, scale) {
  const W = 140, H = 34;
  target.width = W; target.height = H;
  target.style.width = W * scale + 'px'; target.style.height = H * scale + 'px';
  const g = target.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
  g.drawImage(steamLocoArt(), 0, 0);
  // old track runs on until the new guideway starts
  g.fillStyle = ART_C.grL; g.fillRect(64, 31, 4, 1); g.fillStyle = ART_C.brown; g.fillRect(64, 32, 4, 2);
  g.drawImage(bulletTrainArt('a'), 64, 0);
  return target;
}
