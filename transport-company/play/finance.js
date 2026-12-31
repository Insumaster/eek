'use strict';
// ===================== 💰 Finances: a page of its own =====================
// Tap the money at the top. Two tabs: Overview (cash, loan, this year and last year, where the money
// comes from) and History (the result of every year as a bar chart). The game waits while the page is open.
// 📋 next to the money opens the vehicles page: one tab each for trains, buses, trucks, ships and planes.

for (const k of ['finHist', 'yr']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k); // the history is for the whole company, not one map
const LOAN_MAX = 300000, LOAN_STEP = 25000;
let finTab = 0, finSpeed = 1, finYear = null;
// Everything kept about a year: money in and out, what each kind of vehicle earned, what was delivered,
// the best and worst vehicle, and how the company stood at the end of it.
const KIND_ROWS = [['tag', '🚂', 'Trains'], ['buss', '🚌', 'Buses'], ['lastbil', '🚚', 'Trucks'], ['langtradare', '🚛', 'Road trains'], ['ship', '🚢', 'Ships'], ['air', '✈️', 'Planes']];
function yearRec(y) {
  const Y = yrData(), kinds = {}, cnt = {};
  const all = G.vehicles.filter(v => !v.own).map(v => ({ k: v.type, n: v.name, i: VT[v.type].i, p: v.profitThis }))
    .concat((typeof lines === 'function' ? lines() : []).map(l => ({ k: (LINE[l.kind] || {}).i === '🚢' ? 'ship' : 'air', n: l.name, i: (LINE[l.kind] || {}).i || '✈️', p: l.profitThis })));
  for (const r of all) { kinds[r.k] = Math.round((kinds[r.k] || 0) + r.p); cnt[r.k] = (cnt[r.k] || 0) + 1; }
  const sorted = all.slice().sort((a, b) => b.p - a.p), pick = r => r && { n: r.n, i: r.i, p: Math.round(r.p) };
  const del = {}; for (const c in Y.del) del[c] = Math.round(Y.del[c]);
  return { y, inc: Math.round(G.incomeYear), cost: Math.round(G.costYear), run: Math.round(Y.run), rep: Math.round(Y.rep), int: Math.round(Y.int), maps: Math.round(Y.maps),
    del, kinds, cnt, best: pick(sorted[0]), worst: sorted.length > 1 ? pick(sorted[sorted.length - 1]) : null,
    cash: Math.round(G.money), loan: Math.round(G.loan), st: G.stations.filter(s => !s.own).length, fleet: typeof fleetNow === 'function' ? fleetNow() : all.length };
}
const yearNow = () => baseYear() + Math.floor(G.day / 360);
// A vehicle's profit over its whole life: the years gone by plus this year so far.
// (Games saved before this was kept start from last year's profit.)
const profitTotal = v => orElse(v.profitAll, v.profitLast || 0) + (v.profitThis || 0);
// When a vehicle needs its next repair, as a short text and a number of years left (lines never wear out).
function repairInfo(v) {
  if (v.fixUntil) return { t: '🔧 In the workshop', left: -1, cls: 'mut' };
  if (v.goDepot) return { t: '🔧 On its way for a repair', left: -1, cls: 'mut' };
  const left = (AGE_LIMIT[v.type] || 10) - ageOf(v);
  if (left <= 0) return { t: '🔧 Needs a repair now!', left: 0, cls: 'neg' };
  const y = Math.floor(left), m = Math.floor((left - y) * 12);
  const t = y >= 1 ? `${y} year${y === 1 ? '' : 's'}${y < 3 && m ? ` ${m} mo` : ''}` : `${Math.max(1, m)} month${m === 1 ? '' : 's'}`;
  return { t: '🔧 Repair in ' + t, left, cls: left < 1 ? 'neg' : 'mut' };
}
const money = (n, plus) => `<b class="${n >= 0 ? 'pos' : 'neg'}">${plus && n > 0 ? '+' : ''}${fmt(n)}</b>`;

// keep each year's result when the year ends
const yearlyFin = yearly;
yearly = function () {
  (G.finHist || (G.finHist = [])).push(yearRec(yearNow() - 1));
  if (G.finHist.length > 100) G.finHist.shift();
  G.yr = null; // a fresh year
  for (const v of G.vehicles) v.profitAll = profitTotal(v); // the year's profit goes into the total before it is reset
  return yearlyFin();
};

