'use strict';
// ===================== 🏅 Badges =====================
// Round pixel medals, as in Pixel Football Manager: a metal rim (bronze, silver or gold), a dark face and a
// 12 x 12 symbol. Locked badges are grey with a hint; medium and hard ones say so. They are kept for the whole
// company (every map) with the year they were won. 🏢 Your company → 🏅 Badges shows them all.

for (const k of ['badges']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);
const METALS = { bronze: '#c98a4b', silver: '#c8d0d8', gold: '#f2c14e' };
// Symbol colours: w white, b dark, g gold, r red, G green, B blue, . see-through.
const SYM_COL = { w: '#f2f2f2', b: '#2a2a2a', g: '#f2c14e', r: '#d8402e', G: '#4fae57', B: '#3a78c8' };
const BADGE_SYMBOLS = {
  trophy: ["............", "..wwwwwwww..", "wwwwwwwwwwww", "w.wwwwwwww.w", "w.wwwwwwww.w", ".wwwwwwwwww.", "...wwwwww...", ".....ww.....", ".....ww.....", "....wwww....", "...wwwwww...", "...bbbbbb..."],
  crown: ["............", "............", "w....ww....w", "ww..wwww..ww", "www.wwww.www", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwrwwbbwwrww", "wwwwwwwwwwww", "............", "wwwwwwwwwwww", "............"],
  arrow: [".....ww.....", "....wwww....", "...wwwwww...", "..wwwwwwww..", ".wwwwwwwwww.", "wwwwwwwwwwww", "....wwww....", "....wwww....", "....wwww....", "....wwww....", "....wwww....", "....wwww...."],
  star: [".....ww.....", ".....ww.....", "....wwww....", "wwwwwwwwwwww", ".wwwwwwwwww.", "..wwwwwwww..", "...wwwwww...", "..wwwwwwww..", "..www..www..", ".www....www.", ".ww......ww.", "............"],
  coin: ["...gggggg...", "..gggggggg..", ".gggwwwwggg.", "gggwggggwggg", "ggwwwwwwgggg", "ggwggggggggg", "ggwwwwwwgggg", "gggwggggwggg", ".gggwwwwggg.", "..gggggggg..", "...gggggg...", "............"],
  buoy: ["....rrww....", "..rrrrwwww..", ".rrrr..wwww.", ".rrr....www.", "www......rrr", "www......rrr", "www......rrr", "www......rrr", ".www....rrr.", ".wwww..rrrr.", "..wwwwrrrr..", "....wwrr...."],
  shield: ["wwwwwwwwwwww", "wGGGGGGGGGGw", "wGGGGwwGGGGw", "wGGGGwwGGGGw", "wGGwwwwwwGGw", "wGGwwwwwwGGw", "wGGGGwwGGGGw", ".wGGGwwGGGw.", ".wGGGwwGGGw.", "..wGGGGGGw..", "...wGGGGw...", "....wwww...."],
  calendar: ["..b..b..b...", "rrrrrrrrrrrr", "rrrrrrrrrrrr", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww"],
  globe: ["....BBBB....", "..BGGBBGGB..", ".BGGGBBGGGB.", ".GGGBBBBGGG.", "BGGBBGGBBGGB", "BBBBGGGGBBBB", "BBBGGGGGGBBB", "BGGBBGGBBGGB", ".GGGBBBBGGG.", ".BGGGBBGGGB.", "..BGGBBGGB..", "....BBBB...."],
  train: ["............", ".gg.........", ".gg...wwwww.", "wwwwwwwBBBw.", "wwwwwwwBBBw.", "wwwwwwwwwww.", "wwwwwwwwwwww", "rrrrrrrrrrrr", ".ww..ww..ww.", ".ww..ww..ww.", "............", "............"],
  bus: ["............", ".wwwwwwwwww.", "wwwwwwwwwwww", "wBBwBBwBBwBw", "wBBwBBwBBwBw", "wwwwwwwwwwww", "wwwwwwwwwwww", "rrrrrrrrrrrr", "wwwwwwwwwwww", ".ww.....ww..", "............", "............"],
  truck: ["............", "wwwwwww.....", "wwwwwww.....", "wwwwwwwrrr..", "wwwwwwwrBBr.", "wwwwwwwrBBrr", "wwwwwwwrrrrr", "wwwwwwwrrrrr", "............", ".ww..ww..ww.", ".ww..ww..ww.", "............"],
  ship: ["......r.....", "......r.....", "....wwww....", "....wBBw....", "..wwwwwwww..", "..wBwBwBww..", "wwwwwwwwwwww", ".rrrrrrrrrr.", "..rrrrrrrr..", "............", "BBBBBBBBBBBB", ".BB.BB.BB.BB"],
  plane: [".....ww.....", ".....ww.....", ".....ww.....", "....wwww....", "..wwwwwwww..", "wwwwwwwwwwww", "wwwwwwwwwwww", ".....ww.....", ".....ww.....", "....wwww....", "...wwwwww...", ".....ww....."],
  box: ["wwwwwwwwwwww", "wggggggggggw", "wgwggggggwgw", "wggwggggwggw", "wgggwggwgggw", "wggggwwggggw", "wggggwwggggw", "wgggwggwgggw", "wggwggggwggw", "wgwggggggwgw", "wggggggggggw", "wwwwwwwwwwww"],
  wrench: ["........ww..", ".......ww...", ".......ww.ww", "........wwww", ".......wwww.", "......www...", ".....www....", "....www.....", "...www......", "wwwww.......", "ww.ww.......", "ww.........."],
  bolt: ["......gggg..", ".....gggg...", "....gggg....", "...gggg.....", "..gggggggg..", "......gggg..", ".....gggg...", "....gggg....", "...ggg......", "..gg........", ".g..........", "............"],
  people: ["..ww....ww..", ".wwww..wwww.", ".wwww..wwww.", "..ww....ww..", "............", ".wwww..wwww.", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwwwwwwwwwww", "wwww....wwww", "............"],
  island: ["............", "...GGGG.....", "..GGGGGGG...", ".GGGrGGGGG..", ".GGGGGGGGGG.", "GGGGGGGGGGG.", ".GGGGGGGGGGG", "..GGGGGGGGG.", "...GGGGGrGG.", "....GGGGGG..", ".....GGG....", "............"],
  metro: ["....BBBB....", "..BBBBBBBB..", ".BwwBBBBwwB.", ".BwwwBBwwwB.", "BBwwwwwwwwBB", "BBwwBwwBwwBB", "BBwwBwwBwwBB", "BBwwBBBBwwBB", ".BwwBBBBwwB.", ".BwwBBBBwwB.", "..BBBBBBBB..", "....BBBB...."],
  signal: ["...wwwwww...", "...wrrrrw...", "...wrrrrw...", "...wwwwww...", "...wGGGGw...", "...wGGGGw...", "...wwwwww...", ".....ww.....", ".....ww.....", ".....ww.....", "...wwwwww...", "............"],
};
const DIGITS = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };

// Every badge: id, name, how to get it, symbol, metal, difficulty ('' = easy, no label), number on it.
const BADGES = [
  ['first_delivery', 'First delivery', 'Get paid for your first load.', 'box', 'bronze', ''],
  ['first_train', 'All aboard', 'Buy your first train.', 'train', 'bronze', ''],
  ['first_bus', 'Next stop', 'Buy your first bus.', 'bus', 'bronze', ''],
  ['first_truck', 'On the road', 'Buy your first truck or road train.', 'truck', 'bronze', ''],
  ['repair', 'Good as new', 'Repair a vehicle in a depot.', 'wrench', 'bronze', ''],
  ['signals', 'Safe and sound', 'Put up 10 signals on one map.', 'signal', 'bronze', ''],
  ['profit', 'In the black', 'End a year with a profit.', 'arrow', 'bronze', ''],
  ['fleet10', 'Fleet of 10', 'Run 10 vehicles at the same time.', 'shield', 'bronze', ''],
  ['first_ship', 'Setting sail', 'Buy your first ship.', 'ship', 'silver', 'Medium'],
  ['first_plane', 'Taking off', 'Buy your first plane.', 'plane', 'silver', 'Medium'],
  ['electric', 'Under the wires', 'Buy an electric train.', 'bolt', 'silver', 'Medium'],
  ['first_metro', 'Going underground', 'Buy your first metro train.', 'metro', 'silver', 'Medium'],
  ['debt_free', 'Debt free', 'Pay back the whole bank loan.', 'buoy', 'silver', 'Medium'],
  ['good_year', 'Good year', 'Make €250,000 profit in one year.', 'star', 'silver', 'Medium'],
  ['millionaire', 'Millionaire', 'Have €1,000,000 in cash.', 'coin', 'silver', 'Medium'],
  ['fleet50', 'Fleet of 50', 'Run 50 vehicles at the same time.', 'shield', 'silver', 'Medium'],
  ['crowds', 'Crowd mover', 'Carry 10,000 passengers.', 'people', 'silver', 'Medium'],
  ['hauler', 'Heavy hauler', 'Deliver 100,000 of freight.', 'box', 'silver', 'Medium'],
  ['explorer', 'Explorer', 'Open 3 maps of the island.', 'island', 'silver', 'Medium'],
  ['jet', 'Jet age', 'Buy a Jet Airliner.', 'plane', 'gold', 'Hard'],
  ['golden_year', 'Golden year', 'Make €1,000,000 profit in one year.', 'trophy', 'gold', 'Hard'],
  ['tycoon', 'Tycoon', 'Have €10,000,000 in cash.', 'coin', 'gold', 'Hard'],
  ['fleet100', 'Fleet of 100', 'Run 100 vehicles at the same time.', 'shield', 'gold', 'Hard'],
  ['metro10', 'Rush hour', 'Run 10 metro trains at the same time.', 'metro', 'gold', 'Hard'],
  ['island', 'The whole island', 'Open all 9 maps of the island.', 'globe', 'gold', 'Hard'],
  ['takeover', 'Takeover', 'Buy out a rival company.', 'crown', 'gold', 'Hard'],
].map(([id, n, hint, sym, metal, diff]) => ({ id, n, hint, sym, metal, diff, num: '' }))
  .concat([[1, 'bronze', ''], [5, 'bronze', ''], [10, 'silver', 'Medium'], [25, 'silver', 'Medium'], [50, 'gold', 'Hard']]
    .map(([y, metal, diff]) => ({ id: 'years' + y, n: y + (y > 1 ? ' years' : ' year'), hint: `Run the company for ${y} full year${y > 1 ? 's' : ''}.`, sym: 'calendar', metal, diff, num: String(y) })));

// ---------- the medal picture ----------
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mShade = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))));
const medalCache = {};
function medalUrl(sym, metal, locked, num) {
  const key = [sym, metal, locked, num].join('|'); if (medalCache[key]) return medalCache[key];
  const S = 24, c = (S - 1) / 2, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S), M = hexRgb(METALS[metal] || metal);
  const put = (x, y, col) => { const o = (y * S + x) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x - c, y - c); if (d > c + 0.4) continue;
    let col;
    if (d > c - 2.2) { // the rim, lit from the top left
      col = x + y < S - 6 ? mShade(M, 0.25) : x + y > S + 4 ? mShade(M, -0.3) : M;
      if (d > c - 0.6) col = mShade(col, -0.45);
    } else col = mShade(M, d > c - 3.2 ? -0.82 : -0.7);
    put(x, y, col);
  }
  const rows = BADGE_SYMBOLS[sym] || BADGE_SYMBOLS.star;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const ch = rows[y][x]; if (SYM_COL[ch]) put(x + 6, y + 6, hexRgb(SYM_COL[ch])); }
  if (num) { // the number on the calendar
    const w = num.length * 4 - 1, x0 = 6 + Math.floor((12 - w) / 2);
    for (let i = 0; i < num.length; i++) { const dg = DIGITS[num[i]]; for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (dg[yy][xx] === '1') put(x0 + i * 4 + xx, 11 + yy, hexRgb(SYM_COL.b)); }
  }
  if (locked) for (let o = 0; o < img.data.length; o += 4) if (img.data[o + 3]) {
    const L = (0.2126 * img.data[o] + 0.7152 * img.data[o + 1] + 0.0722 * img.data[o + 2]) / 255, v = (L * 0.5 + 0.2) * 255;
    img.data[o] = img.data[o + 1] = v; img.data[o + 2] = Math.min(255, v * 1.05);
  }
  g.putImageData(img, 0, 0);
  return (medalCache[key] = cv.toDataURL());
}
const medalImg = (b, size, locked) => `<img src="${medalUrl(b.sym, b.metal, !!locked, b.num)}" width="${size}" height="${size}" style="image-rendering:pixelated;display:block;margin:0 auto" alt="">`;

