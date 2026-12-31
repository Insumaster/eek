'use strict';
// ===================== 🏢 The company: your CEO, the head office and the offices, and old vehicles =====================
// A new game: pick the year (1930 or 1950), pick a person and give the CEO and the company a name, then place
// the head office (2 tiles, by a road) on the first map. Every new map of the island gets an office (1 tile).
// The HQ looks like its era (a wooden house in the 1930s) and gets one upgrade for every new map you open;
// offices have 5 steps. The 🏢 HQ button next to the money opens the company: vehicles, staff (later), the CEO
// and the properties. Old vehicles – 5 years after their model stopped being made and 20 years after you
// bought them – break down now and then with smoke from the cab; 🔄 Replace swaps them for a new model.
for (const k of ['startYear', 'ceo', 'hqUp', 'hqMap', 'logo']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);

// ---------- the people ----------
const SKINS = ['#f6d5b8', '#f0c8a0', '#e8b890', '#d8a070', '#c8906a', '#a8704a', '#8a5a3a', '#6a3a22', '#4a2a18', '#e0b88a'];
const HAIRS = { black: '#1a1a1a', dark: '#3a2a1a', brown: '#6a4a2a', auburn: '#8a3a1a', blond: '#d8b860', grey: '#a8a8a0', white: '#e8e8e0', blue: '#2a6a8a', pink: '#d86a9a', red: '#b8402a', green: '#3a8a5a' };
const PEOPLE = [
  [1, 'dark', 'side', 'suit', '#a8302a'], [7, 'black', 'afro', 'tee', '#e0a020'], [3, 'blond', 'bob', 'blouse', '#2a5a9a', 'earrings'],
  [5, 'black', 'turban', 'suit', '#2a6a3a', 'beard'], [0, 'auburn', 'long', 'cardigan', '#6a8a4a', 'glasses'], [8, 'black', 'braids', 'blouse', '#c8402a', 'earrings'],
  [2, 'grey', 'bald', 'vest', '#2a5a9a', 'moustache'], [4, 'black', 'cap', 'tee', '#2a7a6a'], [6, 'black', 'dreads', 'jacket', '#5a4a8a'],
  [1, 'pink', 'mohawk', 'jacket', '#1e1e1e', 'earrings'], [9, 'dark', 'pony', 'turtle', '#7a1f2a'], [3, 'brown', 'beanie', 'tee', '#3a8a5a', 'beard'],
  [5, 'black', 'bun', 'suit', '#e8e8e0', 'glasses'], [7, 'grey', 'crew', 'cardigan', '#8a6a3a', 'glasses'], [0, 'red', 'curly', 'tee', '#2a6a8a'],
  [4, 'black', 'slick', 'suit', '#5a4a8a'], [2, 'blond', 'wavy', 'turtle', '#1e1e1e', 'earrings'], [8, 'white', 'buzz', 'vest', '#c9a24a'],
  [6, 'black', 'topknot', 'tee', '#a8302a', 'beard'], [1, 'blue', 'swept', 'jacket', '#2a2a2a'], [3, 'dark', 'fedora', 'suit', '#a8302a', 'moustache'],
  [9, 'black', 'long', 'blouse', '#e0a020', 'glasses'], [5, 'brown', 'mid', 'cardigan', '#2a5a9a'], [7, 'black', 'wavy', 'blouse', '#3a8a5a', 'earrings'],
  [0, 'grey', 'bob', 'suit', '#2a6a3a', 'glasses'], [4, 'green', 'pony', 'tee', '#5a4a8a', 'earrings'], [2, 'brown', 'cap', 'overalls', '#3a5a8a'],
  [6, 'black', 'afro', 'turtle', '#c9a24a', 'glasses'], [8, 'dark', 'short', 'shirt', '#2a6a8a', 'beard'], [3, 'auburn', 'bun', 'vest', '#7a1f2a'],
  [1, 'brown', 'backcap', 'hoodie', '#c8402a', 'stubble'], [6, 'black', 'snapback', 'hoodie', '#2a2a2a', 'beard'], [0, 'blond', 'curtains', 'tee', '#3a8a5a', 'freckles'],
  [4, 'black', 'undercut', 'hoodie', '#5a4a8a', 'stubble'], [8, 'black', 'cap', 'tee', '#e0a020', 'beard'], [2, 'red', 'manbun', 'shirt', '#3a6a8a', 'beard'],
  [3, 'pink', 'pony', 'hoodie', '#2a6a8a', 'freckles'], [7, 'black', 'twists', 'tee', '#a8302a', 'earrings'], [5, 'dark', 'backcap', 'jacket', '#3a5a3a', 'beard'],
  [9, 'brown', 'beanie', 'hoodie', '#e8e8e0', 'stubble'],
].map(([s, h, hs, cl, col, x]) => ({ skin: SKINS[s], hair: HAIRS[h], hs, cl, col, beard: x === 'beard', moustache: x === 'moustache', glasses: x === 'glasses', earrings: x === 'earrings', stubble: x === 'stubble', freckles: x === 'freckles' }));
const hexShade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
function drawPerson(R, p) { // a 32 x 36 bust
  const sk = p.skin, sd = hexShade(sk, 0.82), hc = p.hair, col = p.col;
  const body = { suit: '#2e3440', vest: '#5a4a3a', overalls: '#3a5a8a', shirt: '#e8e8e0' }[p.cl] || col;
  R(4, 28, 24, 8, body); R(6, 26, 20, 2, body); R(3, 30, 1, 6, body); R(28, 30, 1, 6, body);
  if (p.cl === 'suit' || p.cl === 'vest') { R(13, 26, 6, 6, '#f0f0e8'); R(15, 27, 2, 7, col); R(14, 27, 4, 1, col); if (p.cl === 'vest') { R(6, 28, 4, 8, '#f0f0e8'); R(22, 28, 4, 8, '#f0f0e8'); } else { R(12, 27, 1, 9, '#1e2228'); R(19, 27, 1, 9, '#1e2228'); } }
  if (p.cl === 'overalls') { R(10, 26, 12, 10, '#4a6a9a'); R(10, 26, 1, 3, '#c9a24a'); R(21, 26, 1, 3, '#c9a24a'); R(12, 26, 8, 2, '#d8d0c0'); }
  if (p.cl === 'blouse') { R(13, 26, 6, 3, sk); R(12, 27, 1, 2, '#f0f0e8'); R(19, 27, 1, 2, '#f0f0e8'); }
  if (p.cl === 'jacket') { R(13, 26, 6, 6, '#f0f0e8'); R(12, 26, 1, 10, hexShade(col, 0.7)); R(19, 26, 1, 10, hexShade(col, 0.7)); }
  if (p.cl === 'cardigan') { R(13, 26, 6, 10, '#f0f0e8'); R(12, 26, 1, 10, hexShade(col, 0.7)); R(19, 26, 1, 10, hexShade(col, 0.7)); for (const yy of [29, 32, 35]) R(18, yy, 1, 1, '#c9a24a'); }
  if (p.cl === 'turtle') { R(12, 24, 8, 3, col); R(12, 24, 8, 1, hexShade(col, 1.2)); }
  if (p.cl === 'hoodie') { R(9, 24, 14, 3, col); R(8, 25, 2, 4, col); R(22, 25, 2, 4, col); R(14, 28, 1, 5, '#e8e8e0'); R(17, 28, 1, 5, '#e8e8e0'); R(11, 33, 10, 3, hexShade(col, 0.8)); }
  if (p.cl === 'tee') { R(13, 26, 6, 2, sk); R(12, 26, 8, 1, hexShade(col, 0.8)); }
  if (p.cl === 'shirt') { R(13, 26, 6, 3, sk); R(12, 26, 2, 3, '#ffffff'); R(18, 26, 2, 3, '#ffffff'); R(16, 29, 1, 7, '#c8c8c0'); R(4, 28, 3, 8, col); R(25, 28, 3, 8, col); }
  R(13, 22, 6, 5, sd); R(9, 7, 14, 16, sk); R(8, 9, 1, 11, sk); R(23, 9, 1, 11, sk); R(10, 22, 12, 1, sk); R(11, 23, 10, 1, sd); R(7, 13, 1, 4, sd); R(24, 13, 1, 4, sd);
  R(12, 14, 2, 2, '#1a1a1a'); R(18, 14, 2, 2, '#1a1a1a'); R(12, 14, 1, 1, '#ffffff'); R(18, 14, 1, 1, '#ffffff');
  const brow = ['#e8e8e0', '#a8a8a0', '#d86a9a', '#2a6a8a', '#3a8a5a', '#d8b860'].includes(hc) ? '#6a5a4a' : hc;
  R(11, 12, 4, 1, brow); R(17, 12, 4, 1, brow); R(15, 16, 2, 3, sd); R(13, 20, 6, 1, '#9a4a44');
  if (p.beard) { R(10, 19, 12, 4, hc); R(12, 23, 8, 1, hc); R(13, 20, 6, 1, '#8a4a3a'); }
  if (p.moustache) R(12, 19, 8, 1, hc);
  if (p.stubble) for (let x = 10; x < 22; x += 2) for (let y = 18; y < 23; y += 2) R(x + (y % 4 ? 1 : 0), y, 1, 1, hexShade(sk, 0.62));
  if (p.freckles) for (const [x, y] of [[11, 17], [13, 18], [12, 16], [19, 17], [20, 16], [18, 18]]) R(x, y, 1, 1, hexShade(sk, 0.7));
  if (p.glasses) { for (const x of [11, 17]) { R(x, 13, 4, 1, '#2a2a2a'); R(x, 16, 4, 1, '#2a2a2a'); R(x, 13, 1, 4, '#2a2a2a'); R(x + 3, 13, 1, 4, '#2a2a2a'); } R(15, 14, 2, 1, '#2a2a2a'); }
  if (p.earrings) { R(7, 17, 1, 2, '#e8c060'); R(24, 17, 1, 2, '#e8c060'); }
  const H = (x, y, w, h, c = hc) => R(x, y, w, h, c);
  switch (p.hs) {
    case 'side': H(8, 5, 16, 4); H(8, 8, 2, 5); H(22, 8, 2, 4); R(13, 5, 1, 3, hexShade(hc, 0.7)); break;
    case 'short': H(8, 6, 16, 3); H(8, 8, 1, 4); H(23, 8, 1, 4); break;
    case 'crew': H(9, 6, 14, 2); H(8, 7, 1, 4); H(23, 7, 1, 4); break;
    case 'bald': H(7, 10, 2, 5); H(23, 10, 2, 5); break;
    case 'buzz': H(9, 6, 14, 2); break;
    case 'cap': R(7, 5, 18, 4, '#5a5048'); R(6, 8, 21, 1, '#4a4038'); R(22, 8, 6, 1, '#3a3028'); H(8, 9, 1, 3); H(23, 9, 1, 3); break;
    case 'beanie': R(7, 3, 18, 6, '#c8402a'); R(7, 8, 18, 2, '#a8301e'); R(14, 1, 4, 2, '#e8e8e0'); break;
    case 'fedora': R(5, 7, 22, 2, '#3a3028'); R(9, 2, 14, 5, '#3a3028'); R(9, 5, 14, 1, '#8a6a3a'); H(8, 9, 1, 4); H(23, 9, 1, 4); break;
    case 'turban': R(7, 2, 18, 8, '#e0a020'); R(8, 1, 16, 1, '#e0a020'); R(10, 3, 12, 1, '#c88a10'); R(12, 5, 10, 1, '#c88a10'); break;
    case 'bob': H(7, 5, 18, 4); H(6, 8, 3, 13); H(23, 8, 3, 13); H(9, 8, 5, 2); break;
    case 'curly': for (let k = 0; k < 9; k++) H(5 + k * 2.6, 3 + (k % 2), 4, 4); H(5, 7, 4, 12); H(23, 7, 4, 12); H(9, 7, 3, 2); H(20, 7, 3, 2); break;
    case 'afro': H(4, 1, 24, 8); H(3, 4, 26, 6); H(3, 8, 5, 10); H(24, 8, 5, 10); for (let k = 0; k < 6; k++) R(5 + k * 4, 2 + (k % 2), 2, 1, hexShade(hc, 1.4)); break;
    case 'braids': H(7, 5, 18, 4); for (const x of [6, 8, 22, 24]) for (let y = 9; y < 28; y += 2) R(x, y, 2, 1, y % 4 ? hc : hexShade(hc, 1.5)); break;
    case 'dreads': H(7, 4, 18, 5); for (const x of [5, 7, 9, 21, 23, 25]) H(x, 8, 2, 16 + (x % 3) * 2); break;
    case 'long': H(7, 5, 18, 4); H(6, 8, 3, 18); H(23, 8, 3, 18); H(9, 8, 4, 2); H(19, 8, 4, 2); break;
    case 'wavy': H(7, 5, 18, 4); for (let y = 8; y < 26; y += 3) { H(y % 2 ? 5 : 6, y, 3, 3); H(y % 2 ? 24 : 23, y, 3, 3); } H(9, 8, 5, 2); break;
    case 'pony': H(8, 5, 16, 4); H(8, 8, 2, 4); H(22, 8, 2, 4); H(24, 9, 3, 3); H(25, 12, 3, 9); break;
    case 'bun': H(8, 5, 16, 4); H(13, 1, 6, 4); H(8, 8, 2, 5); H(22, 8, 2, 5); break;
    case 'topknot': H(9, 5, 14, 3); H(14, 1, 4, 4); break;
    case 'mid': H(7, 5, 18, 4); H(7, 8, 3, 9); H(22, 8, 3, 9); H(10, 8, 6, 2); break;
    case 'swept': H(8, 4, 16, 4); H(15, 3, 10, 3); H(8, 8, 2, 4); H(22, 8, 2, 6); break;
    case 'slick': H(8, 5, 16, 3); R(9, 6, 14, 1, hexShade(hc, 1.6)); H(8, 8, 1, 4); H(23, 8, 1, 4); break;
    case 'mohawk': H(14, 1, 4, 7); R(14, 1, 4, 1, hexShade(hc, 1.2)); R(9, 6, 5, 2, hexShade(sk, 0.9)); R(18, 6, 5, 2, hexShade(sk, 0.9)); break;
    case 'backcap': R(7, 4, 18, 5, '#2a5a9a'); R(6, 8, 20, 1, '#1e4a80'); R(2, 7, 6, 2, '#1e4a80'); R(14, 5, 3, 2, '#e8e8e0'); H(23, 9, 1, 3); break;
    case 'snapback': R(7, 4, 18, 5, '#c8402a'); R(13, 4, 6, 3, '#ffffff'); R(6, 8, 22, 1, '#1a1a1a'); R(22, 8, 7, 1, '#1a1a1a'); H(8, 9, 1, 3); break;
    case 'curtains': H(8, 5, 16, 4); H(7, 8, 4, 5); H(21, 8, 4, 5); R(15, 6, 2, 3, sk); break;
    case 'undercut': H(8, 3, 16, 5); H(18, 2, 7, 3); R(8, 8, 1, 4, hexShade(hc, 1.5)); R(23, 8, 1, 4, hexShade(hc, 1.5)); break;
    case 'manbun': H(8, 5, 16, 3); H(13, 1, 6, 3); H(8, 8, 1, 4); H(23, 8, 1, 4); break;
    case 'twists': H(6, 4, 20, 5); for (const x of [6, 9, 12, 15, 18, 21, 24]) H(x, 1 + (x % 2), 2, 4); H(6, 8, 3, 6); H(23, 8, 3, 6); break;
  }
}
const FACE_BG = ['#3a6a8a', '#8a6a3a', '#5a7a4a', '#7a4a6a', '#4a5a8a', '#8a4a3a'];
const faceCache = {};
function faceUrl(i, S = 3) {
  const k = i + '|' + S; if (faceCache[k]) return faceCache[k];
  const cv = document.createElement('canvas'); cv.width = 32 * S; cv.height = 36 * S; const g = cv.getContext('2d');
  g.fillStyle = FACE_BG[(i * 5 + ((i / 8) | 0)) % 6]; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, cv.width, 12 * S);
  drawPerson((x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * S, y * S, w * S, h * S); }, PEOPLE[i % PEOPLE.length]);
  return (faceCache[k] = cv.toDataURL());
}