function openFinance() {
  if (!G) return;
  finSpeed = speed || finSpeed; speed = 0; closePanel(); endPick();
  finTab = 0; finYear = null; renderFinance(); el('fin').classList.remove('hide');
}
function closeFinance() { el('fin').classList.add('hide'); speed = finSpeed || 1; updateTop(); }
el('fBack').onclick = closeFinance;
[...el('fTabs').children].forEach((b, i) => b.onclick = () => { finTab = i; finYear = null; renderFinance(); });
$('#money').onclick = openFinance;

// What earns the money this year and last year, by kind.
function finKinds() {
  const rows = [];
  const add = (i, n, list) => { if (!list.length) return; rows.push({ i, n, c: list.length, now: list.reduce((a, v) => a + v.profitThis, 0), last: list.reduce((a, v) => a + (v.profitLast || 0), 0) }); };
  const mine = G.vehicles.filter(v => !v.own);
  add('🚂', 'Trains', mine.filter(v => v.type === 'tag'));
  add('🚌', 'Buses', mine.filter(v => v.type === 'buss'));
  add('🚚', 'Trucks', mine.filter(v => v.type === 'lastbil'));
  add('🚛', 'Road trains', mine.filter(v => v.type === 'langtradare'));
  const L = typeof lines === 'function' ? lines() : [];
  add('🚢', 'Ships', L.filter(l => LINE[l.kind] && LINE[l.kind].i === '🚢'));
  add('✈️', 'Planes', L.filter(l => !(LINE[l.kind] && LINE[l.kind].i === '🚢')));
  const W = G.world;
  if (W) { const r = W.rate.reduce((a, x, k) => a + (k !== W.active && W.open[k] ? x || 0 : 0), 0); if (r) rows.push({ i: '🗺️', n: 'Other maps', c: W.open.filter((o, k) => o && k !== W.active).length, now: null, last: null, year: r * 360 }); }
  return rows;
}

