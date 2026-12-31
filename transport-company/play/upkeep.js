'use strict';
// ===================== 📋 Tax, upkeep and fees =====================
// The first four years are free. From year 5 on the year is counted: the profit, how far the trains run and
// what boats and planes carry. At New Year that becomes the bill for the next year, paid in 12 parts, one at
// the end of every month. Buses, trams and trucks pay no upkeep, but what they earn is taxed like the rest.
const LEVY_FREE = 4; // years without any bill
const LEVY_KEEP = 10000; // the bill never takes the last of the cash: what cannot be paid moves to next year's bill
const LEVY = {
  tax: 0.25,      // of the year's profit
  track: 40,      // a year for every piece of railway
  station: 1500,  // a year for every train station
  wear: 5,        // for every tile one engine or wagon rolls
  railMax: 0.25,  // track, stations and wear together: never more than this part of what the trains earned
  sea: 0.10, air: 0.12, metro: 0.15, // of what boats, planes, metro and maglev earn
};
for (const k of ['levy']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);
const levyYear = () => Math.floor(G.day / 360);
const levyOn = () => levyYear() >= LEVY_FREE;
function levyData() {
  if (!G.levy) G.levy = {};
  if (!G.levy.use) G.levy.use = { rail: 0, fare: 0, sea: 0, air: 0, metro: 0 };
  return G.levy;
}
// boats, planes, metro and maglev tell what they were paid (called from ports.js, metro.js and maglev.js)
function levyFare(kind, pay) { if (G && levyOn() && pay > 0) levyData().use[kind] += pay * LEVY[kind]; }
// the fixed part: what stands on the map, without the rival's own railways
function levyFixed() {
  let n = 0; const R = G.rail; for (let i = 0; i < R.length; i++) if (R[i]) n++;
  for (const r of (G.rival && G.rival.rails) || []) {
    const a = G.stations.find(s => s.id === r.a), b = G.stations.find(s => s.id === r.b);
    if (a && b) n -= Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + STATION_LEN;
  }
  const st = G.stations.filter(s => !s.own && s.net === 'rail').length;
  return (Math.max(0, n) * LEVY.track + st * LEVY.station) * inflNow().c;
}
// the bill as it stands now, for the year that is being counted
function levyCount() {
  const u = levyData().use, Y = yrData(), profit = G.incomeYear - (G.costYear - (Y.tax || 0)); // tax paid is not taken off the profit
  return { tax: Math.round(Math.max(0, profit) * LEVY.tax), rail: Math.round(Math.min(u.rail + levyFixed(), (u.fare || 0) * LEVY.railMax) + (Y.maps > 0 ? Y.maps * LEVY.metro : 0)), sea: Math.round(u.sea), air: Math.round(u.air), metro: Math.round(u.metro), late: Math.round(levyData().late || 0) };
}
const levyUpkeep = b => b.rail + b.sea + b.air + b.metro, levySum = b => b ? b.tax + levyUpkeep(b) + (b.late || 0) : 0;

