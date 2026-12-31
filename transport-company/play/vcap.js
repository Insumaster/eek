'use strict';
// ===================== 🚦 How many vehicles the company can run =====================
// A new company can run 50 vehicles (buses, trams, trucks and trains – ships and planes do not count).
// With a 🗺️ Land Manager you can raise it to 100 and then 150; with a 🚦 Traffic Manager as well, to 200,
// 250 and at most 300. Each step costs money (it rises with inflation). This keeps the game quick on a phone.
const VCAP = [50, 100, 150, 200, 250, 300];
const VCAP_COST = [0, 150000, 300000, 600000, 1000000, 1600000];
const VCAP_NEED = [[], ['land'], ['land'], ['land', 'traffic'], ['land', 'traffic'], ['land', 'traffic']];
const vcapLv = () => (G && G.vcap) || 0;
const vcapMax = () => VCAP[vcapLv()];
const vcapCount = () => G.vehicles.filter(v => !v.own).length;
const vcapPrice = lv => Math.round(VCAP_COST[lv] * (typeof inflNow === 'function' ? inflNow().c : 1) / 1000) * 1000;
const vcapNeedOk = lv => VCAP_NEED[lv].every(r => typeof staffLv === 'function' && staffLv(r) > 0);
const vcapNeedText = lv => VCAP_NEED[lv].map(r => STAFF[r].i + ' ' + STAFF[r].n).join(' and ');

function vcapToast() {
  const top = vcapLv() >= VCAP.length - 1;
  toast(`🚦 Not bought: you run ${vcapCount()} of ${vcapMax()} vehicles – the most your company can manage. ${top ? 'Sell old or unprofitable ones to make room.' : 'Raise the limit under 👥 Staff (head office).'}`, 6000);
}
const vcapBuy = buyTrainAt;
buyTrainAt = function (p, stops) {
  if (vcapCount() >= vcapMax()) return vcapToast();
  const r = vcapBuy(p, stops);
  const n = vcapCount(), m = vcapMax();
  if (n === m - 5 || n === m) toast(`🚦 ${n} of ${m} vehicles${n === m ? ' – the limit is reached' : ''}. ${vcapLv() < VCAP.length - 1 ? 'More room under 👥 Staff.' : ''}`, 4000);
  return r;
};

// the box on the staff page
function capHtml() {
  const lv = vcapLv(), n = vcapCount(), next = lv + 1, has = next < VCAP.length;
  const ok = has && vcapNeedOk(next), price = has ? vcapPrice(next) : 0;
  return `<div class="box"><b>🚦 Vehicle limit: ${n} / ${vcapMax()}</b>
    <div class="row muted" style="font-size:12px">Buses, trams, trucks and trains count – ships and planes do not. Steps: ${VCAP.map((c, k) => k <= lv ? `<b>${c}</b>` : c).join(' → ')}.</div>
    ${has ? (ok ? `<button class="chip on" data-a="cap" ${G.money < price ? 'disabled style="opacity:.5"' : ''}>🚦 Raise to ${VCAP[next]} vehicles – ${fmt(price)}</button>`
      : `<div class="row neg" style="font-size:13px">To raise it to ${VCAP[next]} you need a ${vcapNeedText(next)}.</div>`)
      : '<div class="row pos" style="font-size:13px">The highest limit – well done!</div>'}</div>`;
}
function capUp() {
  const next = vcapLv() + 1; if (next >= VCAP.length) return;
  if (!vcapNeedOk(next)) return toast('You need a ' + vcapNeedText(next) + ' first', 3500);
  const price = vcapPrice(next); if (G.money < price) return toast('Not enough money! Need ' + fmt(price));
  spend(price); G.vcap = next; toast(`🚦 Your company can now run ${VCAP[next]} vehicles`, 4000);
}
// an old game that already has more vehicles gets a limit that fits them
const vcapAfterLoad = afterLoad;
afterLoad = function () {
  const r = vcapAfterLoad();
  if (G && G.vcap == null) { const n = vcapCount(); let lv = 0; while (lv < VCAP.length - 1 && VCAP[lv] < n) lv++; G.vcap = lv; }
  return r;
};