function renderFinance() {
  [...el('fTabs').children].forEach((b, i) => b.classList.toggle('on', i === finTab));
  const L = el('fList'); let h = '';
  const resNow = G.incomeYear - G.costYear, resLast = G.lastIncome - G.lastCost;
  if (finTab === 0) {
    h += `<div class="fincards">
      <div class="box"><div class="mut">Cash</div>${money(G.money)}</div>
      <div class="box"><div class="mut">Loan</div><b>${fmt(G.loan)}</b></div>
      <div class="box"><div class="mut">Cash − loan</div>${money(G.money - G.loan)}</div>
    </div>`;
    if (typeof companyBox === 'function') h += companyBox();
    h += `<div class="box"><h4>🏦 Bank loan</h4>
      <p>6% interest a year – now ${fmt(G.loan * 0.06)} a year, paid every month. You can borrow up to ${fmt(LOAN_MAX)}.</p>
      <div class="finbar"><span style="width:${Math.min(100, G.loan / LOAN_MAX * 100)}%"></span></div>
      <div style="display:flex;gap:8px;margin-top:6px"><button data-f="borrow" style="flex:1;min-height:44px">Borrow ${fmt(LOAN_STEP)}</button><button data-f="repay" style="flex:1;min-height:44px">Repay ${fmt(LOAN_STEP)}</button></div>
      ${G.loan > 0 ? `<button data-f="repayAll" style="width:100%;min-height:40px;margin-top:6px">Repay all (${fmt(G.loan)})</button>` : ''}</div>`;
    h += `<div class="box"><h4>📅 The year</h4>
      <table class="fintab"><tr><th></th><th>${yearNow()} so far</th><th>${yearNow() - 1}</th></tr>
      <tr><td>Income</td><td class="pos">${fmt(G.incomeYear)}</td><td class="pos">${fmt(G.lastIncome)}</td></tr>
      <tr><td>Costs</td><td class="neg">${fmt(G.costYear)}</td><td class="neg">${fmt(G.lastCost)}</td></tr>
      <tr class="sum"><td>Result</td><td>${money(resNow)}</td><td>${money(resLast)}</td></tr></table></div>`;
    h += levyBox();
    const K = finKinds();
    h += `<div class="box"><h4>💼 Where the money comes from</h4>${K.length ? `<table class="fintab"><tr><th></th><th>This year</th><th>Last year</th></tr>
      ${K.map(r => `<tr><td>${r.i} ${r.n} <span class="mut">(${r.c})</span></td>${r.now === null ? `<td colspan="2" class="mut">about ${money(r.year, true)} a year</td>` : `<td>${money(r.now)}</td><td>${money(r.last)}</td>`}</tr>`).join('')}</table>
      <p class="mut" style="margin-top:4px">Profit is what a vehicle earned minus its running costs. Building costs and loan interest are not in it.</p>` : '<p class="mut">No vehicles yet.</p>'}</div>`;
    h += `<div class="mut" style="font-size:13px">Vehicles: ${G.vehicles.filter(v => !v.own).length} · Stations: ${G.stations.filter(s => !s.own).length}</div>`;
  } else if (finYear === 'badges') {
    h += badgePage();
  } else if (finYear != null) {
    h += yearPage(finYear);
  } else {
    const H = (G.finHist || []).map(r => ({ y: r.y, inc: r.inc, cost: r.cost, res: r.inc - r.cost }));
    H.push({ y: yearNow(), inc: G.incomeYear, cost: G.costYear, res: resNow, now: true });
    const C = H.slice(-12), top = Math.max(1, ...C.map(r => Math.abs(r.res)));
    h += `<div class="box"><h4>📊 Result per year</h4><div class="finchart">${C.map(r => `<div class="col${r.now ? ' now' : ''}" data-f="y${r.y}"><div class="up">${r.res > 0 ? `<i class="p" style="height:${r.res / top * 100}%"></i>` : ''}</div><div class="dn">${r.res < 0 ? `<i class="n" style="height:${-r.res / top * 100}%"></i>` : ''}</div><small>${String(r.y).slice(2)}</small></div>`).join('')}</div>
      <p class="mut" style="margin-top:4px">${H.length > 1 ? 'Green is profit, red is loss. The last bar is this year so far.' : 'The bars fill in as the years go by. This is the year so far.'}</p></div>`;
    h += `<div class="mut" style="font-size:13px">Tap a year to see all about it.</div>`;
    h += H.slice().reverse().map(r => `<button class="finrow" data-f="y${r.y}"><span><b>📅 ${r.y}</b>${r.now ? ' <small class="mut">so far</small>' : ''}<br><small class="mut">income ${fmt(r.inc)} · costs ${fmt(r.cost)}</small></span><span style="text-align:right">${money(r.res)} ›</span></button>`).join('');
  }
  L.innerHTML = h;
  L.querySelectorAll('[data-f]').forEach(b => b.onclick = () => finAct(b.dataset.f));
}
// One year in full. The year so far is worked out from now; years gone by come from the history.
function yearPage(y) {
  const now = y === yearNow(), r = now ? yearRec(y) : (G.finHist || []).find(x => x.y === y);
  let h = `<button data-f="yback" style="min-height:40px">‹ All years</button>`;
  if (!r) return h + '<div class="box"><p class="mut">Nothing kept for this year.</p></div>';
  const res = r.inc - r.cost, full = r.run != null;
  h += `<div class="box"><h4 class="big">📅 ${y}${now ? ' <small class="mut">so far</small>' : ''}</h4><p>Result ${money(res)}</p></div>`;
  h += `<div class="box"><h4>💶 Money in and out</h4><table class="fintab">
    <tr><td>Income</td><td class="pos">${fmt(r.inc)}</td></tr>
    ${full && r.maps ? `<tr><td class="mut">· of it from other maps</td><td class="mut">${fmt(r.maps)}</td></tr>` : ''}
    <tr><td>Costs</td><td class="neg">${fmt(r.cost)}</td></tr>
    ${full ? `<tr><td class="mut">· running vehicles</td><td class="mut">${fmt(r.run)}</td></tr>
    <tr><td class="mut">· 🔧 repairs</td><td class="mut">${fmt(r.rep)}</td></tr>
    <tr><td class="mut">· 🏦 loan interest</td><td class="mut">${fmt(r.int)}</td></tr>
    ${r.tax ? `<tr><td class="mut">· 🏛️ ${t('Tax')}</td><td class="mut">${fmt(r.tax)}</td></tr>` : ''}${r.upk ? `<tr><td class="mut">· 🛤️ ${t('Upkeep and fees')}</td><td class="mut">${fmt(r.upk)}</td></tr>` : ''}
    <tr><td class="mut">· building and buying</td><td class="mut">${fmt(Math.max(0, r.cost - r.run - r.rep - r.int - (r.tax || 0) - (r.upk || 0)))}</td></tr>` : ''}
    <tr class="sum"><td>Result</td><td>${money(res)}</td></tr></table></div>`;
  if (!full) return h + '<div class="box"><p class="mut">More about each year (vehicles, cargo, the best vehicle) is kept from alpha 0.09 on.</p></div>';
  const K = KIND_ROWS.filter(([k]) => r.cnt[k]);
  h += `<div class="box"><h4>💼 Profit by kind</h4>${K.length ? `<table class="fintab">${K.map(([k, i, n]) => `<tr><td>${i} ${n} <span class="mut">(${r.cnt[k]})</span></td><td>${money(r.kinds[k] || 0)}</td></tr>`).join('')}</table>` : '<p class="mut">No vehicles this year.</p>'}</div>`;
  if (r.best) h += `<div class="box"><h4>🏆 Best and worst</h4><table class="fintab"><tr><td>Best: ${r.best.i} ${esc(r.best.n)}</td><td>${money(r.best.p)}</td></tr>${r.worst ? `<tr><td>Worst: ${r.worst.i} ${esc(r.worst.n)}</td><td>${money(r.worst.p)}</td></tr>` : ''}</table></div>`;
  const D = Object.entries(r.del).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  h += `<div class="box"><h4>📦 Delivered</h4>${D.length ? `<table class="fintab">${D.map(([c, n]) => `<tr><td>${CARGO[c] ? CARGO[c].i + ' ' + CARGO[c].n : c}</td><td>${n.toLocaleString('en-US')}</td></tr>`).join('')}</table>` : '<p class="mut">Nothing delivered.</p>'}</div>`;
  h += `<div class="box"><h4>🏢 ${now ? 'Now' : 'At the end of the year'}</h4><table class="fintab">
    <tr><td>Cash</td><td>${money(r.cash)}</td></tr><tr><td>Loan</td><td>${fmt(r.loan)}</td></tr>
    <tr><td>Vehicles</td><td>${Object.values(r.cnt).reduce((a, b) => a + b, 0)}</td></tr><tr><td>Stations</td><td>${r.st}</td></tr></table></div>`;
  return h;
}
function finAct(a) {
  if (a === 'badges') { finYear = 'badges'; renderFinance(); el('fList').scrollTop = 0; return; }
  if (a === 'yback') { finYear = null; renderFinance(); el('fList').scrollTop = 0; return; }
  if (/^y\d+$/.test(a)) { finYear = +a.slice(1); renderFinance(); el('fList').scrollTop = 0; return; }
  if (a === 'borrow') { if (G.loan >= LOAN_MAX) toast('The bank will not lend you more'); else { G.loan += LOAN_STEP; G.money += LOAN_STEP; } }
  else if (a === 'repay') { if (G.loan < LOAN_STEP) toast('No loan to repay'); else if (G.money < LOAN_STEP) toast('Not enough money'); else { G.loan -= LOAN_STEP; G.money -= LOAN_STEP; } }
  else if (a === 'repayAll') { if (G.money < G.loan) toast('Not enough money to repay it all'); else { G.money -= G.loan; G.loan = 0; } }
  updateTop(); renderFinance();
}
// Android back button: close the page
const finBack = window.onAndroidBack;
window.onAndroidBack = () => {
  if (!el('pg').classList.contains('hide')) { pageBack(); return true; }
  if (!el('fin').classList.contains('hide')) { closeFinance(); return true; }
  if (!el('vehs').classList.contains('hide')) { closeVehs(); return true; }
  return finBack();
};

