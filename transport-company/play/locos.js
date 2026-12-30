// ===================== 🚂 Locomotives by era, and ⚡ overhead wires =====================
// Steam from 1950, diesel from the mid 1950s, electric from the mid 1960s. A loco can be bought from its
// first year up to its last; trains you already have keep running. Electric trains only run where the
// track has overhead wires (depots and tunnel ends count as wired).
const LOCOS = {
  // the 1930s: a game that starts in 1930 gets these first
  puffer:   { n: 'Puffer',         kind: 'steam',    from: 1930, to: 1955, kmh: 40,  hp: 400,   maxW: 2, price: 18000,  run: 3000,  shape: 'tank',
              look: { loco: '#2f5a3a', locoTop: '#3f7a4a', cab: '#2f5a3a', band: '#c9a24a', rim: '#c03030', coachLow: '#6a5040', coachHigh: '#8a6a50', win: '#f0dc8a', roof: '#3a3a3a', steam: true } },
  highlander: { n: 'Highlander',   kind: 'steam',    from: 1930, to: 1958, kmh: 70,  hp: 1100,  maxW: 4, price: 40000,  run: 5500,  shape: 'tender',
              look: { loco: '#1e1e1e', locoTop: '#3a3a3a', cab: '#1e1e1e', band: '#c9a24a', rim: '#a83030', tender: '#1e1e1e', coachLow: '#8a5a2b', coachHigh: '#8a5a2b', win: '#f0dc8a', roof: '#3a3a3a', steam: true } },
  railbus:  { n: 'Rail Bus',       kind: 'diesel',   from: 1934, to: 1962, kmh: 90,  hp: 300,   set: 1, seats: 60, price: 35000, run: 3500, shape: 'railcar',
              look: { loco: '#a8302a', locoTop: '#e8dcb8', cab: '#e8dcb8', band: '#e8dcb8', roof: '#6a6a6a', coachLow: '#a8302a', coachHigh: '#e8dcb8', win: '#3a4a5a', setBand: '#e8dcb8' } },
  streamliner: { n: 'Streamliner', kind: 'steam',    from: 1936, to: 1960, kmh: 130, hp: 1900,  maxW: 4, price: 75000,  run: 7500,  shape: 'stream',
              look: { loco: '#6a1f2a', locoTop: '#8a2f3a', cab: '#6a1f2a', band: '#c8ccd2', rim: '#c8ccd2', tender: '#6a1f2a', coachLow: '#6a1f2a', coachHigh: '#6a1f2a', win: '#f0dc8a', roof: '#5a5e64', steam: true } },
  pony:     { n: 'Pit Pony',       kind: 'steam',    from: 1950, to: 1975, kmh: 55,  hp: 600,   maxW: 2, price: 30000,  run: 4000,  shape: 'tank',
              look: { loco: '#2f5a3a', locoTop: '#3f7a4a', cab: '#2f5a3a', band: '#f2c14e', rim: '#c03030', coachLow: '#6a2a24', coachHigh: '#e8dcb8', win: '#3a4a5a', roof: '#4a4a4a', steam: true } },
  ironside: { n: 'Ironside',       kind: 'steam',    from: 1950, to: 1980, kmh: 75,  hp: 1400,  maxW: 4, price: 55000,  run: 6500,  shape: 'tender',
              look: { loco: '#262626', locoTop: '#3a3a3a', cab: '#b02a2a', band: '#c03030', rim: '#c03030', tender: '#262626', coachLow: '#7a2e24', coachHigh: '#7a2e24', win: '#f0dc8a', roof: '#2e2e2e', steam: true } },
  arrow:    { n: 'Blue Arrow',     kind: 'steam',    from: 1950, to: 1975, kmh: 125, hp: 1800,  maxW: 4, price: 80000,  run: 8000,  shape: 'stream',
              look: { loco: '#1f6a8a', locoTop: '#2a7a9a', cab: '#1f6a8a', band: '#f2e8c8', rim: '#d8d8d0', tender: '#1f6a8a', coachLow: '#1f6a8a', coachHigh: '#e8e6de', win: '#2a3a50', roof: '#3a4a5a', steam: true } },
  cub:      { n: 'Yard Cub',       kind: 'diesel',   from: 1954, to: 1995, kmh: 60,  hp: 500,   maxW: 2, price: 28000,  run: 2500,  shape: 'shunter',
              look: { loco: '#e08a1a', locoTop: '#f09a2a', cab: '#e08a1a', band: '#1a1a1a', roof: '#444', coachLow: '#8a5a3a', coachHigh: '#8a5a3a', win: '#f0dc8a' } },
  ranger:   { n: 'Ranger',         kind: 'diesel',   from: 1956, to: 2000, kmh: 110, hp: 1700,  maxW: 4, price: 70000,  run: 6000,  shape: 'hood',
              look: { loco: '#2a5aa8', locoTop: '#3a6ab8', cab: '#2a5aa8', band: '#f2f2ea', roof: '#8a939c', coachLow: '#b8c4cc', coachHigh: '#b8c4cc', win: '#2a3a50' } },
  railcar:  { n: 'Valley Railcar', kind: 'diesel',   from: 1962, to: 2010, kmh: 120, hp: 800,   set: 1, seats: 100, price: 65000, run: 5000, shape: 'railcar',
              look: { loco: '#2f7a4a', locoTop: '#9aa0a6', cab: '#f2c14e', band: '#f2e8c8', roof: '#9aa0a6', coachLow: '#2f7a4a', coachHigh: '#2f7a4a', win: '#bfe4ff', setBand: '#f2e8c8' } },
  volta:    { n: 'Volta',          kind: 'electric', from: 1966, to: 2020, kmh: 140, hp: 4000,  maxW: 4, price: 110000, run: 5000,  shape: 'box', panto: true,
              look: { loco: '#3a7a5a', locoTop: '#6a7278', cab: '#3a7a5a', band: '#f2e8c8', roof: '#6a7278', coachLow: '#3a7a5a', coachHigh: '#3a7a5a', win: '#f0dc8a' } },
  thunder:  { n: 'Thunderhead',    kind: 'diesel',   from: 1968, to: 2020, kmh: 130, hp: 3300,  maxW: 4, price: 120000, run: 9000,  shape: 'box',
              look: { loco: '#b8322a', locoTop: '#8a939c', cab: '#b8322a', band: '#f2c14e', roof: '#8a939c', coachLow: '#b8c4cc', coachHigh: '#b8c4cc', win: '#2a3a50' } },
  meteor:   { n: 'Meteor',         kind: 'electric', from: 1978, to: 2030, kmh: 200, hp: 6000,  maxW: 4, price: 160000, run: 7000,  shape: 'wedge', panto: true,
              look: { loco: '#8a1f2a', locoTop: '#5a6268', cab: '#8a1f2a', band: '#c8ccd0', roof: '#5a6268', coachLow: '#8a1f2a', coachHigh: '#c8ccd0', win: '#2a3a50', nose: '#f2c14e' } },
  twin:     { n: 'Valley Twin',    kind: 'electric', from: 1990, to: 9999, kmh: 160, hp: 2400,  set: 1, seats: 200, twin: 1, price: 140000, run: 6000, shape: 'railcar', panto: true,
              look: { loco: '#2f7a4a', locoTop: '#c8ccd0', cab: '#f2c14e', band: '#f2e8c8', roof: '#c8ccd0', coachLow: '#2f7a4a', coachHigh: '#2f7a4a', win: '#2a3a50', setBand: '#f2c14e' } },
  comet:    { n: 'Silver Comet',   kind: 'electric', from: 1992, to: 9999, kmh: 280, hp: 12000, set: 2, seats: 240, price: 300000, run: 12000, shape: 'hst', panto: true, mirror: true, flex: true, seatsPer: 80, carPrice: 20000, carRun: 1500,
              look: { loco: '#f4f4f0', locoTop: '#c8ccd0', cab: '#f4f4f0', band: '#1f4fa0', roof: '#c8ccd0', coachLow: '#f4f4f0', coachHigh: '#f4f4f0', win: '#2a3a50', setBand: '#1f4fa0' } },
  // 💧 hydrogen fuel cells: electric motors, but the power is made on board – no overhead wires needed
  hydra:    { n: 'Hydra',          kind: 'hydrogen', from: 2020, to: 9999, kmh: 160, hp: 5000,  maxW: 4, price: 180000, run: 5500,  shape: 'box', h2: true,
              look: { loco: '#1a6a8a', locoTop: '#e8eef0', cab: '#1a6a8a', band: '#2ad0b8', roof: '#c8d0d4', coachLow: '#1a6a8a', coachHigh: '#e8eef0', win: '#2a3a50', h2: true } },
  aqua:     { n: 'Aqua Liner',     kind: 'hydrogen', from: 2020, to: 9999, kmh: 180, hp: 4400,  set: 3, seats: 300, price: 240000, run: 8000, shape: 'hst', h2: true, mirror: true, flex: true, seatsPer: 75, carPrice: 16000, carRun: 1200, // a power car with a cab at both ends
              look: { loco: '#eef6f4', locoTop: '#c8d0d4', cab: '#eef6f4', band: '#1aa89a', roof: '#c8d0d4', coachLow: '#eef6f4', coachHigh: '#eef6f4', win: '#1e3a4a', setBand: '#1aa89a', h2: true } },
  // the Valley Twin's successor: three railcars on hydrogen
  trio:     { n: 'Valley Trio',    kind: 'hydrogen', from: 2020, to: 9999, kmh: 170, hp: 3600,  set: 2, seats: 300, twin: 1, price: 190000, run: 6500, shape: 'railcar', h2: true,
              look: { loco: '#2a8a6a', locoTop: '#e8eef0', cab: '#f2c14e', band: '#f2f2ea', roof: '#d8dee0', coachLow: '#2a8a6a', coachHigh: '#2a8a6a', win: '#1e3a4a', setBand: '#f2c14e', h2: true } },
};
const KIND_ICON = { steam: '♨️', diesel: '⛽', electric: '⚡', hydrogen: '💧' };
COST.wire = 400;
const curYear = () => baseYear() + Math.floor(G.day / 360);
const locoOk = (m, y = curYear()) => LOCOS[m].from <= y && y <= LOCOS[m].to;
const locosNow = () => Object.keys(LOCOS).filter(m => locoOk(m));
// trains bought before there were models get the one that looks most like them
const OLD_STYLE = { classic: 'ironside', express: 'arrow', diesel: 'ranger' };
const modelOf = v => LOCOS[v.model] ? v.model : (OLD_STYLE[v.style || TRAIN_STYLE] || 'ranger');
const locoOf = v => LOCOS[modelOf(v)];
const needsWire = v => locoOf(v).kind === 'electric';
const lookMemo = new Map(); // one per model, made once: asked for thousands of times a second (read only)
function trainLook(v) {
  const L = locoOf(v); let o = lookMemo.get(L); if (o) return o;
  o = Object.assign({ name: L.n, shape: L.shape, panto: L.panto, fixed: !!L.set, twin: !!L.twin, mirror: !!L.mirror }, L.look); lookMemo.set(L, o); return o;
}
const trainCap = v => { const L = locoOf(v); return L.flex ? L.seatsPer * (v.wagons + 1) : L.seats || VT.tag.cap * v.wagons; };
const trainRun = v => { const L = locoOf(v); return L.run + (L.flex ? L.carRun * (v.wagons - L.set) : L.set ? 0 : VT.tag.wagonRun * v.wagons); };
const trainSpeed = v => locoOf(v).kmh / 40;
const trainPrice = (m, wagons) => { const L = LOCOS[m]; return L.price + (L.flex ? L.carPrice * ((wagons || L.set) - L.set) : L.set ? 0 : VT.tag.wagonPrice * wagons); };
const isFlex = m => !!(LOCOS[m] && LOCOS[m].flex); // a train set that takes more or fewer cars between its power cars
// how much a full load slows the train: strong locos hardly notice it
const powerFactor = v => Math.max(0.3, Math.min(1.5, 1500 / locoOf(v).hp));