// ---------- what the trains earn, and how they wear the track ----------
const levyArrive = arrive;
arrive = function (v, st) {
  const m = G.incomeYear, r = levyArrive(v, st);
  if (v.type === 'tag' && !v.own && levyOn() && G.incomeYear > m) levyData().use.fare += G.incomeYear - m;
  return r;
};
const levyAt = new WeakMap();
const levyTick = tick;
tick = function (dt) {
  levyTick(dt);
  if (!G || G.over || !levyOn()) return;
  const D = levyData();
  if (!D.told) {
    D.told = true;
    toast(`📋 <b>${t('Tax and upkeep')}</b><br>${t('From now on the year is counted. The first bill comes at New Year and is paid a little every month. See 💰 Finances.')}`, 9000);
  }
  const f = LEVY.wear * inflNow().c;
  for (const v of G.vehicles) {
    if (v.type !== 'tag' || v.own) continue;
    const p = levyAt.get(v); if (!p) { levyAt.set(v, [v.px, v.py]); continue; }
    const q = Math.abs(v.px - p[0]) + Math.abs(v.py - p[1]);
    if (q > 0) { if (q < 6) D.use.rail += q * ((v.wagons || 0) + 1) * f; p[0] = v.px; p[1] = v.py; } // a longer jump is a train put somewhere else
  }
};
// ---------- the end of the month: one twelfth ----------
const levyMonthly = monthly;
monthly = function () {
  const b = G.levy && G.levy.bill;
  if (b && levySum(b) > 0) {
    const Y = yrData(), all = levySum(b) / 12, pay = Math.min(all, Math.max(0, G.money - LEVY_KEEP)), f = pay / all;
    spend(pay); Y.tax = (Y.tax || 0) + (b.tax + (b.late || 0)) / 12 * f; Y.upk = (Y.upk || 0) + levyUpkeep(b) / 12 * f;
    G.levy.late = (G.levy.late || 0) + all - pay;
  }
  return levyMonthly();
};
// ---------- New Year: the year's count becomes the new bill ----------
const levyYearly = yearly;
yearly = function () {
  const counted = levyYear() - 1 >= LEVY_FREE, b = counted ? levyCount() : null;
  const r = levyYearly();
  if (!counted) return r;
  const D = levyData(), g = G; D.bill = b; D.late = 0; D.use = { rail: 0, fare: 0, sea: 0, air: 0, metro: 0 };
  // after the New Year greeting and the finance manager's report
  setTimeout(() => { if (G === g && !G.over) toast(`📋 <b>${t('Bill for {y}', { y: yearNow() })}</b>: ${fmt(levySum(b) / 12)} ${t('a month')}<br><small>${t('Tax')} ${fmt(b.tax)} · ${t('Upkeep and fees')} ${fmt(levyUpkeep(b))}</small>`, 7000); }, 7500);
  return r;
};

// ---------- 💰 Finances ----------
function levyBox() {
  const y = yearNow();
  let h = `<div class="box"><h4>📋 ${t('Tax and upkeep')}</h4>`;
  if (!levyOn()) return h + `<p>${t('Free until {y}. After that you pay a little every month: tax on last year’s profit, and upkeep for how much your trains, boats and planes were used.', { y: baseYear() + LEVY_FREE })}</p></div>`;
  const b = G.levy && G.levy.bill, c = levyCount(), rows = [['tax', '🏛️', 'Tax (25% of the profit)'], ['rail', '🛤️', 'Track and train stations'], ['sea', '⚓', 'Harbour fees'], ['air', '🛬', 'Airport fees'], ['metro', '🚇', 'Metro and maglev'], ['late', '⏳', 'Not paid yet, moved on']];
  const cell = v => `<td class="${v ? 'neg' : 'mut'}">${fmt(v)}</td>`;
  h += `<p>${b ? `${t('Paid at the end of every month')}: <b class="neg">${fmt(levySum(b) / 12)}</b>` : t('Nothing to pay this year. The first bill comes at New Year.')}</p>
    <table class="fintab"><tr><th></th><th>${t('Bill for {y}', { y })}</th><th>${t('{y} so far', { y: y + 1 })}</th></tr>
    ${rows.filter(([k]) => k === 'tax' || k === 'rail' || c[k] || (b && b[k])).map(([k, i, n]) => `<tr><td>${i} ${t(n)}</td>${cell(b ? b[k] : 0)}${cell(c[k])}</tr>`).join('')}
    <tr class="sum"><td>${t('The whole year')}</td>${cell(levySum(b))}${cell(levySum(c))}</tr></table>
    <p class="mut" style="margin-top:4px">${t('The more your trains, boats and planes run, the more upkeep you pay next year. Buses, trams and trucks pay no upkeep.')}</p></div>`;
  return h;
}
const levyYearRec = yearRec;
yearRec = function (y) { const r = levyYearRec(y), Y = yrData(); r.tax = Math.round(Y.tax || 0); r.upk = Math.round(Y.upk || 0); return r; };