// ===================== 📋 Your vehicles: a page with one tab for each kind =====================
const VEH_KINDS = [
  { i: '📋', n: 'All', all: true },
  { i: '🏛️', n: 'History', hist: true },
  { i: '🚂', n: 'Trains', of: v => v.type === 'tag' },
  { i: '🚝', n: 'Maglev', mag: true },
  { i: '🚇', n: 'Metro', metro: true },
  { i: '🚋', n: 'Trams', of: v => v.type === 'sparv' },
  { i: '🚌', n: 'Buses', of: v => v.type === 'buss' },
  { i: '🚚', n: 'Trucks', of: v => v.type === 'lastbil' || v.type === 'langtradare' },
  { i: '🚢', n: 'Ships', line: true, of: l => (LINE[l.kind] || {}).i === '🚢' },
  { i: '✈️', n: 'Planes', line: true, of: l => (LINE[l.kind] || {}).i !== '🚢' },
];
let vehTab = -1, vehSort = 'best';
// a small picture of the vehicle itself (the loco of a train) in front of its name, the emoji if none can be drawn
function vehIcon(r) {
  let p = null;
  try {
    const v = r.v;
    if (v) p = v.type === 'tag' ? trainPicUrl(modelOf(v), 0, v.cargo) : v.type === 'buss' ? busPicUrl(busOf(v), VT.buss.col) : v.type === 'sparv' ? tramPicUrl(tramOf(v)) : truckPicUrl(v.type, v.cargo, VT[v.type].col, cabOf(v));
    else if (r.l) p = r.l.kind === 'ship' ? shipPicUrl(lineModelKey(r.l)) : planePicUrl(r.l.kind, lineModelKey(r.l));
    else if (r.u) p = { u: metroPicUrl(r.u.model) };
    else if (r.m) p = magPicUrl();
  } catch (e) { p = null; }
  return p && p.u ? `<img src="${p.u}" alt="" class="vicon">` : r.i;
}
function vehRows(k) {
  const K = VEH_KINDS[k];
  if (K.hist) return [];
  if (K.all) return VEH_KINDS.flatMap((Q, j) => Q.all || Q.hist ? [] : vehRows(j));
  if (K.metro) return (G.metro ? G.metro.tr : []).map(q => ({ u: q, i: '🚇', n: q.name, c: 'pass', now: q.profitThis, last: q.profitLast, all: profitTotal(q), st: metroStatus(q), fix: metroSvcDue(q) ? { cls: 'neg', t: t('🔧 Needs a repair') } : null }));
  if (K.mag) return (G.mag ? G.mag.tr : []).map(t => ({ m: t, i: '🚝', n: t.name, c: 'pass', now: t.profitThis, last: t.profitLast || 0, all: (t.profitAll || 0) + t.profitThis, st: t.status || '', fix: null }));
  if (K.line) return (typeof lines === 'function' ? lines() : []).filter(K.of).map(l => ({ l, i: (LINE[l.kind] || {}).i || '✈️', n: l.name, c: l.cargo, now: l.profitThis, last: l.profitLast || 0, all: profitTotal(l), st: '', fix: null }));
  return G.vehicles.filter(v => !v.own && K.of(v)).map(v => ({ v, i: VT[v.type].i, n: v.name, c: v.cargo, now: v.profitThis, last: v.profitLast || 0, all: profitTotal(v), st: v.status || '', fix: repairInfo(v) }));
}
function openVehicleList() {
  if (!G) return;
  finSpeed = speed || finSpeed; speed = 0; closePanel(); endPick();
  if (vehTab < 0 || (!(VEH_KINDS[vehTab] || {}).hist && !vehRows(vehTab).length)) { const k = VEH_KINDS.findIndex((K, i) => vehRows(i).length); vehTab = k < 0 ? 0 : k; }
  renderVehs(); el('vehs').classList.remove('hide');
}
function closeVehs() { el('vehs').classList.add('hide'); speed = finSpeed || 1; updateTop(); }
el('vBack').onclick = closeVehs;
$('#vehBtn').onclick = openVehicleList;
function renderVehs() {
  el('vTabs').innerHTML = VEH_KINDS.map((K, i) => `<button class="${i === vehTab ? 'on' : ''}" data-t="${i}"><b>${K.i}</b><small>${K.n} (${K.hist ? Object.keys(G.fleetHist || {}).length : vehRows(i).length})</small></button>`).join('');
  el('vTabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { vehTab = +b.dataset.t; renderVehs(); });
  const K = VEH_KINDS[vehTab], R = vehRows(vehTab);
  if (K.hist && typeof historyHtml === 'function') { el('vList').innerHTML = historyHtml(); return; }
  if (vehSort === 'fix' && K.line) vehSort = 'best';
  R.sort((a, b) => vehSort === 'best' ? b.now - a.now : vehSort === 'worst' ? a.now - b.now : (a.fix ? a.fix.left : 99) - (b.fix ? b.fix.left : 99));
  const sum = R.reduce((a, r) => a + r.now, 0), sumA = R.reduce((a, r) => a + r.all, 0), losing = R.filter(r => r.now < 0 && r.last < 0).length;
  const due = R.filter(r => r.fix && r.fix.left >= 0 && r.fix.left < 1).length;
  let h = `<div class="box"><h4>${K.i} ${K.n}: ${R.length}</h4><p>Profit this year ${money(sum)} · in total ${money(sumA)}</p>
    ${losing ? `<p class="mut" style="margin-top:4px">⚠️ ${losing} lost money both this year and last year.</p>` : ''}
    ${due ? `<p class="neg" style="margin-top:4px">🔧 ${due} need${due === 1 ? 's' : ''} a repair within a year.</p>` : ''}</div>`;
  if (R.length > 1) h += `<div style="display:flex;gap:6px"><button data-f="best" class="${vehSort === 'best' ? 'on' : ''}" style="flex:1">⬆️ Best</button><button data-f="worst" class="${vehSort === 'worst' ? 'on' : ''}" style="flex:1">⬇️ Worst</button>${K.line ? '' : `<button data-f="fix" class="${vehSort === 'fix' ? 'on' : ''}" style="flex:1">🔧 Repair</button>`}</div>`;
  if (!R.length) h += `<div class="box"><p class="mut">${K.all ? 'No vehicles yet.' : K.mag ? 'No maglev trains yet. Build 🧲 guideway and 🚝 stations under Trains → 🧲 Maglev, and buy a train at a station.' : K.line ? `No ${K.n.toLowerCase()} yet. Build ${K.i === '🚢' ? 'a harbour' : 'an airport'} under Ports and buy one there.` : `No ${K.n.toLowerCase()} yet. Build a depot, two stations or stops, and buy one at the depot.`}</p></div>`;
  h += R.map(r => `<button class="finrow" data-f="${r.v ? 'v' + r.v.id : r.m ? 'm' + r.m.id : r.u ? 'u' + r.u.id : 'l' + r.l.id}"><span>${vehIcon(r)} ${esc(r.n)} ${CARGO[r.c] ? CARGO[r.c].i : ''}${r.fix ? `<br><small class="${r.fix.cls}">${r.fix.t}</small>` : ''}${r.st && !/repair|workshop/i.test(r.st) ? `<br><small class="mut">${esc(r.st)}</small>` : ''}</span><span style="text-align:right">${money(r.now)}<br><small class="mut">total ${fmt(r.all)}</small></span></button>`).join('');
  const L = el('vList'); L.innerHTML = h;
  L.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
    const a = b.dataset.f;
    if (a === 'best' || a === 'worst' || a === 'fix') { vehSort = a; renderVehs(); return; }
    if (a[0] === 'v') { const v = vById(+a.slice(1)); if (v) { closeVehs(); centerOn(Math.floor(v.px), Math.floor(v.py)); openVehicle(v); } return; }
    if (a[0] === 'u') { const q = metroTr(+a.slice(1)); if (q) { closeVehs(); const s = metroDep(metroLn(q.ln).dep); centerOn(s.x, s.y); openMetroTrain(q); } return; }
    if (a[0] === 'm') { const t = magTrById(+a.slice(1)); if (t) { closeVehs(); const s = magStById(t.at) || magStById(trOrders(t)[0]); if (s) centerOn(s.x, s.y); openMagTrain(t); } return; }
    const l = lines().find(x => x.id === +a.slice(1)); if (l && typeof openLine === 'function') { closeVehs(); openLine(l); }
  });
}