// ---------- ⚡ overhead wires ----------
let wireCache = null, wireArr = null, wireLen = -1;
function wireSet() {
  const a = G.wire || (G.wire = []);
  if (wireCache && a === wireArr && a.length === wireLen) return wireCache;
  wireCache = new Set(a); wireArr = a; wireLen = a.length; return wireCache;
}
function wired(i) {
  if (!G.rail[i]) return false;
  if (wireSet().has(i)) return true;
  const o = occ[i]; return !!o && (o.k === 'd' || o.k === 't'); // depots and tunnel ends have wires inside
}
function addWire(i) { if (!wireSet().has(i)) G.wire = (G.wire || []).concat([i]); }
function dropWire(i) { if (wireSet().has(i)) G.wire = G.wire.filter(j => j !== i); }

// The wire and its masts on one tile, drawn among the other things so trains go under it.
function drawWireTile(x, y) {
  const m = G.rail[idx(x, y)], Z = 11.5, cx = x + 0.5, cy = y + 0.5; // at the height of the trains' pantographs (trains are drawn at half size)
  ctx.strokeStyle = '#262626'; ctx.lineWidth = 0.6; ctx.beginPath();
  let first = null;
  for (let k = 0; k < 6; k++) if ((m >> k) & 1) {
    const [a, b] = SEGS[k], A = [cx + DIRS[a][0] * 0.5, cy + DIRS[a][1] * 0.5], B = [cx + DIRS[b][0] * 0.5, cy + DIRS[b][1] * 0.5];
    const straight = (a + 2) % 4 === b, M = straight ? [cx, cy] : [cx + (DIRS[a][0] + DIRS[b][0]) * 0.2, cy + (DIRS[a][1] + DIRS[b][1]) * 0.2];
    const p = iso(A[0], A[1], Z), q = iso(M[0], M[1], Z), r = iso(B[0], B[1], Z);
    ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.lineTo(r.x, r.y);
    if (!first) first = { a, b, straight };
  }
  ctx.stroke();
  if (!first) return;
  // one mast beside the track, with an arm out over the wire
  const ax = first.straight ? DIRS[(first.a + 1) % 4] : [-(DIRS[first.a][0] + DIRS[first.b][0]), -(DIRS[first.a][1] + DIRS[first.b][1])];
  const L = Math.hypot(ax[0], ax[1]) || 1, px = cx + ax[0] / L * 0.36, py = cy + ax[1] / L * 0.36;
  const b0 = iso(px, py, 0), b1 = iso(px, py, Z + 2), w = iso(first.straight ? cx : cx - ax[0] / L * 0.12, first.straight ? cy : cy - ax[1] / L * 0.12, Z + 1);
  ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
  ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(w.x, w.y); ctx.stroke();
}