// ---------- winning them ----------
const badgesWon = () => G.badges || (G.badges = {});
function unlockBadge(id) {
  if (!G || badgesWon()[id] != null) return;
  const b = BADGES.find(x => x.id === id); if (!b) return;
  badgesWon()[id] = yearNow();
  toast(`<div style="display:flex;gap:8px;align-items:center">${medalImg(b, 40)}<div>🏅 New badge: <b>${esc(b.n)}</b>!<br><small>${esc(b.hint)}</small></div></div>`, 5000);
}
// Everything delivered so far: the years kept in the history and this year.
function deliveredAll() {
  const out = {}, add = d => { for (const c in d || {}) out[c] = (out[c] || 0) + d[c]; };
  for (const r of G.finHist || []) add(r.del); add(yrData().del); return out;
}
// Looks for new badges: once a month, and right after buying, repairing or a takeover.
function checkBadges() {
  if (!G || !G.vehicles) return;
  const mine = G.vehicles.filter(v => !v.own), L = typeof lines === 'function' ? lines() : [], vc = G.vcount || {};
  if ((G.finHist || []).some(r => r.inc > 0) || G.incomeYear > 0) unlockBadge('first_delivery');
  if (vc.tag || mine.some(v => v.type === 'tag')) unlockBadge('first_train');
  if (vc.buss || mine.some(v => v.type === 'buss')) unlockBadge('first_bus');
  if (vc.lastbil || vc.langtradare || mine.some(v => isTruck(v))) unlockBadge('first_truck');
  if (L.some(l => l.kind === 'ship')) unlockBadge('first_ship');
  if (L.some(l => l.kind !== 'ship')) unlockBadge('first_plane');
  if (L.some(l => l.kind === 'jet')) unlockBadge('jet');
  if (mine.some(v => v.type === 'tag' && needsWire(v))) unlockBadge('electric');
  if ((G.signals || []).length >= 10) unlockBadge('signals');
  if (G.loan <= 0) unlockBadge('debt_free');
  if (G.money >= 1e6) unlockBadge('millionaire');
  if (G.money >= 1e7) unlockBadge('tycoon');
  const mt = G.metro ? G.metro.tr.length : 0, n = mine.length + L.length + mt;
  if (mt) unlockBadge('first_metro'); if (mt >= 10) unlockBadge('metro10');
  if (n >= 10) unlockBadge('fleet10'); if (n >= 50) unlockBadge('fleet50'); if (n >= 100) unlockBadge('fleet100');
  for (const r of G.finHist || []) {
    const res = r.inc - r.cost;
    if (res > 0) unlockBadge('profit'); if (res >= 250000) unlockBadge('good_year'); if (res >= 1e6) unlockBadge('golden_year');
  }
  const D = deliveredAll(); let fr = 0; for (const c in D) if (c !== 'pass') fr += D[c];
  if ((D.pass || 0) >= 10000) unlockBadge('crowds');
  if (fr >= 100000) unlockBadge('hauler');
  const W = G.world, open = W ? W.open.filter(Boolean).length : 1;
  if (open >= 3) unlockBadge('explorer'); if (open >= 9) unlockBadge('island');
  if (G.rival && G.rival.gone) unlockBadge('takeover');
  const yrs = Math.floor(G.day / 360);
  for (const y of [1, 5, 10, 25, 50]) if (yrs >= y) unlockBadge('years' + y);
}
const monthlyBadges = monthly;
monthly = function () { const r = monthlyBadges(); checkBadges(); return r; };
const yearlyBadges = yearly;
yearly = function () { const r = yearlyBadges(); checkBadges(); return r; };
const finishRepairBadges = finishRepair;
finishRepair = function (v) { const r = finishRepairBadges(v); if (!v.own) unlockBadge('repair'); return r; };
const buyTrainAtBadges = buyTrainAt;
buyTrainAt = function (p, stops) { const r = buyTrainAtBadges(p, stops); checkBadges(); return r; };
if (typeof buyLine === 'function') { const buyLineBadges = buyLine; buyLine = function () { const r = buyLineBadges.apply(this, arguments); checkBadges(); return r; }; }
if (typeof buyRival === 'function') { const buyRivalBadges = buyRival; buyRival = function () { const r = buyRivalBadges.apply(this, arguments); if (G.rival && G.rival.gone) unlockBadge('takeover'); return r; }; }

// ---------- the page: 🏢 Your company → 🏅 Badges ----------
function badgePage(back = true) {
  const won = badgesWon(), got = BADGES.filter(b => won[b.id] != null).length;
  let h = `${back ? '<button data-f="yback" style="min-height:40px">‹ All years</button>' : ''}
    <div class="mut" style="font-size:14px">${got} of ${BADGES.length} badges unlocked</div><div class="badgegrid">`;
  for (const b of BADGES) {
    const on = won[b.id] != null;
    h += `<div class="box badge${on ? '' : ' off'}">${medalImg(b, 56, !on)}<b>${esc(b.n)}</b>
      ${on ? `<small class="pos">Year ${won[b.id]}</small>` : `<small class="mut">${esc(b.hint)}</small>`}
      ${b.diff ? `<small class="${b.diff === 'Medium' ? 'acc' : 'neg'}" style="font-weight:700">${b.diff.toUpperCase()}</small>` : ''}</div>`;
  }
  return h + '</div>';
}