// ===================== 💡 tips on and off (☰ menu) =====================
// The hints that pop up – how a tool works when you pick it, "your company has not grown", "turn on auto-renew" –
// can be switched off. Warnings (no money, the vehicle limit) still show. Kept on this phone for every game.
const tipsOn = () => { try { return localStorage.getItem('ptc-tips') !== 'off'; } catch (e) { return true; } };
function tipsSet(on) { try { localStorage.setItem('ptc-tips', on ? 'on' : 'off'); } catch (e) { } }
let tipMute = false;
const tipToast = toast;
toast = function (msg, ms, go) { if (tipMute) return; return tipToast(msg, ms, go); };
const tipSelect = selectTool;
selectTool = function (t) { tipMute = !tipsOn(); try { return tipSelect(t); } finally { tipMute = false; } };

// ---------- ⭐ station rating, 1–5 stars: how well a station is served ----------
// It follows how lately a vehicle picked up, how much is left waiting and how old the vehicles are,
// and moves slowly toward that each day. More stars bring more passengers and cargo to the station.
const RATE_MUL = [0.5, 0.7, 0.9, 1.05, 1.2];
function stRateParts(st) {
  const since = G.day - orElse(st.lastVisit, -999);
  const visit = since <= 4 ? 1 : since >= 45 ? 0 : 1 - (since - 4) / 41;
  const vs = G.vehicles.filter(v => !v.own && v.orders.includes(st.id));
  const age = vs.length ? vs.reduce((a, v) => a + Math.min(1, ageOf(v) / 15), 0) / vs.length : 1;
  const tot = Object.values(st.cargo).reduce((a, b) => a + b, 0), room = 1 - Math.min(1, tot / cargoCap(st));
  return { since, visit, room, young: 1 - age, score: 0.5 * visit + 0.3 * room + 0.2 * (1 - age) };
}
const stStars = st => Math.max(1, Math.min(5, 1 + Math.floor(orElse(st.rate, 0.6) * 5)));
const rateTick = tick;
tick = function (dt) {
  const d0 = Math.floor(G.day), r = rateTick(dt);
  if (Math.floor(G.day) !== d0) for (const s of G.stations) if (!s.own) { const t = stRateParts(s).score; s.rate = s.rate == null ? 0.6 : s.rate + (t - s.rate) * 0.08; }
  return r;
};
const rateAdd = addCargo;
addCargo = function (st, c, a) { return rateAdd(st, c, st.own ? a : a * RATE_MUL[stStars(st) - 1]); };
function stStarsRow(s) {
  if (s.own) return '';
  const n = stStars(s), p = stRateParts(s), m = Math.round((RATE_MUL[n - 1] - 1) * 100);
  const tips = [];
  if (p.visit < 0.7) tips.push(p.since > 900 ? '🕐 ' + t('No vehicle has come yet') : '🕐 ' + t('Last pickup {n} days ago – come more often', { n: Math.round(p.since) }));
  if (p.room < 0.5) tips.push('📦 ' + t('Much is left waiting – add vehicles or bigger ones'));
  if (p.young < 0.5) tips.push('🔧 ' + t('Old vehicles – renew them'));
  return `<div class="row"><b>${t('Rating:')}</b> <span style="color:#fcc72c">${'★'.repeat(n)}</span><span style="opacity:.35">${'★'.repeat(5 - n)}</span> ${n}/5 · ${t('{p}% passengers and cargo', { p: (m >= 0 ? '+' : '') + m })}</div>
    <div class="row muted">${tips.length ? tips.join('<br>') : '👍 ' + t('Well served – keep it up')}</div>`;
}