// ---------- the locos, drawn in the world ----------
// ⚡ crackling sparks where a moving train's pantograph touches the wire
function pantoSpark(p, seed) {
  const t = performance.now() / 60 | 0, r = Math.abs(Math.sin((t + seed) * 12.9898) * 43758.5453 % 1);
  if (r > 0.3) return;
  ctx.fillStyle = 'rgba(170,215,255,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 + r * 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f2faff'; ctx.lineWidth = 0.8; ctx.beginPath();
  for (let k = 0; k < 3; k++) { let x = p.x, y = p.y, an = r * 60 + k * 2.1; ctx.moveTo(x, y); for (let j = 0; j < 2; j++) { x += Math.cos(an + j) * 2.6; y += Math.sin(an + j * 1.7) * 2.6 - 0.4; ctx.lineTo(x, y); } }
  ctx.stroke();
}
function pantograph(cx, cy, a, z, mv) {
  const f = [Math.cos(a), Math.sin(a)], p0 = iso(cx - f[0] * 0.05, cy - f[1] * 0.05, z), p1 = iso(cx, cy, z + 5), p2 = iso(cx + f[0] * 0.05, cy + f[1] * 0.05, z);
  ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  const t0 = iso(cx - f[0] * 0.06, cy - f[1] * 0.06, z + 5), t1 = iso(cx + f[0] * 0.06, cy + f[1] * 0.06, z + 5);
  ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.stroke();
  if (mv) pantoSpark(p1, (cx * 7.3 + cy * 13.1) | 0);
}
// 💧 white hydrogen tanks on the roof, with teal bands
function h2Tanks(cx, cy, a, z, L) {
  isoBox(cx, cy, a, L, 0.12, z, 2.5, '#e8eef0', '#fafcfc');
  for (const q of [-0.3, 0, 0.3]) { const [x, y] = off(cx, cy, a, q * L); isoBox(x, y, a, 0.02, 0.13, z, 2.6, '#2ad0b8', '#3ae0c8'); }
}
function steamPuffs(v, cx, cy, a, s) {
  if (v.state !== 'moving') return;
  const [sx2, sy2] = off(cx, cy, a, s), t = performance.now() / 1000;
  for (let k = 0; k < 3; k++) { const ph = (t * 1.2 + k / 3) % 1, p = iso(sx2 - Math.cos(a) * ph * 0.3, sy2 - Math.sin(a) * ph * 0.3, 20 + ph * 14); ctx.fillStyle = `rgba(235,235,230,${0.6 * (1 - ph)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2 + ph * 4, 0, Math.PI * 2); ctx.fill(); }
}
const drawLocoBase = drawLoco;
drawLoco = function (v, look) {
  const a = v.dir, cx = v.px, cy = v.py, fv = rotVec(Math.cos(a), Math.sin(a)), front = fv[0] + fv[1] > 0;
  const order = parts => { for (const q of (front ? parts : [...parts].reverse())) q(); };
  const at = s => off(cx, cy, a, s);
  switch (look.shape) {
    case 'tender': return drawLocoBase(v, look);
    case 'tank': { // small tank engine: short boiler with side tanks, cab at the back
      isoBox(cx, cy, a, 0.5, 0.2, 2, 3, '#1e1e1e');
      order([
        () => { const [x, y] = at(-0.15); isoBox(x, y, a, 0.17, 0.22, 5, 11, look.cab); isoBox(x, y, a, 0.21, 0.25, 16, 1.5, '#1a1a1a'); sideQuad(x, y, a, 0.22, -0.05, 0.04, 10, 14, '#bfe4ff'); },
        () => { const [x, y] = at(0.07); isoBox(x, y, a, 0.28, 0.2, 5, 6, look.loco, look.locoTop); isoBox(x, y, a, 0.28, 0.14, 11, 3, look.loco, look.locoTop); sideQuad(x, y, a, 0.2, -0.12, 0.12, 8, 8.8, look.band); },
        () => { const [x, y] = at(0.17); isoBox(x, y, a, 0.05, 0.06, 14, 6, '#141414'); const [dx, dy] = at(0.05); isoBox(dx, dy, a, 0.06, 0.07, 14, 2.5, '#c9a24a'); },
      ]);
      for (const q of [-0.12, 0, 0.12]) wheel(cx, cy, a, 0.2, q, 2.8, look.rim);
      return steamPuffs(v, cx, cy, a, 0.17);
    }
    case 'stream': { // streamlined express steam: a smooth casing over the whole engine
      isoBox(cx, cy, a, 0.6, 0.2, 2, 3, '#1e1e1e');
      order([
        () => { const [x, y] = at(-0.08); isoBox(x, y, a, 0.42, 0.21, 5, 12, look.loco, look.locoTop); sideQuad(x, y, a, 0.21, -0.21, 0.21, 8.5, 9.6, look.band); sideQuad(x, y, a, 0.21, -0.18, -0.1, 12, 15, '#bfe4ff'); },
        () => { const [x, y] = at(0.2); isoBox(x, y, a, 0.14, 0.2, 5, 9, look.loco, look.locoTop); sideQuad(x, y, a, 0.2, -0.07, 0.07, 8.5, 9.6, look.band); },
        () => { const [x, y] = at(0.3); isoBox(x, y, a, 0.06, 0.18, 5, 5, look.loco, look.locoTop); },
      ]);
      for (const q of [-0.16, -0.02, 0.12]) wheel(cx, cy, a, 0.21, q, 3.4, look.rim);
      return steamPuffs(v, cx, cy, a, 0.14);
    }
    case 'shunter': { // small diesel: a low hood and a tall cab
      isoBox(cx, cy, a, 0.46, 0.2, 2, 3, '#2a2a2a');
      order([
        () => { const [x, y] = at(-0.13); isoBox(x, y, a, 0.18, 0.2, 5, 12, look.loco, look.roof); sideQuad(x, y, a, 0.2, -0.07, -0.01, 11, 15, '#bfe4ff'); sideQuad(x, y, a, 0.2, 0.02, 0.07, 11, 15, '#bfe4ff'); },
        () => { const [x, y] = at(0.09); isoBox(x, y, a, 0.26, 0.16, 5, 7, look.loco, look.locoTop); for (let q = -0.1; q < 0.12; q += 0.05) sideQuad(x, y, a, 0.16, q, q + 0.02, 7, 10.5, '#b86a10'); },
      ]);
      for (const q of [-0.13, 0, 0.13]) wheel(cx, cy, a, 0.2, q, 2.2, null);
      return;
    }
    case 'hood': { // mixed-traffic diesel: long hood in front of the cab
      isoBox(cx, cy, a, 0.6, 0.2, 2, 3, '#3a3a3a');
      order([
        () => { const [x, y] = at(-0.19); isoBox(x, y, a, 0.2, 0.2, 5, 13, look.loco, look.roof); sideQuad(x, y, a, 0.2, -0.08, 0.08, 12, 16, '#1e2a40'); sideQuad(x, y, a, 0.2, -0.1, 0.1, 7.5, 8.8, look.band); },
        () => { const [x, y] = at(0.1); isoBox(x, y, a, 0.38, 0.17, 5, 9, look.loco, look.locoTop); sideQuad(x, y, a, 0.17, -0.19, 0.19, 7.5, 8.8, look.band); },
      ]);
      for (const q of [-0.2, -0.12, 0.12, 0.2]) wheel(cx, cy, a, 0.2, q, 2.2, null);
      return;
    }
    case 'box': case 'wedge': { // full-width body, a cab at each end (electric ones get pantographs)
      isoBox(cx, cy, a, 0.6, 0.2, 2, 3, '#3a3a3a');
      if (look.shape === 'wedge') {
        order([
          () => { const [x, y] = at(-0.04); isoBox(x, y, a, 0.5, 0.2, 5, 11, look.loco, look.roof); sideQuad(x, y, a, 0.2, -0.25, 0.25, 12.5, 15, look.band === '#c0262a' ? '#c8ccd0' : look.win); sideQuad(x, y, a, 0.2, -0.25, 0.25, 6, 8.5, look.band); },
          () => { const [x, y] = at(0.26); isoBox(x, y, a, 0.08, 0.2, 5, 7, look.nose || look.loco, look.roof, look.nose); sideQuad(x, y, a, 0.2, -0.04, 0.04, 6, 8.5, look.nose ? shade(look.nose, 0.8) : look.band); },
        ]);
      } else {
        isoBox(cx, cy, a, 0.58, 0.19, 5, 11, look.loco, look.roof, '#f2c14e');
        sideQuad(cx, cy, a, 0.19, -0.29, 0.29, 8, 9.2, look.band);
        sideQuad(cx, cy, a, 0.19, 0.19, 0.27, 11.5, 15, '#1e2a40'); sideQuad(cx, cy, a, 0.19, -0.27, -0.19, 11.5, 15, '#1e2a40');
        for (let q = -0.14; q < 0.15; q += 0.07) sideQuad(cx, cy, a, 0.19, q, q + 0.04, 11, 14, shade(look.loco, 0.8));
      }
      for (const q of [-0.2, -0.12, 0.12, 0.2]) wheel(cx, cy, a, 0.2, q, 2.2, null);
      if (look.panto) { const [x, y] = at(-0.12); pantograph(x, y, a, 16, v.state === 'moving'); if (look.shape === 'box') { const [x2, y2] = at(0.12); pantograph(x2, y2, a, 16, v.state === 'moving'); } }
      if (look.h2) h2Tanks(cx, cy, a, 16, 0.36);
      return;
    }
    case 'railcar': case 'hst': { // the front car of a train set, with seats of its own
      isoBox(cx, cy, a, 0.56, 0.2, 2, 2, '#1e1e1e');
      const hst = look.shape === 'hst';
      order([
        () => { const [x, y] = at(-0.05); isoBox(x, y, a, 0.46, 0.2, 4, 10, look.loco, look.roof); sideQuad(x, y, a, 0.2, -0.23, 0.23, 7, 8.4, look.setBand || look.band); for (let q = -0.19; q < 0.12; q += 0.08) sideQuad(x, y, a, 0.2, q, q + 0.05, 9.5, 12.5, look.win); },
        () => { const [x, y] = at(hst ? 0.24 : 0.21); isoBox(x, y, a, hst ? 0.08 : 0.06, 0.2, 4, hst ? 6 : 10, hst ? look.loco : look.cab, look.roof); },
        ...(hst ? [() => { const [x, y] = at(0.29); isoBox(x, y, a, 0.04, 0.18, 4, 3.5, look.loco, look.roof); }] : []),
      ]);
      if (look.panto) { const [x, y] = at(-0.12); pantograph(x, y, a, 14, v.state === 'moving'); }
      if (look.h2) { const [x, y] = at(-0.05); h2Tanks(x, y, a, 14, 0.3); }
      return;
    }
    default: return drawLocoBase(v, look);
  }
};
// The cars of a train set look like the front car, the others are ordinary wagons.
const drawWagonBase = drawWagon;
drawWagon = function (cx, cy, a, v, look, k) {
  if (look.mirror && k === v.wagons) return drawLoco({ px: cx, py: cy, dir: a + Math.PI, state: v.state }, look); // a cab at the back too
  if (look.fixed) {
    isoBox(cx, cy, a, 0.5, 0.2, 2, 2, '#1e1e1e');
    isoBox(cx, cy, a, 0.48, 0.2, 4, 10, look.coachLow, look.roof);
    sideQuad(cx, cy, a, 0.2, -0.24, 0.24, 7, 8.4, look.setBand || look.band);
    for (let q = -0.2; q < 0.2; q += 0.08) sideQuad(cx, cy, a, 0.2, q, q + 0.05, 9.5, 12.5, look.win);
    if (look.twin && k === v.wagons) { // the second railcar of a Valley Twin: a cab at the back and a pantograph
      const [x, y] = off(cx, cy, a, -0.23); isoBox(x, y, a, 0.05, 0.2, 4, 10, look.cab, look.roof);
      if (look.panto) { const [px, py] = off(cx, cy, a, 0.1); pantograph(px, py, a, 14, v.state === 'moving'); }
    }
    if (look.h2 && look.twin) h2Tanks(cx, cy, a, 14, 0.3);
    return;
  }
  return drawWagonBase(cx, cy, a, v, look, k);
};
// Length of the train behind the engine
trainLen = function (v) { const look = trainLook(v); return (look.tender ? TENDER_GAP : 1.5) + v.wagons * WAGON_GAP + 5; };
// The most wagons that fit at a platform: the engine stops in the middle of the last tile, so the whole train
// must fit in the 2.5 tiles behind it – 8 wagons, or 7 behind a steam engine with a tender.
// Pit Pony and Yard Cub are too weak for more than 2.
const platformWagons = m => { let w = 1; while (trainLen({ model: m, wagons: w + 1 }) <= (STATION_LEN - 0.5) * TS) w++; return w; };
const maxWagonsOf = m => { const L = LOCOS[m] || LOCOS.ranger; return L.flex ? platformWagons(m) : L.set ? 0 : Math.min(L.maxW < 4 ? L.maxW : 99, platformWagons(m)); };
const wagonLimitMsg = m => { const L = LOCOS[m], mx = maxWagonsOf(m); return L.maxW < 4 && mx === L.maxW ? `${L.n} can pull at most ${mx} wagons` : `${mx} wagons is the most that fits at a ${STATION_LEN}-tile platform${L.look.tender ? ' behind an engine with a tender' : ''}`; };

// ---------- old saves: give old trains a model ----------
const afterLoadBase = afterLoad;
afterLoad = function () {
  for (const v of G.vehicles) if (v.type === 'tag' && !LOCOS[v.model]) v.model = modelOf(v);
  G.wire = G.wire || [];
  afterLoadBase();
};

// ---------- 🖼️ the train seen from the side: engine on the right, wagons behind it ----------
// Shown in the depot when you buy a train, in the train's panel and when it goes in for a repair,
// so you can see the wagons come and go as you add or take them away.
const picCache = {};
function trainPicUrl(model, wagons, cargo) {
  const L = LOCOS[model] || LOCOS.ranger, k = model + '|' + wagons + '|' + cargo; if (picCache[k]) return picCache[k];
  const o = L.look, WG = 22, H = 24, shape = L.shape, steam = shape === 'tank' || shape === 'tender' || shape === 'stream';
  const engL = { tank: 26, tender: 30, stream: 34, shunter: 22, hood: 34, box: 36, wedge: 38, railcar: 46, hst: 40 }[shape] || 34;
  const tenderL = shape === 'tender' || shape === 'stream' ? 16 : 0;
  const cars = L.set ? (L.mirror ? ['mtail', ...Array((L.flex && wagons ? wagons : L.set) - 1).fill('coach')] : L.twin ? ['twin', ...Array(L.set - 1).fill('mid')] : L.set >= 2 ? [...Array(L.set).fill('coach'), 'tail'] : []) : (Array.isArray(cargo) ? cargo.slice(0, wagons) : Array(wagons).fill(cargo));
  const W = 4 + cars.length * (WG + 2) + (L.twin ? cars.length * (engL - WG) : 0) + (L.mirror ? engL - WG : 0) + (tenderL ? tenderL + 2 : 0) + engL + 4;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = (x, y, w, h, c) => { if (!c) return; g.fillStyle = c; g.fillRect(x, y, w, h); };
  r(0, 21, W, 1, '#7a6a52'); for (let x = 1; x < W; x += 3) r(x, 22, 2, 1, '#5a3e22'); r(0, 20, W, 1, '#c8c8c8'); // track
  const wheels = (x, w, big) => { for (const q of big ? [x + 3, x + 9, x + 15] : [x + 2, x + w - 6]) { r(q, 16, 4, 4, '#141414'); r(q + 1, 17, 2, 2, '#6a6a6a'); } };
  const frame = (x, w) => r(x, 15, w, 2, '#1a1a1a');
  const coach = (x, w, hi, lo, cab) => {
    frame(x, w); r(x, 5, w, 10, hi || o.coachHigh); r(x, 10, w, 5, lo || o.coachLow); r(x, 4, w, 1, o.roof || '#4a4a4a');
    if (o.setBand && L.set) r(x, 11, w, 1, o.setBand);
    for (let q = x + 3; q < x + w - 3; q += 4) r(q, 6, 2, 3, o.win || '#3a4a5a');
    if (cab) { r(cab > 0 ? x + w - 4 : x + 1, 6, 3, 3, '#bfe4ff'); r(cab > 0 ? x + w - 2 : x, 6, 2, 9, o.cab); }
    wheels(x, w);
  };
  const wagon = (x, c) => {
    const w = WG;
    if (c === 'pass') return coach(x, w);
    frame(x, w);
    if (typeof wcPic === 'function' && wcPic(r, x, w, c)) { /* a wagon type of its own */ }
    else if (c === 'kol') { r(x + 1, 8, w - 2, 7, '#4a4a4a'); r(x + 1, 8, w - 2, 1, '#6a6a6a'); r(x + 2, 6, w - 4, 2, '#1e1e1e'); r(x + 5, 5, w - 10, 1, '#1e1e1e'); }
    else if (c === 'timmer') { r(x, 13, w, 2, '#5a4030'); for (const yy of [8, 10]) { r(x + 1, yy, w - 2, 2, '#9a6a34'); r(x + 1, yy + 1, w - 2, 1, '#6a4020'); } r(x + 1, 7, 1, 6, '#3a2a1a'); r(x + w - 2, 7, 1, 6, '#3a2a1a'); }
    else if (c === 'spannmal') { r(x + 1, 7, w - 2, 8, '#c8a040'); r(x + 1, 7, w - 2, 1, '#e0c060'); for (let q = x + 4; q < x + w - 3; q += 5) r(q, 8, 1, 6, '#a88030'); }
    else { const bc = c === 'varor' ? '#8a3a2a' : (CARGO[c] && CARGO[c].c) || '#7a5a3a'; r(x + 1, 5, w - 2, 10, bc); r(x + 1, 4, w - 2, 1, '#3a3a3a'); r(x + w / 2 - 3, 7, 6, 8, 'rgba(0,0,0,.25)'); r(x + w / 2, 7, 1, 8, 'rgba(0,0,0,.35)'); }
    wheels(x, w);
  };
  const panto = x => { r(x, 1, 8, 1, '#2a2a2a'); r(x + 1, 2, 1, 1, '#2a2a2a'); r(x + 2, 3, 1, 1, '#2a2a2a'); r(x + 6, 2, 1, 1, '#2a2a2a'); r(x + 5, 3, 1, 1, '#2a2a2a'); };
  let x = 2;
  const tanks = x => { if (o.h2) { const t0 = x + 6, tw = engL - 14; r(t0, 1, tw, 2, '#e8eef0'); r(t0, 1, tw, 1, '#ffffff'); for (let q = t0 + 3; q < t0 + tw - 1; q += 7) r(q, 1, 1, 2, '#2ad0b8'); } };
  let tailX = null;
  for (const c of cars) { if (c === 'mtail') { tailX = x; r(x + engL, 13, 2, 1, '#1a1a1a'); x += engL + 2; continue; } if (c === 'mid') { coach(x, engL, o.coachHigh, o.coachLow); tanks(x); r(x + engL, 13, 2, 1, '#1a1a1a'); x += engL + 2; continue; } if (c === 'twin') { coach(x, engL, o.coachHigh, o.coachLow, -1); if (L.panto) panto(x + Math.floor(engL / 2) - 4); tanks(x); r(x + engL, 13, 2, 1, '#1a1a1a'); x += engL + 2; continue; } if (c === 'tail') { coach(x, WG, o.loco, o.loco, -1); r(x, 6, 3, 3, '#bfe4ff'); } else if (L.set) coach(x, WG, o.coachHigh, o.coachLow); else wagon(x, c); r(x + WG, 13, 2, 1, '#1a1a1a'); x += WG + 2; }
  if (tenderL) { frame(x, tenderL); r(x, 8, tenderL, 7, o.tender || o.loco); r(x, 7, tenderL, 1, '#141414'); r(x + 1, 6, tenderL - 2, 1, '#2a2a2a'); wheels(x, tenderL); r(x + tenderL, 13, 2, 1, '#1a1a1a'); x += tenderL + 2; }
  const e = x, Lx = engL;
  if (steam) {
    const cabW = 9;
    frame(e, Lx); r(e + cabW, 7, Lx - cabW - 1, 8, o.loco); r(e + cabW, 7, Lx - cabW - 1, 1, o.locoTop);
    for (const q of [e + cabW + 6, e + Lx - 10]) r(q, 7, 1, 8, o.band);
    if (shape === 'stream') { r(e + Lx - 6, 8, 4, 7, o.loco); r(e + Lx - 2, 10, 2, 5, o.loco); r(e + Lx - 3, 13, 3, 1, o.band); }
    else { r(e + Lx - 4, 7, 3, 8, '#141414'); r(e + Lx - 7, 3, 3, 4, '#141414'); r(e + Lx - 8, 2, 5, 1, '#141414'); }
    r(e + Lx - 15, 5, 4, 2, o.locoTop);
    r(e, 3, cabW, 12, o.cab); r(e - 1, 2, cabW + 2, 2, '#1a1a1a'); r(e + 2, 5, cabW - 4, 4, '#bfe4ff');
    r(e + Lx - 1, 13, 2, 3, o.rim || '#c03030');
    wheels(e + cabW - 1, 0, true); r(e + Lx - 6, 17, 3, 3, '#141414');
    if (L.look.steam) { r(e + Lx - 8, 0, 3, 1, 'rgba(230,230,230,.7)'); r(e + Lx - 11, -1, 3, 2, 'rgba(230,230,230,.45)'); }
  } else if (shape === 'shunter' || shape === 'hood') {
    const cabW = 8, cx0 = shape === 'shunter' ? e : e + Lx - 12;
    frame(e, Lx); r(e + 1, 8, Lx - 2, 7, o.loco); r(e + 1, 8, Lx - 2, 1, o.locoTop); r(e + 1, 12, Lx - 2, 1, o.band);
    r(cx0, 3, cabW, 12, o.cab); r(cx0, 2, cabW, 1, o.roof); r(cx0 + 2, 5, cabW - 4, 3, o.win === '#f0dc8a' ? '#bfe4ff' : '#bfe4ff');
    for (let q = e + 3; q < e + Lx - 3; q += 3) if (q < cx0 - 1 || q > cx0 + cabW) r(q, 9, 1, 2, 'rgba(0,0,0,.3)');
    wheels(e, Lx);
  } else if (shape === 'railcar') {
    coach(e, Lx, o.coachHigh, o.coachLow, 1); if (!L.twin) { r(e, 6, 2, 9, o.cab); r(e + 1, 6, 2, 3, '#bfe4ff'); } // a Twin or Trio has its cabs only at the two ends
  } else { // box, wedge, hst
    frame(e, Lx); r(e, 4, Lx, 11, o.loco); r(e, 3, Lx, 1, o.roof); r(e, 11, Lx, 1, o.band);
    r(e + 1, 6, 3, 3, '#bfe4ff'); r(e + Lx - 5, 6, 3, 3, '#bfe4ff');
    for (let q = e + 8; q < e + Lx - 9; q += 4) r(q, 6, 2, 3, 'rgba(0,0,0,.28)');
    if (shape === 'wedge' || shape === 'hst') { for (let k = 0; k < 6; k++) g.clearRect(e + Lx - 6 + k, 3, 1, 1 + k); r(e + Lx - 6, 6, 4, 3, '#bfe4ff'); }
    if (o.nose) { r(e + Lx - 7, 9, 7, 6, o.nose); r(e + Lx - 7, 11, 7, 1, o.band); r(e, 9, 3, 6, o.nose); } // a yellow warning nose at both ends
    wheels(e, Lx);
  }
  if (L.panto) panto(e + Math.floor(Lx / 2) - 4);
  if (o.h2) { const t0 = e + 6, tw = Lx - 14; r(t0, 1, tw, 2, '#e8eef0'); r(t0, 1, tw, 1, '#ffffff'); for (let q = t0 + 3; q < t0 + tw - 1; q += 7) r(q, 1, 1, 2, '#2ad0b8'); } // hydrogen tanks on the roof
  if (tailX != null) { g.save(); g.translate(tailX + Lx, 0); g.scale(-1, 1); g.drawImage(cv, e, 0, Lx, H, 0, 0, Lx, H); g.restore(); } // the back power car: the front one turned round
  return (picCache[k] = { u: cv.toDataURL(), w: W });
}
const trainPic = (model, wagons, cargo) => { const p = trainPicUrl(model, wagons, cargo); return `<div class="trainpic"><img src="${p.u}" alt="" style="width:100%;max-width:${p.w * 3}px"></div>`; };