// ---------- smoke from an old vehicle that has broken down ----------
function drawSmoke(x, y, z) {
  const t = performance.now() / 1000;
  for (let k = 0; k < 7; k++) { const ph = (t * 0.45 + k / 7) % 1, p = iso(x + ph * 0.05, y - ph * 0.06, z + ph * 16); ctx.fillStyle = `rgba(55,55,55,${0.8 * (1 - ph)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + ph * 3.5, 0, Math.PI * 2); ctx.fill(); }
}

// ---------- old vehicles ----------
const modelEnd = v => v.type === 'sparv' ? TRAM_MODELS[tramOf(v)].to : v.type === 'tag' ? locoOf(v).to : v.type === 'buss' ? BUS_MODELS[busOf(v)].to : truckType(v.type) ? TRUCK_CABS[cabOf(v)].to : 9999;
const modelLabel = v => v.type === 'sparv' ? TRAM_MODELS[tramOf(v)].n : v.type === 'tag' ? locoOf(v).n : v.type === 'buss' ? BUS_MODELS[busOf(v)].n : truckType(v.type) ? TRUCK_CABS[cabOf(v)].n + ' cab' : VT[v.type].n;
const yearsSince = o => (G.day - orElse(o.replaced, o.built, 0)) / 360;
const isOldV = v => !v.own && curYear() >= modelEnd(v) + 5 && yearsSince(v) >= 20;
const isOldLine = L => curYear() >= lineModel(L).to + 5 && yearsSince(L) >= 20;
const canReplace = v => !v.own && curYear() > modelEnd(v);
function oldNote(to, o) {
  if (curYear() <= to) return '';
  const old = o.kind ? isOldLine(o) : isOldV(o);
  return `<div class="row" style="color:#ffd84a">⚠️ No longer made since ${to}${old ? ' – it is old and breaks down now and then. 🔄 Replace it with a new one.' : ` – it starts to break down in ${Math.max(to + 5, Math.ceil(curYear() + 20 - yearsSince(o)))}.`}</div>`;
}
const dailyWearCompany = dailyWear;
dailyWear = function () {
  dailyWearCompany();
  for (const v of G.vehicles) {
    if (v.state === 'depot' || v.goDepot || v.fixUntil || v.broken > G.day || !isOldV(v)) continue;
    if (Math.random() < (typeof staffLv === 'function' ? staffWearF() : 1) / 70) {
      v.broken = G.day + 3; v.oldBreak = true; fx(v.px - 0.5, v.py - 0.5, '💨', '#c8c8c8');
      if (!v.oldNote) { v.oldNote = true; toast(`💨 ${esc(v.name)} is old and has broken down – tap it and 🔄 Replace it`, 4500, [vehGo(v)]); }
    }
  }
  if (typeof lines === 'function') for (const L of lines()) if (!(L.broken > G.day) && isOldLine(L) && Math.random() < 1 / 70) { L.broken = G.day + 4; if (!L.oldNote) { L.oldNote = true; toast(`💨 ${esc(L.name)} is old and has broken down – tap it and 🔄 Replace it`, 4500, [lineGo(L)]); } }
};
const pushVehicleCompany = pushVehicle;
pushVehicle = function (v, D) {
  pushVehicleCompany(v, D);
  if (!(v.broken > G.day) || !v.oldBreak || v.state === 'depot') return;
  const f = [Math.cos(v.dir), Math.sin(v.dir)], fw = v.type === 'tag' ? -0.06 : 0.09, x = v.px + f[0] * fw, y = v.py + f[1] * fw;
  const z = (v.type === 'tag' ? 8 : 5) + (typeof bridgeZAt === 'function' ? bridgeZAt(v.px, v.py) : 0);
  D.push({ d: depth(v.px, v.py) + 0.6, fn: () => drawSmoke(x, y, z) });
};

// ---------- 🔄 replace ----------
function replaceOptions(v) {
  if (v.type === 'tag') { const L = locoOf(v); return locosNow().filter(m => !!LOCOS[m].set === !!L.set && (!LOCOS[m].set || v.cargo === 'pass')); }
  if (v.type === 'buss') return busesNow();
  if (v.type === 'sparv') return tramsNow();
  return cabsNow(v.type);
}
function replacePrice(v, m) {
  if (v.type === 'tag') { const L = LOCOS[m]; return L.flex ? trainPrice(m, Math.max(2, Math.min(maxWagonsOf(m), v.wagons))) : L.set ? L.price : L.price; }
  if (v.type === 'buss') return busPrice(m);
  if (v.type === 'sparv') return tramPrice(m);
  return truckPrice(v.type, m);
}
const tradeIn = o => Math.round((o.value || 0) * 0.1 / 50) * 50;
const optPic = (v, m) => v.type === 'tag' ? trainPic(m, LOCOS[m].set && !LOCOS[m].flex ? 0 : Math.min(v.wagons, Math.max(LOCOS[m].flex ? 2 : 1, maxWagonsOf(m))), v.cargo) : v.type === 'buss' ? busPic(m) : v.type === 'sparv' ? tramPic(m) : truckPic(v.type, v.cargo, null, m);
const optInfo = (v, m) => v.type === 'tag' ? `${LOCOS[m].kmh} km/h · ${LOCOS[m].set ? (LOCOS[m].flex ? LOCOS[m].seatsPer + ' seats a car' : LOCOS[m].seats + ' seats') : 'up to ' + maxWagonsOf(m) + ' wagons'}${LOCOS[m].kind === 'electric' ? ' · ⚡ needs wires' : ''}`
  : v.type === 'buss' ? `${BUS_MODELS[m].seats} seats · ${BUS_MODELS[m].kmh} km/h` : v.type === 'sparv' ? `${TRAM_MODELS[m].seats} seats · ${TRAM_MODELS[m].kmh} km/h` : `${truckKmh(v.type, m)} km/h`;
function openReplace(v) {
  const opts = replaceOptions(v);
  // the suggestion: the newest of the same kind (a steam or diesel train is not given an electric engine that needs wires)
  let pick = v.type === 'tag' ? (opts.filter(m => LOCOS[m].kind === locoOf(v).kind).pop() || opts.filter(m => LOCOS[m].kind !== 'electric').pop() || opts[opts.length - 1])
    : v.type === 'buss' ? (opts.includes(newestBus(curYear())) ? newestBus(curYear()) : opts[opts.length - 1]) : v.type === 'sparv' ? (opts.includes(newestTram(curYear())) ? newestTram(curYear()) : opts[opts.length - 1]) : (opts.includes(newestCab(curYear())) ? newestCab(curYear()) : opts[opts.length - 1]);
  openPanel(() => {
    const w = vById(v.id); if (!w) return null;
    const price = pick ? replacePrice(w, pick) : 0, bonus = tradeIn(w), pay = Math.max(0, price - bonus);
    return {
      html: `<h3>🔄 Replace ${esc(w.name)}</h3>
      <div class="row muted">The new one takes the same route and the same stops${w.type === 'tag' ? ', and keeps the wagons' : ''}. You get a trade-in bonus for the old ${esc(modelLabel(w))}.</div>
      ${opts.length ? `<div class="row grid">${opts.map(m => `<button class="chip ${m === pick ? 'on' : ''}" data-a="m" data-v="${m}">${w.type === 'tag' ? LOCOS[m].n : w.type === 'buss' ? BUS_MODELS[m].n : w.type === 'sparv' ? TRAM_MODELS[m].n : TRUCK_CABS[m].n}<br><small>${fmt(replacePrice(w, m))}</small></button>`).join('')}</div>
      ${optPic(w, pick)}<div class="row muted">${optInfo(w, pick)}</div>
      <table class="fintab"><tr><td>New ${esc(w.type === 'tag' ? LOCOS[pick].n : w.type === 'buss' ? BUS_MODELS[pick].n : w.type === 'sparv' ? TRAM_MODELS[pick].n : TRUCK_CABS[pick].n)}</td><td>${fmt(price)}</td></tr>
      <tr><td class="pos">🎁 Trade-in for the old one</td><td class="pos">−${fmt(bonus)}</td></tr><tr class="sum"><td>You pay</td><td>${fmt(pay)}</td></tr></table>
      <button class="big" data-a="ok" ${G.money < pay ? 'disabled style="opacity:.5"' : ''}>✓ Replace – ${fmt(pay)}</button>` : '<div class="row neg">Nothing of this kind is made this year.</div>'}`,
      h: {
        m: m => { pick = m; },
        ok: () => {
          if (G.money < pay) return toast('Not enough money! Need ' + fmt(pay));
          spend(pay); fx(w.px - 0.5, w.py - 0.5, '-' + fmt(pay), '#ff9a8a');
          if (w.type === 'tag') { w.model = pick; const L = LOCOS[pick]; if (L.flex) w.wagons = Math.max(2, Math.min(maxWagonsOf(pick), w.wagons)); else if (L.set) w.wagons = L.set; else w.wagons = Math.max(1, Math.min(maxWagonsOf(pick), w.wagons)); w.trail = w.trail || []; }
          else if (w.type === 'buss') w.bus = pick; else if (w.type === 'sparv') w.tram = pick; else w.cab = pick;
          Object.assign(w, { value: price, replaced: G.day, lastFix: G.day, broken: 0, oldBreak: false, oldNote: false, wornNote: false, status: '' });
          toast(`🔄 ${esc(w.name)} is now a new ${esc(modelLabel(w))}${w.type === 'tag' && needsWire(w) ? ' – it needs ⚡ wires all the way' : ''}`, 3500);
          if (typeof recalcWants === 'function') recalcWants(); openVehicle(w);
        },
      },
    };
  }, true);
}
function openReplaceLine(L) {
  const opts = lineModelsNow(L.kind); let pick = opts[opts.length - 1];
  openPanel(() => {
    if (!lines().includes(L)) return null;
    const M = pick && LINE_MODELS[L.kind][pick], price = pick ? linePrice(L.kind, pick) : 0, bonus = tradeIn(L), pay = Math.max(0, price - bonus);
    return {
      html: `<h3>🔄 Replace ${esc(L.name)}</h3><div class="row muted">The new one keeps the line and the cargo.</div>
      ${opts.length ? `<div class="row grid">${opts.map(m => `<button class="chip ${m === pick ? 'on' : ''}" data-a="m" data-v="${m}">${LINE_MODELS[L.kind][m].n}<br><small>${LINE_MODELS[L.kind][m].cap} ${L.kind === 'ship' ? 't' : 'seats'} · ${fmt(linePrice(L.kind, m))}</small></button>`).join('')}</div>
      <table class="fintab"><tr><td>New ${M.n}</td><td>${fmt(price)}</td></tr><tr><td class="pos">🎁 Trade-in for the old one</td><td class="pos">−${fmt(bonus)}</td></tr><tr class="sum"><td>You pay</td><td>${fmt(pay)}</td></tr></table>
      <button class="big" data-a="ok" ${G.money < pay ? 'disabled style="opacity:.5"' : ''}>✓ Replace – ${fmt(pay)}</button>` : '<div class="row neg">Nothing of this kind is made this year.</div>'}`,
      h: { m: m => { pick = m; }, ok: () => { if (G.money < pay) return toast('Not enough money!'); spend(pay); Object.assign(L, { model: pick, value: price, replaced: G.day, broken: 0, oldNote: false, status: '' }); toast(`🔄 ${esc(L.name)} is now a new ${M.n}`); openLine(L); } },
    };
  }, true);
}

// ---------- the head office and the offices ----------
const HQ_UP_PRICE = [50000, 80000, 120000, 170000, 230000, 300000, 400000, 550000];
const OFFICE_BUILD = 15000, OFFICE_UP_PRICE = [20000, 35000, 60000, 100000];
// one head office step for every 2 pieces of land you buy (old saves keep what their opened maps gave)
const hqUnlocked = () => { const W = G.world, maps = W ? W.open.filter(Boolean).length - 1 : 0, land = G.land ? Math.floor((G.land.bought || 0) / 2) : 0; return Math.min(8, Math.max(maps, land)); };
const hqLandLeft = () => G.land ? 2 - (G.land.bought || 0) % 2 : 2;
const hqStep = () => (G.hqUp || 0) > 0 ? 3 + G.hqUp : curYear() < 1940 ? 1 : curYear() < 1950 ? 2 : 3;
const propTiles = p => p.kind === 'hq' ? [idx(p.x, p.y), p.horiz ? idx(p.x + 1, p.y) : idx(p.x, p.y + 1)] : [idx(p.x, p.y)];
const propStep = p => p.kind === 'hq' ? hqStep() : p.step || 1;
// A painter for buildings: (x, y) along and across the building, z up. The same steps draw the building on the map
// (turned to the view) and in the little pictures on the properties page.
// Every solid part is kept as an item and drawn at done(), the ones at the back first as seen from the way the map
// is turned: a car behind the house is hidden by it from every side.
function painter(proj, vis, toW, g) {
  const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fill(); };
  const P = (x, y, z) => { const [a, b] = toW(x, y); return proj(a, b, z); };
  const light = n => { const r = vis(n); return 0.6 + 0.3 * (r[1] - r[0] + 1.4) / 2.8; };
  const rect = (x, y, w, d) => { const c = [toW(x, y), toW(x + w, y), toW(x + w, y + d), toW(x, y + d)]; const xs = c.map(q => q[0]), ys = c.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const items = [], floor = [], ex = vis([1, 0]), ey = vis([0, 1]);
  const item = (x, y, w, d, z0, z1, fn) => {
    const [x0, y0, x1, y1] = rect(x, y, w, d), us = [x0 * ex[0] + y0 * ey[0], x1 * ex[0] + y1 * ey[0]], vs = [x0 * ex[1] + y0 * ey[1], x1 * ex[1] + y1 * ey[1]];
    const it = { k: [x, y, w, d].join(), u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs), z0, z1, fns: [fn] }; items.push(it); return it;
  };
  const onto = (k, fn) => { if (!items.length) return floor.push(fn); (items.slice().reverse().find(i => i.k === k) || items[items.length - 1]).fns.push(fn); }; // windows belong to their wall
  const behind = (a, b) => a.u1 <= b.u0 + 0.004 || a.v1 <= b.v0 + 0.004 || a.z1 <= b.z0 + 0.1;
  const done = () => {
    for (const f of floor) f();
    const left = items.slice();
    while (left.length) {
      let k = left.findIndex(b => !left.some(a => a !== b && behind(a, b) && !behind(b, a))); if (k < 0) k = 0;
      for (const f of left.splice(k, 1)[0].fns) f();
    }
    items.length = floor.length = 0;
  };
  const box = (x, y, w, d, z, h, col, top) => { item(x, y, w, d, z, z + h, () => rawBox(x, y, w, d, z, h, col, top)); };
  const rawBox = (x, y, w, d, z, h, col, top) => {
    const [x0, y0, x1, y1] = rect(x, y, w, d);
    for (const [n, a, b] of [[[1, 0], [x1, y0], [x1, y1]], [[0, 1], [x1, y1], [x0, y1]], [[-1, 0], [x0, y1], [x0, y0]], [[0, -1], [x0, y0], [x1, y0]]]) {
      const r = vis(n); if (r[0] + r[1] <= 0) continue;
      poly([proj(a[0], a[1], z), proj(b[0], b[1], z), proj(b[0], b[1], z + h), proj(a[0], a[1], z + h)], shade(col, light(n)));
    }
    poly([proj(x0, y0, z + h), proj(x1, y0, z + h), proj(x1, y1, z + h), proj(x0, y1, z + h)], top || shade(col, 1.12));
  };
  // windows on a long side (side 'l': across the building, 'r': along it) – on whichever of the two faces shows
  const win = (side, x, y, w, d, z0, z1, rows, per, c) => onto([x, y, w, d].join(), () => rawWin(side, x, y, w, d, z0, z1, rows, per, c));
  const rawWin = (side, x, y, w, d, z0, z1, rows, per, c) => {
    const [x0, y0, x1, y1] = rect(x, y, w, d), alongX = (side === 'l') === (toW(1, 0)[0] !== toW(0, 0)[0]);
    let n = alongX ? [0, 1] : [1, 0]; { const r = vis(n); if (r[0] + r[1] <= 0) n = [-n[0], -n[1]]; }
    for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) {
      const za = z0 + (r + 0.25) * (z1 - z0) / rows, zb = z0 + (r + 0.75) * (z1 - z0) / rows;
      if (alongX) { const a = x0 + (k + 0.25) * (x1 - x0) / per, b = x0 + (k + 0.75) * (x1 - x0) / per, yy = n[1] > 0 ? y1 : y0; poly([proj(a, yy, za), proj(b, yy, za), proj(b, yy, zb), proj(a, yy, zb)], c); }
      else { const a = y0 + (k + 0.25) * (y1 - y0) / per, b = y0 + (k + 0.75) * (y1 - y0) / per, xx = n[0] > 0 ? x1 : x0; poly([proj(xx, a, za), proj(xx, b, za), proj(xx, b, zb), proj(xx, a, zb)], c); }
    }
  };
  const ground = (x, y, w, d, c) => { floor.push(() => rawGround(x, y, w, d, c)); };
  const rawGround = (x, y, w, d, c) => { const [x0, y0, x1, y1] = rect(x, y, w, d); poly([proj(x0, y0, 0.2), proj(x1, y0, 0.2), proj(x1, y1, 0.2), proj(x0, y1, 0.2)], c); };
  const S = proj(0, 0, 0).y - proj(0, 0, 1).y; // how big one step of height is
  return {
    box, ground, item, floor, done, kit: { poly, proj, P, toW, vis, light, rawBox, S, g },
    winL: (x, y, w, d, z0, z1, rows, per, c) => win('l', x, y, w, d, z0, z1, rows, per, c),
    winR: (x, y, w, d, z0, z1, rows, per, c) => win('r', x, y, w, d, z0, z1, rows, per, c),
    roof: (x, y, w, d, z, h, col) => { for (let k = 0; k < 3; k++) box(x, y + d * k / 6, w, d * (1 - k / 3), z + h * k / 3, h / 3, col, hexShade(col, 1.15 - k * 0.05)); },
    car: (x, y, c) => { item(x, y, 0.22, 0.12, 0.2, 5.7, () => { rawBox(x, y, 0.22, 0.12, 0.2, 3, c, hexShade(c, 1.2)); rawBox(x + 0.04, y + 0.01, 0.12, 0.1, 3.2, 2.5, c, '#9cc2de'); }); },
    lines: (x, y, w, n) => { for (let i = 0; i <= n; i++) ground(x + i * w / n, y, 0.02, 0.35, '#e8e8e0'); },
    flag: (x, y, z, c) => { item(x, y, 0.01, 0.01, z, z + 28, () => { const p = P(x, y, z), s = Math.max(0.4, S); g.fillStyle = '#5a5a5a'; g.fillRect(p.x, p.y - 28 * s, 2 * s, 28 * s); poly([{ x: p.x + 2 * s, y: p.y - 28 * s }, { x: p.x + 16 * s, y: p.y - 24 * s }, { x: p.x + 2 * s, y: p.y - 19 * s }], c); }); },
    pad: (x, y, z) => { item(x, y, 0.01, 0.01, z, z + 1, () => { const p = P(x, y, z); g.strokeStyle = '#ffd84a'; g.lineWidth = 1.5 * S; g.beginPath(); g.ellipse(p.x, p.y, 12 * S, 6 * S, 0, 0, Math.PI * 2); g.stroke(); }); },
  };
}
const GRAVEL = '#b8a888', ASPH = '#5a5a5e', LAWN = '#5a8a3a', SIGN = '#2a5a9a';
const HQ_STEPS = [
  { n: 'Wooden house', d(t) { t.ground(0, 0, 2, 1, LAWN); t.box(0.25, 0.2, 0.9, 0.6, 0, 14, '#9a6a3a'); t.roof(0.2, 0.15, 1.0, 0.7, 14, 12, '#7a3a2a'); t.winL(0.25, 0.2, 0.9, 0.6, 2, 12, 1, 3, '#f0dc8a'); t.box(0.5, 0.78, 0.4, 0.04, 16, 4, SIGN, '#3a6aaa'); t.car(1.4, 0.4, '#2a2a2a'); } },
  { n: 'Two-storey wooden house', d(t) { t.ground(0, 0, 2, 1, LAWN); t.ground(1.15, 0.1, 0.8, 0.8, GRAVEL); t.box(0.15, 0.15, 0.9, 0.7, 0, 26, '#a8784a'); t.roof(0.1, 0.1, 1.0, 0.8, 26, 13, '#5a3a2a'); t.winL(0.15, 0.15, 0.9, 0.7, 2, 24, 2, 3, '#f0dc8a'); t.winR(0.15, 0.15, 0.9, 0.7, 2, 24, 2, 2, '#e0cc7a'); t.box(0.45, 0.83, 0.4, 0.04, 14, 4, SIGN, '#3a6aaa'); t.car(1.3, 0.3, '#2a2a2a'); t.car(1.55, 0.55, '#7a1f2a'); } },
  { n: 'House with a big gravel parking', d(t) { t.ground(0, 0, 2, 1, GRAVEL); t.box(0.1, 0.15, 0.85, 0.7, 0, 16, '#e8dcc0', '#9a5a3a'); t.winL(0.1, 0.15, 0.85, 0.7, 3, 13, 1, 4, '#3a4a5a'); t.box(0.25, 0.83, 0.55, 0.04, 17, 4, SIGN, '#3a6aaa'); for (const [x, y, c] of [[1.1, 0.15, '#3a6a9a'], [1.4, 0.15, '#2a2a2a'], [1.1, 0.6, '#c8402a'], [1.5, 0.6, '#3a8a5a']]) t.car(x, y, c); } },
  { n: 'Two-storey brick office', d(t) { t.ground(0, 0, 2, 1, GRAVEL); t.box(0.1, 0.1, 1.0, 0.8, 0, 30, '#9a4a3a', '#6a5a50'); t.winL(0.1, 0.1, 1.0, 0.8, 3, 28, 2, 4, '#f0dc8a'); t.winR(0.1, 0.1, 1.0, 0.8, 3, 28, 2, 3, '#e0cc7a'); t.box(0.3, 0.88, 0.6, 0.04, 31, 5, SIGN, '#3a6aaa'); for (const [x, y] of [[1.25, 0.2], [1.55, 0.2], [1.25, 0.6]]) t.car(x, y, '#3a3a3a'); } },
  { n: 'Brick office, tarmac parking', d(t) { t.ground(0, 0, 2, 1, ASPH); t.lines(1.15, 0.05, 0.8, 3); t.lines(1.15, 0.6, 0.8, 3); t.box(0.1, 0.1, 1.0, 0.8, 0, 34, '#9a4a3a', '#6a5a50'); t.winL(0.1, 0.1, 1.0, 0.8, 3, 32, 2, 5, '#f0dc8a'); t.winR(0.1, 0.1, 1.0, 0.8, 3, 32, 2, 3, '#e0cc7a'); t.box(0.05, 0.05, 1.1, 0.9, 34, 3, '#c8b8a0'); t.box(0.3, 0.92, 0.6, 0.04, 37, 6, SIGN, '#3a6aaa'); for (const [x, y, c] of [[1.22, 0.12, '#2a2a2a'], [1.5, 0.12, '#3a6a9a'], [1.22, 0.66, '#c8402a'], [1.75, 0.66, '#e8e8e0']]) t.car(x, y, c); } },
  { n: 'Three-storey office', d(t) { t.ground(0, 0, 2, 1, ASPH); t.lines(1.25, 0.05, 0.7, 3); t.lines(1.25, 0.6, 0.7, 3); t.box(0.08, 0.08, 1.1, 0.84, 0, 48, '#a85a42', '#6a5a50'); t.winL(0.08, 0.08, 1.1, 0.84, 4, 46, 3, 5, '#f0dc8a'); t.winR(0.08, 0.08, 1.1, 0.84, 4, 46, 3, 3, '#e0cc7a'); t.box(0.03, 0.03, 1.2, 0.94, 48, 3, '#c8b8a0'); t.flag(1.0, 0.2, 51, '#c8402a'); for (const [x, y, c] of [[1.32, 0.12, '#2a2a2a'], [1.58, 0.12, '#3a6a9a'], [1.32, 0.66, '#c8402a']]) t.car(x, y, c); } },
  { n: 'Four-storey stone office', d(t) { t.ground(0, 0, 2, 1, ASPH); t.lines(1.3, 0.05, 0.65, 3); t.lines(1.3, 0.6, 0.65, 3); t.box(0.08, 0.08, 1.15, 0.84, 0, 62, '#c8bfae', '#9a948a'); t.winL(0.08, 0.08, 1.15, 0.84, 6, 60, 4, 6, '#3a4a5a'); t.winR(0.08, 0.08, 1.15, 0.84, 6, 60, 4, 4, '#2e3c4a'); for (const x of [0.45, 0.65, 0.85]) t.box(x, 0.9, 0.06, 0.06, 0, 16, '#e8e0d0'); t.flag(1.05, 0.2, 62, '#c8402a'); for (const [x, y, c] of [[1.36, 0.12, '#2a2a2a'], [1.62, 0.66, '#3a6a9a']]) t.car(x, y, c); } },
  { n: 'Six-storey head office', d(t) { t.ground(0, 0, 2, 1, ASPH); t.lines(1.35, 0.05, 0.6, 2); t.box(0.06, 0.06, 1.25, 0.88, 0, 90, '#c8bfae', '#9a948a'); t.winL(0.06, 0.06, 1.25, 0.88, 6, 86, 6, 6, '#3a4a5a'); t.winR(0.06, 0.06, 1.25, 0.88, 6, 86, 6, 4, '#2e3c4a'); t.box(0.02, 0.02, 1.33, 0.96, 90, 4, '#a8a090'); for (const x of [0.4, 0.62, 0.84]) t.box(x, 0.94, 0.07, 0.07, 0, 20, '#e8e0d0'); t.flag(1.1, 0.25, 94, '#c8402a'); t.car(1.45, 0.15, '#2a2a2a'); t.box(1.45, 0.55, 0.45, 0.4, 0, 10, '#8a8e94'); } },
  { n: 'Eight-storey office', d(t) { t.ground(0, 0, 2, 1, ASPH); t.box(1.4, 0.1, 0.55, 0.8, 0, 22, '#8a8e94', '#9a9ea4'); t.box(0.06, 0.06, 1.25, 0.88, 0, 118, '#b8bcc0', '#9a9ea4'); t.winL(0.06, 0.06, 1.25, 0.88, 6, 116, 8, 6, '#4a6a8a'); t.winR(0.06, 0.06, 1.25, 0.88, 6, 116, 8, 4, '#3a5a7a'); t.flag(1.1, 0.25, 118, '#c8402a'); } },
  { n: 'Glass tower', d(t) { t.ground(0, 0, 2, 1, ASPH); t.box(0.05, 0.05, 1.9, 0.9, 0, 20, '#8a8e94', '#a8acb0'); t.box(0.3, 0.12, 1.2, 0.76, 20, 150, '#4a7aa0', '#6a9ac0'); t.winL(0.3, 0.12, 1.2, 0.76, 22, 168, 14, 5, '#9cc8e8'); t.winR(0.3, 0.12, 1.2, 0.76, 22, 168, 14, 3, '#7aa8c8'); t.box(0.7, 0.3, 0.5, 0.4, 170, 10, '#c8ccd2'); } },
  { n: 'Skyscraper with your logo', d(t) { t.ground(0, 0, 2, 1, ASPH); t.box(0.05, 0.05, 1.9, 0.9, 0, 24, '#8a8e94', '#a8acb0'); t.box(0.25, 0.1, 1.3, 0.8, 24, 200, '#2e5a80', '#4a7aa0'); t.winL(0.25, 0.1, 1.3, 0.8, 26, 222, 18, 5, '#9cc8e8'); t.winR(0.25, 0.1, 1.3, 0.8, 26, 222, 18, 3, '#7aa8c8'); t.box(0.45, 0.25, 0.9, 0.5, 224, 14, '#c8ccd2', '#d8dce0'); t.box(0.6, 0.86, 0.6, 0.04, 226, 10, '#ffd84a', '#ffd84a'); t.pad(0.9, 0.5, 238); } },
];
const OFFICE_STEPS = [
  { n: 'Shop office', d(t) { t.ground(0, 0, 1, 1, LAWN); t.ground(0.55, 0.1, 0.4, 0.8, GRAVEL); t.box(0.08, 0.15, 0.45, 0.7, 0, 18, '#b8a07a', '#8a7a60'); t.winL(0.08, 0.15, 0.45, 0.7, 3, 16, 1, 2, '#f0dc8a'); t.box(0.08, 0.85, 0.45, 0.1, 12, 2, '#c8402a', '#e05a40'); t.car(0.65, 0.35, '#2a2a2a'); } },
  { n: 'Shop office, gravel parking', d(t) { t.ground(0, 0, 1, 1, GRAVEL); t.box(0.06, 0.1, 0.5, 0.8, 0, 20, '#c8b08a', '#8a7a60'); t.winL(0.06, 0.1, 0.5, 0.8, 3, 18, 1, 2, '#f0dc8a'); t.winR(0.06, 0.1, 0.5, 0.8, 3, 18, 1, 2, '#e0cc7a'); t.box(0.06, 0.9, 0.5, 0.08, 13, 2, '#c8402a', '#e05a40'); t.car(0.62, 0.15, '#2a2a2a'); t.car(0.62, 0.55, '#3a6a9a'); } },
  { n: 'Two-storey town office', d(t) { t.ground(0, 0, 1, 1, ASPH); t.lines(0.6, 0.05, 0.35, 1); t.box(0.06, 0.08, 0.52, 0.84, 0, 36, '#c8bfae', '#9a948a'); t.winL(0.06, 0.08, 0.52, 0.84, 4, 34, 2, 2, '#3a4a5a'); t.winR(0.06, 0.08, 0.52, 0.84, 4, 34, 2, 3, '#2e3c4a'); t.box(0.15, 0.9, 0.35, 0.04, 26, 6, SIGN, '#3a6aaa'); t.car(0.64, 0.15, '#c8402a'); t.car(0.64, 0.58, '#2a2a2a'); } },
  { n: 'Three-storey office', d(t) { t.ground(0, 0, 1, 1, ASPH); t.lines(0.66, 0.05, 0.3, 1); t.box(0.06, 0.06, 0.58, 0.88, 0, 54, '#a85a42', '#6a5a50'); t.winL(0.06, 0.06, 0.58, 0.88, 4, 52, 3, 3, '#f0dc8a'); t.winR(0.06, 0.06, 0.58, 0.88, 4, 52, 3, 3, '#e0cc7a'); t.box(0.15, 0.92, 0.4, 0.04, 44, 7, SIGN, '#3a6aaa'); t.car(0.7, 0.2, '#3a6a9a'); } },
  { n: 'Modern office', d(t) { t.ground(0, 0, 1, 1, ASPH); t.box(0.08, 0.08, 0.84, 0.84, 0, 14, '#8a8e94', '#a8acb0'); t.box(0.15, 0.15, 0.7, 0.7, 14, 80, '#4a7aa0', '#6a9ac0'); t.winL(0.15, 0.15, 0.7, 0.7, 16, 92, 8, 3, '#9cc8e8'); t.winR(0.15, 0.15, 0.7, 0.7, 16, 92, 8, 3, '#7aa8c8'); t.box(0.3, 0.83, 0.4, 0.04, 82, 8, '#ffd84a', '#ffd84a'); } },
];
const stepsOf = kind => kind === 'hq' ? HQ_STEPS : OFFICE_STEPS;
// a little picture of a building step (for the properties page)
const propPicCache = {};
function propPicUrl(kind, step, W = 150, H = 120) {
  const k = kind + step + '|' + W; if (propPicCache[k]) return propPicCache[k];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#1e3326'; g.fillRect(0, 0, W, H);
  const len = kind === 'hq' ? 2 : 1, tall = (kind === 'hq' ? [29, 44, 32, 43, 46, 90, 106, 135, 158, 206, 236] : [26, 30, 43, 86, 104])[step - 1], s = Math.min(1.25, (H - 12) / (len * 16 + 16 + tall), (W - 10) / ((len + 1) * 32));
  const ox = W / 2 - (len - 1) * 16 * s, oy = H - 6 - (len + 1) * 16 * s;
  const proj = (x, y, z) => ({ x: ox + (x - y) * 32 * s, y: oy + (x + y) * 16 * s - z * s });
  const t = painter(proj, n => n, (x, y) => [x, y], g); stepsOf(kind)[step - 1].d(t); t.done();
  return (propPicCache[k] = cv.toDataURL());
}
// on the map
// Which sides of the building face a road. The parking is turned towards the road, and a driveway (gravel or tarmac,
// like the parking) runs from the lot out to the road, so the building and the road hang together.
const PAVE = { hq: [GRAVEL, GRAVEL, GRAVEL, GRAVEL, ASPH, ASPH, ASPH, ASPH, ASPH, ASPH, ASPH], office: [GRAVEL, GRAVEL, ASPH, ASPH, ASPH] };
function propLayout(p) {
  const tiles = propTiles(p), sides = [];
  tiles.forEach((i, ti) => DIRS.forEach(([dx, dy]) => { const x = i % N + dx, y = ((i / N) | 0) + dy; if (inb(x, y) && G.road[idx(x, y)] && !tiles.includes(idx(x, y))) sides.push({ ti, x: i % N, y: (i / N) | 0, dx, dy }); }));
  const len = p.kind === 'hq' ? 2 : 1;
  let swap = p.kind === 'hq' ? !p.horiz : false, mx = false;
  if (p.kind === 'hq') mx = sides.length > 0 && sides.every(r => r.ti === 0); // the road is by the first tile: put the parking there
  else { const r = sides.find(q => q.dx === 1) || sides.find(q => q.dx === -1) || sides.find(q => q.dy === 1) || sides.find(q => q.dy === -1); if (r) { swap = r.dx === 0; mx = (r.dx || r.dy) < 0; } }
  const toW = (x, y) => { const a = mx ? len - x : x; return swap ? [p.x + y, p.y + a] : [p.x + a, p.y + y]; };
  return { sides, toW, len, way: (swap ? 's' : '') + (mx ? 'm' : '') };
}
// the building as a sprite in the same pixels as the houses round it (cx, cy: its middle on the map)
function propSprite(kind, step, L, cx, cy) {
  return sprite('prop' + kind + step + L.way + ROT, 170, 370, 325, g => {
    const proj = (x, y, z) => { const [u, v] = rotVec(x - cx, y - cy); return { x: (u - v) * TW / 2, y: (u + v) * TH / 2 - z }; };
    const t = painter(proj, n => rotVec(n[0], n[1]), L.toW, g); stepsOf(kind)[step - 1].d(t); t.done();
  });
}
function drawDriveways(p, sides) {
  ctx.fillStyle = PAVE[p.kind][propStep(p) - 1];
  for (const r of sides) {
    let x0, x1, y0, y1;
    if (r.dx) { x0 = r.dx > 0 ? r.x + 1 : r.x - 0.32; x1 = x0 + 0.32; y0 = r.y + 0.22; y1 = r.y + 0.78; }
    else { y0 = r.dy > 0 ? r.y + 1 : r.y - 0.32; y1 = y0 + 0.32; x0 = r.x + 0.22; x1 = r.x + 0.78; }
    const c = [iso(x0, y0, 0.1), iso(x1, y0, 0.1), iso(x1, y1, 0.1), iso(x0, y1, 0.1)];
    ctx.beginPath(); c.forEach((q, k) => k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
  }
}
function pushProp(D, vis) {
  const p = G.prop; if (!p) return;
  const len = p.kind === 'hq' ? 2 : 1, cx = p.x + (p.horiz ? len / 2 : 0.5), cy = p.y + (p.horiz ? 0.5 : len / 2), c = iso(cx, cy); if (!vis(c)) return;
  const L = propLayout(p);
  D.push({ d: depth(cx, cy) - 0.6, fn: () => drawDriveways(p, L.sides) }); // under the building and the cars on the road
  D.push({ d: depth(cx, cy) + 0.3, s: propSprite(p.kind, propStep(p), L, cx, cy), p: c });
}
let placing = null; // { kind, horiz, tiles, ok, why }
function placeTiles(kind, x, y, horiz) { return kind === 'hq' ? [[x, y], horiz ? [x + 1, y] : [x, y + 1]] : [[x, y]]; }
function placeCheck(tiles) {
  const ids = [];
  for (const [x, y] of tiles) {
    if (!inb(x, y)) return { why: 'Too close to the edge' };
    const i = idx(x, y), o = occ[i];
    if (G.terrain[i] === 1) return { why: 'Not on water' };
    if (G.road[i] || G.rail[i]) return { why: 'Not on a road or track – right next to one' };
    if (o && o.k !== 'h') return { why: 'Something is in the way (only houses can be moved)' };
    if (typeof magHas === 'function' && magHas(i)) return { why: 'Not under the maglev guideway' };
    ids.push(i);
  }
  const road = tiles.some(([x, y]) => DIRS.some(([a, b]) => inb(x + a, y + b) && G.road[idx(x + a, y + b)]));
  if (!road) return { why: 'It must stand next to a road' };
  return { ok: true, ids };
}
function startPlace(kind) {
  closePanel(); endPick(); placing = { kind, horiz: true, tiles: null };
  $('#banner span').innerHTML = kind === 'hq' ? '🏢 Tap where your head office goes (2 tiles, next to a road)' : `🏬 Tap where your office goes (1 tile, next to a road) – ${fmt(OFFICE_BUILD)}`;
  $('#bannerX').textContent = kind === 'hq' ? 'Later' : 'Later'; $('#bannerOk').style.display = 'none'; $('#banner').style.display = 'flex';
}
function stopPlace() { placing = null; $('#banner').style.display = 'none'; $('#bannerX').textContent = 'Cancel'; }
function placeTap(x, y) {
  placing.tiles = placeTiles(placing.kind, x, y, placing.horiz); placing.at = [x, y];
  const c = placeCheck(placing.tiles); placing.ok = !!c.ok; placing.why = c.why;
  const houses = c.ok ? c.ids.filter(i => occ[i] && occ[i].k === 'h').length : 0, cost = placing.kind === 'hq' ? 0 : OFFICE_BUILD;
  openPanel(() => ({
    html: `<h3>${placing.kind === 'hq' ? '🏢 Head office here?' : '🏬 Office here?'}</h3>
    ${placing.ok ? `<div class="row">${houses ? `🏠 ${houses} house${houses > 1 ? 's' : ''} in the way will move to the nearest free spot by a road.` : 'Free land next to a road.'}</div>` : `<div class="row neg">${placing.why}</div>`}
    <div class="row grid">${placing.kind === 'hq' ? '<button class="chip" data-a="turn">↻ Turn</button>' : ''}<button class="chip" data-a="later">Later</button></div>
    <button class="big" data-a="ok" ${placing.ok && G.money >= cost ? '' : 'disabled style="opacity:.5"'}>✓ Build here${cost ? ' – ' + fmt(cost) : ' – free'}</button>`,
    h: { turn: () => { placing.horiz = !placing.horiz; placeTap(...placing.at); }, later: () => { closePanel(); stopPlace(); toast('You can place it later: 🏢 HQ → 🏠 Properties'); }, ok: () => buildProp() },
  }));
}
// a house in the way moves to the nearest free spot by a road (a short new road is made if there is none)
function moveHouseAway(i, keep) {
  const o = occ[i], t = G.towns[o.t], x = i % N, y = (i / N) | 0;
  const m = { from: i, t: t.id, kind: houseKind(x, y, t), lv: levelOf(t, i), civic: civicAt(t, i) };
  t.houses = t.houses.filter(h => h !== i); delete t.lv[i]; delete t.civic[i]; occ[i] = null; redrawAround(x, y);
  const free = j => canHouse(j) && !keep.includes(j), byRoad = (X, Y) => DIRS.some(([a, b]) => inb(X + a, Y + b) && G.road[idx(X + a, Y + b)]);
  let best = -1, bd = 1e9, stub = -1;
  for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) { const X = x + dx, Y = y + dy; if (!inb(X, Y)) continue; const j = idx(X, Y), d = Math.hypot(dx, dy); if (d < bd && free(j) && byRoad(X, Y)) { bd = d; best = j; } }
  if (best < 0) { bd = 1e9; for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) { const X = x + dx, Y = y + dy; if (!inb(X, Y)) continue; const j = idx(X, Y), d = Math.hypot(dx, dy); if (d >= bd || !free(j)) continue; for (const [a, b] of DIRS) { if (!inb(X + a, Y + b)) continue; const e = idx(X + a, Y + b); if (free(e) && byRoad(X + a, Y + b)) { bd = d; best = j; stub = e; break; } } } }
  if (best < 0) { toast('No room nearby – a house was torn down'); return; }
  if (stub >= 0) { G.road[stub] = 1; if (G.terrain[stub] === 2) G.terrain[stub] = 0; redrawAround(stub % N, (stub / N) | 0); }
  if (G.terrain[best] === 2) G.terrain[best] = 0;
  const site = { i: best, t: m.t, kind: m.kind, lv: m.lv, civic: m.civic, start: G.day, until: G.day + HOUSE_MOVE[m.kind].days };
  G.sites.push(site); occ[best] = { k: 'c', site }; redrawAround(best % N, (best / N) | 0);
}
function buildProp() {
  const pl = placing; if (!pl || !pl.ok) return;
  const cost = pl.kind === 'hq' ? 0 : OFFICE_BUILD; if (G.money < cost) return toast('Not enough money! Need ' + fmt(cost));
  const ids = pl.tiles.map(([x, y]) => idx(x, y));
  for (const i of ids) { if (G.terrain[i] === 2) G.terrain[i] = 0; }
  for (const i of ids) if (occ[i] && occ[i].k === 'h') moveHouseAway(i, ids);
  const [x, y] = pl.tiles[0];
  G.prop = pl.kind === 'hq' ? { kind: 'hq', x, y, horiz: pl.horiz } : { kind: 'office', x, y, horiz: true, step: 1 };
  if (pl.kind === 'hq') G.hqMap = G.world ? G.world.active : 4;
  for (const i of ids) { occ[i] = { k: 'p' }; redrawAround(i % N, (i / N) | 0); }
  if (cost) { spend(cost); fx(x, y, '-' + fmt(cost), '#ff9a8a'); }
  recalcCatchments(); closePanel(); stopPlace();
  toast(pl.kind === 'hq' ? `🏢 ${esc(G.company)} has a head office! Tap 🏢 HQ next to the money to see your company` : '🏬 The office is built – you can buy vehicles on this map', 4000);
}
const propRebuildOcc = rebuildOcc;
rebuildOcc = function () { propRebuildOcc(); if (G && G.prop) for (const i of propTiles(G.prop)) occ[i] = { k: 'p' }; };
const propBuildCost = buildCost;
buildCost = function (kind, i) { if (kind === 'riv' && occ[i] && occ[i].k === 'p') return -1; return propBuildCost(kind, i); };
const propPushSignals = pushSignals;
pushSignals = function (D, vis) {
  propPushSignals(D, vis);
  try { pushProp(D, vis); } catch (e) { gameError(e, 'drawing the office'); }
  if (placing && placing.tiles) D.push({ d: 1e9, fn: () => { ctx.fillStyle = placing.ok ? 'rgba(90,255,90,.45)' : 'rgba(255,60,60,.45)'; for (const [x, y] of placing.tiles) { if (!inb(x, y)) continue; quadPath(x, y, x + 1, y + 1); ctx.fill(); } } });
};
const propOnTap = onTap;
onTap = function (sxp, syp) {
  const t = s2t(sxp, syp);
  if (placing && inb(t.x, t.y)) return placeTap(t.x, t.y);
  if (tool === 'info' && inb(t.x, t.y) && occ[idx(t.x, t.y)] && occ[idx(t.x, t.y)].k === 'p' && !pick && !moveQueue.length) return openProperty(G.world ? G.world.active : 4);
  return propOnTap(sxp, syp);
};
const propBannerX = $('#bannerX').onclick;
$('#bannerX').onclick = function (e) { if (placing) { closePanel(); stopPlace(); toast('You can place it later: 🏢 HQ → 🏠 Properties'); return; } return propBannerX && propBannerX.call(this, e); };
// a new map: place an office there
const propSwitchMap = switchMap;
switchMap = function (k) {
  const W = worldInit(), fresh = k !== W.active && !W.maps[k];
  propSwitchMap(k);
  if (G.ceo && !G.prop && fresh) setTimeout(() => { toast(`🗺️ Welcome to the ${MAP_NAMES[k]}! Place your office here – and your head office can be upgraded once more`, 4500); startPlace('office'); }, 300);
};
// no office on this map, no new vehicles (only in games with a CEO and an HQ)
const propBuyTrainAt = buyTrainAt;
buyTrainAt = function (p, stops) {
  if (G.ceo && !G.prop) { toast(`🏢 Build your ${G.hqMap == null ? 'head office' : 'office'} on this map first (🏢 HQ → 🏠 Properties)`, 3500); return; }
  return propBuyTrainAt(p, stops);
};

// ---------- full pages (the company, the island) – like the finances page ----------
const pageStack = []; let pageSpeed = 1;
function openPage(title, render) {
  if (!G) return;
  if (el('pg').classList.contains('hide')) { pageSpeed = speed; speed = 0; /* 0 = paused: it stays paused when you come back */ closePanel(); endPick(); pageStack.length = 0; }
  pageStack.push({ title, render }); drawPage(); el('pg').classList.remove('hide'); el('pgList').scrollTop = 0;
}
function drawPage() {
  const p = pageStack[pageStack.length - 1]; if (!p) return closePageAll();
  const r = p.render(); if (!r) return closePageAll();
  el('pgTitle').textContent = p.title; el('pgList').innerHTML = r.html; el('pgList')._h = r.h || {};
}
function pageBack() { pageStack.pop(); if (pageStack.length) { drawPage(); el('pgList').scrollTop = 0; } else closePageAll(); }
function closePageAll() { if (el('pg').classList.contains('hide')) return; pageStack.length = 0; el('pg').classList.add('hide'); speed = pageSpeed; updateTop(); }
el('pgBack').onclick = pageBack;
el('pgList').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const f = el('pgList')._h[b.dataset.a]; if (!f) return;
  const top = pageStack[pageStack.length - 1]; f(b.dataset.v);
  if (!el('pg').classList.contains('hide') && pageStack[pageStack.length - 1] === top) drawPage();
});

// ---------- the 🏢 HQ button: the company ----------
const ceoFace = () => G.ceo ? G.ceo.face : 0;
// ---------- 📈 the company over 20 years: a chart under the buttons ----------
let hqChart = 'veh';
// every vehicle the company has, on all maps: trains, buses, trucks, trams, maglev trains, ships and planes
function fleetNow() {
  let n = G.vehicles.filter(v => !v.own).length + (typeof lines === 'function' ? lines().length : 0) + (G.mag ? G.mag.tr.length : 0) + (G.metro ? G.metro.tr.length : 0);
  const W = G.world; if (W && W.maps) W.maps.forEach((m, k) => { if (m && k !== W.active) n += (m.vehicles || []).filter(v => !v.own).length + (m.mag && m.mag.tr ? m.mag.tr.length : 0); });
  return n;
}
const HQ_CHARTS = { veh: { i: '🚗', n: 'Vehicles', col: '#4a9ad8', f: n => String(n) }, inc: { i: '💰', n: 'Income', col: '#5ab04a', f: n => fmt(n) } };
function hqChartHtml() {
  const now = yearNow(), start = Math.max(baseYear(), now - 19), hist = new Map((G.finHist || []).map(r => [r.y, r]));
  const val = y => {
    if (y > now) return null;
    if (y === now) return hqChart === 'veh' ? fleetNow() : Math.round(G.incomeYear);
    const r = hist.get(y); if (!r) return null;
    return hqChart === 'veh' ? orElse(r.fleet, Object.values(r.cnt || {}).reduce((a, b) => a + b, 0)) : r.inc;
  };
  const C = HQ_CHARTS[hqChart], ys = Array.from({ length: 20 }, (_, k) => start + k), vs = ys.map(val), top = Math.max(1, ...vs.filter(v => v != null));
  const bars = ys.map((y, k) => { const v = vs[k]; return `<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0" title="${y}: ${v == null ? '–' : C.f(v)}">${v != null && v > 0 ? `<i style="display:block;height:${Math.max(2, v / top * 100)}%;background:${C.col};${y === now ? 'opacity:.55;' : ''}border-radius:2px 2px 0 0"></i>` : ''}</div>`; }).join('');
  const labels = ys.map((y, k) => `<small style="flex:1;text-align:center;font-size:9px;color:var(--muted);min-width:0">${k % 5 === 0 || k === 19 ? "'" + String(y).slice(2) : ''}</small>`).join('');
  return `<div class="box" style="margin-top:12px"><h4>📈 The company, ${start}–${start + 19}</h4>
    <div class="row grid">${Object.entries(HQ_CHARTS).map(([k, q]) => `<button class="chip ${k === hqChart ? 'on' : ''}" data-a="chart" data-v="${k}">${q.i} ${q.n}</button>`).join('')}</div>
    <div class="row" style="justify-content:space-between;display:flex"><span class="muted">${C.i} ${C.n} ${hqChart === 'inc' ? 'per year' : 'at the end of each year'}</span><b>${C.f(orElse(vs[now - start], 0))}</b></div>
    <div style="display:flex;gap:2px;height:130px;align-items:stretch;border-bottom:1px solid var(--muted);padding-top:4px">${bars}</div>
    <div style="display:flex;gap:2px;margin-top:2px">${labels}</div>
    <div class="row muted" style="font-size:12px">Highest: ${C.f(top)}. The last bar is this year so far. More charts are coming later.</div></div>`;
}
function openHQ() {
  openPage('🏢 Your company', () => {
    const W = G.world, hqWhere = G.hqMap != null && W ? MAP_NAMES[G.hqMap] : null;
    return {
      html: `<div style="display:flex;gap:12px;align-items:center"><img src="${faceUrl(ceoFace(), 3)}" style="width:96px;height:108px;image-rendering:pixelated;border-radius:4px;border:3px solid #c8a040">
        <div><h3 style="margin:0;display:flex;gap:6px;align-items:center">${G.logo != null ? `<img src="${logoUrl(G.logo, 2)}" style="width:28px;height:28px;image-rendering:pixelated">` : ''}${esc(G.company)}</h3><div class="row" style="margin:2px 0">${G.ceo ? 'CEO ' + esc(G.ceo.name) : '<span class="muted">No CEO yet – tap 👔 CEO</span>'}</div>
        <div class="row muted" style="margin:0">${hqWhere ? `🏢 Head office on the ${hqWhere} · step ${hqStep()} of 11` : '🏢 No head office yet'}</div></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px">
        <button data-a="veh" style="min-height:84px;font-size:17px">📋<br>Vehicles</button><button data-a="staff" style="min-height:84px;font-size:17px">👥<br>Staff<br><small>${typeof staffList === 'function' ? staffUsed() + ' of ' + staffPlaces() : ''}</small></button>
        <button data-a="ceo" style="min-height:84px;font-size:17px">👔<br>CEO (you)</button><button data-a="props" style="min-height:84px;font-size:17px">🏠<br>Properties</button>
        <button data-a="tmap" style="min-height:64px;font-size:17px;grid-column:1 / span 2">🗺️ Line map<br><small>all your lines – trains, buses, trucks, boats and planes</small></button>
        ${typeof CONTRACTS_ON !== 'undefined' && CONTRACTS_ON ? '' : '<!--'}<button data-a="ctr" style="min-height:64px;font-size:17px">📜 Contracts<br><small>${(G.contracts || []).filter(q => q.state === 'on').length} signed · ${(G.contracts || []).filter(q => q.state === 'offer').length} offers</small></button>${typeof CONTRACTS_ON !== 'undefined' && CONTRACTS_ON ? '' : '-->'}
        <button data-a="gst" style="min-height:64px;font-size:17px">📊 Goods<br><small>what each kind earns</small></button>
        ${typeof openPaper === 'function' ? `<button data-a="paper" style="min-height:64px;font-size:17px${typeof CONTRACTS_ON !== 'undefined' && CONTRACTS_ON ? ';grid-column:1 / span 2' : ''}">📰 Newspaper<br><small>the news of each year</small></button>` : ''}
        <button data-a="badges" style="min-height:84px;font-size:17px;grid-column:1 / span 2">🏅 Badges<br><small>${(() => { const B = typeof BADGES !== 'undefined' ? BADGES : [], won = G.badges || {}, got = B.filter(b => won[b.id] != null); return `${got.length} of ${B.length} unlocked<span style="display:flex;gap:4px;justify-content:center;margin-top:4px">` + got.sort((a, b) => won[b.id] - won[a.id]).slice(0, 6).map(b => medalImg(b, 26)).join('') + '</span>'; })()}</small></button></div>${hqChartHtml()}`,
      h: { tmap: () => openTransitMap(), ctr: () => openContracts(), gst: () => openGoodsStats(), paper: () => openPaper(), veh: () => { closePageAll(); openVehicleList(); }, staff: () => openStaff(), ceo: () => openCEO(), props: () => openProps(), badges: () => openBadges(), chart: v => { hqChart = v; } },
    };
  });
}
function openBadges() { openPage('🏅 Badges', () => ({ html: badgePage(false), h: {} })); }
function openCEO() {
  let choose = false, chooseLogo = false;
  openPage('👔 The CEO', () => ({
    html: `<div style="display:flex;gap:12px;align-items:center"><img src="${faceUrl(ceoFace(), 3)}" style="width:96px;height:108px;image-rendering:pixelated;border-radius:4px">
      <div><div class="row"><b>${G.ceo ? esc(G.ceo.name) : 'No name yet'}</b></div><div class="row">${esc(G.company)}</div>
      <div class="row muted">Started in ${baseYear()} · ${Math.floor(G.day / 360)} years in business</div>
      <div class="row muted">🏅 ${Object.keys(G.badges || {}).length} badges</div></div></div>
    <div class="row"><b>Name</b></div><input class="name" id="ceoName" maxlength="24" value="${esc(G.ceo ? G.ceo.name : '')}" placeholder="Your name">
    <div class="row grid"><button class="chip" data-a="save">✓ Save name</button><button class="chip" data-a="pick">🙂 Change person</button><button class="chip" data-a="badges">🏅 Badges</button><button class="chip" data-a="logo">🏷️ Logo</button></div>
    ${chooseLogo ? `<div class="logogrid">${LOGOS.map((L, i) => `<img src="${logoUrl(i, 3)}" data-a="setlogo" data-v="${i}" class="${i === G.logo ? 'on' : ''}">`).join('')}</div>` : ''}
    ${choose ? `<div class="facegrid">${PEOPLE.map((p, i) => `<img src="${faceUrl(i, 2)}" data-a="face" data-v="${i}" class="${i === ceoFace() ? 'on' : ''}">`).join('')}</div>` : ''}`,
    h: {
      save: () => { const v = (document.getElementById('ceoName') || {}).value || ''; G.ceo = Object.assign(G.ceo || { face: 0 }, { name: v.trim() || 'The boss' }); toast('Saved'); },
      pick: () => { choose = !choose; },
      logo: () => { chooseLogo = !chooseLogo; },
      setlogo: i => { G.logo = +i; chooseLogo = false; },
      face: i => { G.ceo = Object.assign(G.ceo || { name: 'The boss' }, { face: +i }); choose = false; },
      badges: () => openBadges(),
    },
  }));
}
// every map's property: the map you are on is in G, the others are packed away in G.world.maps
function allProps() {
  const W = G.world, out = [];
  if (!W) return [{ m: 4, p: G.prop || null, here: true }]; // no head office yet: a card with a button to place it
  for (let m = 0; m < 9; m++) if (W.open[m]) out.push({ m, p: m === W.active ? G.prop : W.maps[m] && W.maps[m].prop, here: m === W.active });
  return out;
}
function propUpPrice(p) { if (p.kind === 'hq') return G.hqUp < 8 ? HQ_UP_PRICE[G.hqUp || 0] : null; return (p.step || 1) < 5 ? OFFICE_UP_PRICE[(p.step || 1) - 1] : null; }
function upgradeProp(m) {
  const e = allProps().find(q => q.m === m); if (!e || !e.p) return;
  const p = e.p, price = propUpPrice(p); if (price == null) return;
  if (p.kind === 'hq' && (G.hqUp || 0) >= hqUnlocked()) return toast(`🔒 Buy ${hqLandLeft()} more piece${hqLandLeft() > 1 ? 's' : ''} of land (🗺️ The island) to unlock the next step`);
  if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
  spend(price); if (p.kind === 'hq') G.hqUp = (G.hqUp || 0) + 1; else p.step = (p.step || 1) + 1;
  toast(`⬆️ ${p.kind === 'hq' ? 'Head office' : 'Office'}: ${stepsOf(p.kind)[propStep(p) - 1].n}`);
}
function propCard(e) {
  const p = e.p, where = G.world ? MAP_NAMES[e.m] : 'Your island';
  if (!p) return `<div class="box"><b>🗺️ ${where}</b><div class="row muted">No ${G.hqMap == null ? 'head office' : 'office'} here yet.</div>${e.here ? `<button class="chip" data-a="place">${G.hqMap == null ? '🏢 Place your head office' : '🏬 Place an office – ' + fmt(OFFICE_BUILD)}</button>` : '<div class="row muted">Go to this map to place it.</div>'}</div>`;
  const step = propStep(p), max = p.kind === 'hq' ? 11 : 5, price = propUpPrice(p), next = step < max ? (p.kind === 'hq' && (G.hqUp || 0) === 0 ? 4 : step + 1) : null, locked = p.kind === 'hq' && (G.hqUp || 0) >= hqUnlocked();
  return `<div class="box"><b>${p.kind === 'hq' ? '🏢 Head office (2 tiles)' : '🏬 Office'}</b><div class="row muted" style="margin:2px 0 6px">${where} · step ${step} of ${max} · ${stepsOf(p.kind)[step - 1].n}</div>
    ${e.here || !G.world ? `<button class="chip" data-a="find" data-v="${e.m}" style="margin-bottom:6px">📍 Find it on the map</button>` : ''}
    <div style="display:flex;gap:8px;align-items:flex-end"><img src="${propPicUrl(p.kind, step, 150, 120)}" style="width:150px;height:120px;border-radius:4px">
    ${next ? `<div style="flex:1"><div class="mut" style="font-size:12px">Next:</div><img src="${propPicUrl(p.kind, next, 100, 80)}" style="width:100px;height:80px;border-radius:4px"><div style="font-size:12px">${stepsOf(p.kind)[next - 1].n}</div>
      <button class="chip ${locked ? '' : 'on'}" data-a="up" data-v="${e.m}" ${locked || G.money < price ? 'style="opacity:.6"' : ''}>${locked ? `🔒 buy ${hqLandLeft()} more land` : '⬆️ ' + fmt(price)}</button></div>` : '<div class="pos">✓ Top step</div>'}</div></div>`;
}
function openProps() {
  openPage('🏠 Properties', () => ({
    html: `<div class="row muted">Each building is upgraded on its own. The head office gets one more step for every 2 pieces of land you buy (${G.land ? G.land.bought || 0 : 0} bought now).</div>${allProps().map(propCard).join('')}`,
    h: { up: m => upgradeProp(+m), place: () => { closePageAll(); startPlace(G.hqMap == null ? 'hq' : 'office'); }, find: m => { const e = allProps().find(q => q.m === +m); if (!e || !e.p) return; closePageAll(); if (typeof cam !== 'undefined') cam.z = Math.max(cam.z, 1.4); centerOn(e.p.x, e.p.y); fx(e.p.x, e.p.y, '🏢 here', '#ffd84a'); } },
  }));
}
function openProperty(m) { openProps(); }
// the 🏢 button next to the money
(function hqButton() { const b = $('#vehBtn'); if (!b) return; b.textContent = '🏢'; b.title = 'Your company'; b.onclick = openHQ; })();
(function companyStyle() {
  const s = document.createElement('style');
  s.textContent = `.facegrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px;margin:8px 0}.facegrid img{width:100%;image-rendering:pixelated;border-radius:4px;border:2px solid transparent;cursor:pointer}.facegrid img.on{border-color:#ffd84a}
  .portrait{display:inline-block;padding:14px;background:linear-gradient(135deg,#e8c060,#a8781e 40%,#f2d888 60%,#8a5a10);border-radius:4px;box-shadow:inset 0 0 0 3px #6a4410,0 4px 10px rgba(0,0,0,.5)}
  .portrait img{display:block;width:160px;height:180px;image-rendering:pixelated;box-shadow:inset 0 0 0 2px #3a2a10;border:3px solid #5a3a10}
  .portrait .plate{margin:10px auto 0;padding:4px 10px;background:linear-gradient(#f2d888,#c8a040);color:#3a2a10;font-weight:700;border:2px solid #6a4410;border-radius:3px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .logogrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.logogrid img{width:100%;image-rendering:pixelated;border-radius:6px;border:2px solid transparent;background:#1e3326;padding:4px;box-sizing:border-box;cursor:pointer}.logogrid img.on{border-color:#ffd84a}
  .yearpick{display:flex;gap:8px;margin:6px 0}.yearpick button{flex:1;min-height:56px;font-size:20px;font-weight:700}.yearpick button.on{background:#8a6a1a;border-color:#ffd84a}`;
  document.head.appendChild(s);
})();

// ---------- the whole company, and each map on its own (Finances → Overview) ----------
function companyBox() {
  const W = G.world; if (!W) return '';
  const vVal = vs => vs.filter(v => !v.own).reduce((a, v) => a + (typeof sellValue === 'function' ? sellValue(v) : 0), 0);
  const propVal = p => !p ? 0 : p.kind === 'hq' ? HQ_UP_PRICE.slice(0, G.hqUp || 0).reduce((a, b) => a + b, 0) : OFFICE_BUILD + OFFICE_UP_PRICE.slice(0, (p.step || 1) - 1).reduce((a, b) => a + b, 0);
  const into = Math.max(1, G.day % 360), rows = [];
  let vehAll = 0, propAll = 0;
  for (let m = 0; m < 9; m++) {
    if (!W.open[m]) continue;
    const here = m === W.active, mp = here ? G : W.maps[m]; if (!mp) continue;
    const vv = vVal(mp.vehicles || []), pv = propVal(mp.prop), profit = here ? (mp.vehicles || []).filter(v => !v.own).reduce((a, v) => a + (v.profitThis || 0), 0) : (W.rate[m] || 0) * into;
    vehAll += vv; propAll += pv; rows.push({ m, assets: vv + pv, profit });
  }
  const lv = (typeof lines === 'function' ? lines() : []).reduce((a, L) => a + Math.round((L.value || 0) * 0.5), 0); vehAll += lv;
  const total = G.money + vehAll + propAll - G.loan;
  return `<div class="box"><h4>🏢 The whole company</h4><table class="fintab">
    <tr><td>Cash</td><td>${fmt(G.money)}</td></tr><tr><td>Vehicles, ships and planes (value)</td><td>${fmt(vehAll)}</td></tr><tr><td>Properties (value)</td><td>${fmt(propAll)}</td></tr>
    <tr><td>Loan</td><td class="neg">−${fmt(G.loan)}</td></tr><tr class="sum"><td>Total assets</td><td class="${total >= 0 ? 'pos' : 'neg'}">${fmt(total)}</td></tr>
    <tr><td>Income this year</td><td class="pos">${fmt(G.incomeYear)}</td></tr><tr><td>Costs this year</td><td class="neg">${fmt(G.costYear)}</td></tr></table></div>
    <div class="box"><h4>🗺️ Map by map</h4><table class="fintab"><tr><th></th><th>Assets</th><th>Profit this year</th></tr>
    ${rows.map(r => `<tr><td>${MAP_NAMES[r.m]}${r.m === W.active ? ' <span class="mut">(here)</span>' : ''}</td><td>${fmt(r.assets)}</td><td class="${r.profit >= 0 ? 'pos' : 'neg'}">${fmt(Math.round(r.profit))}</td></tr>`).join('')}</table>
    <p class="mut" style="margin-top:4px">Ships and planes belong to the whole company. Other maps earn about what they earned on average while you are away.</p></div>`;
}

// ---------- 🏷️ company logos ----------
// 16 pixel logos to pick from when a game starts: a badge shape, two colours and a sign (or the first letter of the name).
const LOGOS = [
  { sh: 'circle', bg: '#2a5a9a', fg: '#ffd84a', sym: 'train' }, { sh: 'shield', bg: '#7a1f2a', fg: '#f2e8c8', sym: 'letter' },
  { sh: 'round', bg: '#2f7a4a', fg: '#ffffff', sym: 'truck' }, { sh: 'diamond', bg: '#e0a020', fg: '#1e1e1e', sym: 'arrows' },
  { sh: 'hex', bg: '#1e3a5a', fg: '#7ad0ff', sym: 'wheel' }, { sh: 'circle', bg: '#c8402a', fg: '#ffffff', sym: 'star' },
  { sh: 'round', bg: '#1e1e1e', fg: '#ffd84a', sym: 'letter' }, { sh: 'shield', bg: '#2a6a8a', fg: '#ffffff', sym: 'ship' },
  { sh: 'circle', bg: '#5a4a8a', fg: '#f2c14e', sym: 'crown' }, { sh: 'diamond', bg: '#3a8a5a', fg: '#ffffff', sym: 'globe' },
  { sh: 'hex', bg: '#a8302a', fg: '#f2e8c8', sym: 'bus' }, { sh: 'round', bg: '#e8e4d8', fg: '#2a5a9a', sym: 'plane' },
  { sh: 'shield', bg: '#1e1e1e', fg: '#c8ccd2', sym: 'wing' }, { sh: 'circle', bg: '#2ad0b8', fg: '#1e3a4a', sym: 'leaf' },
  { sh: 'hex', bg: '#e0a020', fg: '#7a1f2a', sym: 'letter' }, { sh: 'diamond', bg: '#2a2a2a', fg: '#e05a40', sym: 'bolt' },
  // more with letters: one or two letters, in other shapes, colours and type
  { sh: 'circle', bg: '#1e3a5a', fg: '#ffd84a', sym: 'letter', font: 'serif' }, { sh: 'square', bg: '#c8402a', fg: '#ffffff', sym: 'letters2' },
  { sh: 'shield', bg: '#2f7a4a', fg: '#f2c14e', sym: 'letter', font: 'serif' }, { sh: 'diamond', bg: '#5a4a8a', fg: '#ffffff', sym: 'letter', font: 'sans' },
  { sh: 'hex', bg: '#1e1e1e', fg: '#2ad0b8', sym: 'letters2' }, { sh: 'round', bg: '#e0a020', fg: '#1e1e1e', sym: 'letters2', font: 'serif' },
  { sh: 'circle', bg: '#e8e4d8', fg: '#7a1f2a', sym: 'letter', font: 'serif', ring: 1 }, { sh: 'square', bg: '#2a6a8a', fg: '#ffd84a', sym: 'letter', font: 'sans' },
  { sh: 'shield', bg: '#e8e4d8', fg: '#2a5a9a', sym: 'letters2', font: 'sans' }, { sh: 'circle', bg: '#3a8a5a', fg: '#ffffff', sym: 'letters2', ring: 1 },
  { sh: 'square', bg: '#1e1e1e', fg: '#e8c060', sym: 'letter', font: 'serif', ring: 1 }, { sh: 'hex', bg: '#d86a9a', fg: '#ffffff', sym: 'letter', font: 'sans' },
];
const LOGO_SYM = { // 16 x 16 pixel signs, # = drawn
  train: ['', '', '  ##       ##   ', '  ##      ####  ', ' #####   ####   ', ' #  ##########  ', ' #  ##########  ', ' ##############', ' ############## ', '  ## ## ## ##   ', '  ## ## ## ##   ', '################'],
  truck: ['', '', '', ' #########      ', ' #########      ', ' ######### #### ', ' ######### #  ##', ' ######### #####', ' ###############', ' ###############', '  ##      ##    ', '  ##      ##    '],
  bus: ['', '', ' ############## ', ' #  #  #  #  ## ', ' #  #  #  #  ## ', ' ############## ', ' ############## ', ' ############## ', '  ##       ##   ', '  ##       ##   '],
  ship: ['', '      #         ', '      ##        ', '      ###       ', '      ####      ', '      #####     ', '      #         ', '################', ' ############## ', '  ############  ', '   ##########   '],
  plane: ['', '       ##       ', '       ##       ', '      ####      ', ' ############## ', '################', '      ####      ', '       ##       ', '      ####      ', '     ######     '],
  wheel: ['', '     ######     ', '   ##  ##  ##   ', '  #    ##    #  ', ' #  #  ##  #  # ', ' #   # ## #   # ', ' ###### ###### ', ' ###### ###### ', ' #   # ## #   # ', ' #  #  ##  #  # ', '  #    ##    #  ', '   ##  ##  ##   ', '     ######     '],
  star: ['', '       ##       ', '      ####      ', '      ####      ', '################', ' ############## ', '   ##########   ', '    ########    ', '   ####  ####   ', '  ###      ###  ', '  #          #  '],
  arrows: ['', ' ##    ##       ', '  ##    ##      ', '   ##    ##     ', '    ##    ##    ', '     ##    ##   ', '     ##    ##   ', '    ##    ##    ', '   ##    ##     ', '  ##    ##      ', ' ##    ##       '],
  crown: ['', '', ' #    ##    #   ', ' ##  ####  ##   ', ' ### #### ###   ', ' ############   ', ' ############   ', ' ############   ', '', ' ############   '],
  globe: ['', '     ######     ', '   ##  ##  ##   ', '  # ##    ## #  ', ' #  ##  # ##  # ', ' #   ####     # ', ' ############## ', ' #    ##  ##  # ', ' #   ##    ## # ', '  #  ##    # #  ', '   ##  ##  ##   ', '     ######     '],
  wing: ['', '', '######          ', ' #######        ', '  #######  ##   ', '   ###########  ', '    ##########  ', '     #########  ', '      #######   ', '       #####    '],
  leaf: ['', '          ####  ', '       #######  ', '     #########  ', '    #####  ###  ', '   ####   ####  ', '   ###   ####   ', '   ##  #####    ', '   # #####      ', '  ##           ', ' ##             '],
  bolt: ['', '         ###    ', '        ###     ', '       ###      ', '      ###       ', '     ########   ', '        ###     ', '       ###      ', '      ###       ', '     ##         ', '    #           '],
};
function drawLogo(g, S, L, initial, initial2) { // a 24 x 24 logo
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * S, y * S, w * S, h * S); };
  const inside = (x, y) => { const cx = x - 11.5, cy = y - 11.5;
    switch (L.sh) { case 'circle': return cx * cx + cy * cy <= 133; case 'round': return Math.abs(cx) <= 11 && Math.abs(cy) <= 11 && !(Math.abs(cx) > 8 && Math.abs(cy) > 8 && (Math.abs(cx) - 8) ** 2 + (Math.abs(cy) - 8) ** 2 > 10);
      case 'diamond': return Math.abs(cx) + Math.abs(cy) <= 12.5; case 'hex': return Math.abs(cy) <= 10.5 && Math.abs(cx) <= 11.5 - Math.max(0, Math.abs(cy) - 4) * 0.6;
      case 'square': return x >= 1 && x <= 22 && y >= 1 && y <= 22;
      case 'shield': return y >= 1 && Math.abs(cx) <= 10.5 && (y < 13 || Math.abs(cx) <= 10.5 - (y - 13) * 1.05); }
  };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y)) { const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1); R(x, y, 1, 1, edge ? L.fg : (y < 9 ? hexShade(L.bg, 1.12) : L.bg)); }
  if (L.ring) { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const cx = x - 11.5, cy = y - 11.5, d = Math.sqrt(cx * cx + cy * cy); if (inside(x, y) && d >= 7.6 && d <= 8.6) R(x, y, 1, 1, hexShade(L.fg, 0.85)); } }
  if (L.sym === 'letter' || L.sym === 'letters2') {
    const two = L.sym === 'letters2', txt = two ? (initial2 || (initial || 'P') + 'T') : (initial || 'P');
    const face = L.font === 'serif' ? 'Georgia,"Times New Roman",serif' : L.font === 'sans' ? '"Arial Black",Arial,sans-serif' : '"Courier New",monospace';
    g.fillStyle = L.fg; g.font = `bold ${(two ? 10.5 : (L.ring ? 12 : 15)) * S}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt.toUpperCase(), 12 * S, 12.8 * S); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; return;
  }
  const rows = LOGO_SYM[L.sym], oy = Math.round((24 - rows.length) / 2) + 1;
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') R(4 + i, oy + j, 1, 1, L.fg); });
}
const logoCache = {};
function logoUrl(i, S = 3, name) {
  const nm = name || (G && G.company) || 'P', init = (nm.replace(/[^A-Za-zÅÄÖåäö]/g, '')[0] || 'P');
  const words = nm.split(/[\s.&-]+/).map(w => w.replace(/[^A-Za-zÅÄÖåäö]/g, '')).filter(Boolean), init2 = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || 'PT').slice(0, 2);
  const k = i + '|' + S + '|' + init + init2; if (logoCache[k]) return logoCache[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = 24 * S; drawLogo(cv.getContext('2d'), S, LOGOS[i % LOGOS.length], init, init2);
  return (logoCache[k] = cv.toDataURL());
}
