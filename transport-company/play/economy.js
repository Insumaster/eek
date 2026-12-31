'use strict';
// ===================== 📈 inflation, 🏦 the bank when money runs out, 👴 old vehicles, 🔄 auto-renew, 📉 loss makers =====================

// ---------- 📈 inflation: prices and running costs rise a little faster than fares ----------
// Every new year costs go up 1.5–3 % and fares 1–2 %. G.infl keeps both indexes; the price lists are worked out from
// the prices of 1950 times the index, so a saved game gets its prices back when it is loaded.
const INFL_PRICES = [[COST, null], [VT, ['price', 'run', 'wagonPrice', 'wagonRun']], [LOCOS, ['price', 'run', 'carPrice', 'carRun']], [LINE, ['price', 'run']], [HOUSE_MOVE, ['cost']]];
const INFL_BASE = INFL_PRICES.map(([o, fs]) => { const b = {}; for (const k in o) { if (fs) { b[k] = {}; for (const f of fs) if (typeof o[k][f] === 'number') b[k][f] = o[k][f]; } else if (typeof o[k] === 'number') b[k] = o[k]; } return b; });
const FARE_BASE = Object.fromEntries(Object.keys(CARGO).map(c => [c, CARGO[c].rate]));
const inflNow = () => G.infl || (G.infl = { c: 1, f: 1 });
let inflSet = null;
function inflApply() {
  const I = inflNow(); inflSet = { G, c: I.c, f: I.f };
  INFL_PRICES.forEach(([o, fs], n) => { const B = INFL_BASE[n]; for (const k in B) { if (fs) { for (const f in B[k]) o[k][f] = Math.round(B[k][f] * I.c); } else o[k] = Math.round(B[k] * I.c); } });
  for (const c in FARE_BASE) if (CARGO[c]) CARGO[c].rate = FARE_BASE[c] * I.f;
}
function inflYear() { const I = inflNow(); I.c *= 1.015 + Math.random() * 0.015; I.f *= 1.01 + Math.random() * 0.01; inflApply(); }

// ---------- 👴 old vehicles cost more to run and break down more often ----------
const AGE_FROM = v => (v.kind || v.type === 'tag') ? 20 : 12; // trains, ships and planes last longer
const vAge = o => Math.max(0, (G.day - orElse(o.replaced, o.built, 0)) / 360);
const ageRunF = o => Math.min(3, 1 + 0.04 * Math.max(0, vAge(o) - AGE_FROM(o))); // +4 % a year after that, at most 3 times
const ageWear = dailyWear;
dailyWear = function () {
  ageWear();
  for (const v of G.vehicles) {
    const over = vAge(v) - AGE_FROM(v) - 3; if (over <= 0 || v.state === 'depot' || v.goDepot || v.fixUntil || v.broken > G.day) continue;
    if (Math.random() < Math.min(0.03, over / 2500)) {
      v.broken = G.day + 3; v.oldBreak = true; if (!v.own) fx(v.px - 0.5, v.py - 0.5, '💨', '#c8c8c8');
      if (!v.own && !v.ageNote) { v.ageNote = true; toast(`👴 ${esc(v.name)} is ${Math.floor(vAge(v))} years old – it breaks down more and costs more to run. Tap it and 🔄 Replace it`, 4500, [vehGo(v)]); }
    }
  }
};

// ---------- 🔄 auto-renew: vehicles older than a set age get the newest model ----------
const renewCfg = () => G.renew || (G.renew = { on: false, age: 20 });
function renewPick(v) {
  const opts = replaceOptions(v); if (!opts.length) return null;
  if (v.type === 'tag') return opts.filter(m => LOCOS[m].kind === locoOf(v).kind).pop() || opts.filter(m => LOCOS[m].kind !== 'electric').pop() || null;
  const newest = v.type === 'buss' ? newestBus(curYear()) : v.type === 'sparv' ? newestTram(curYear()) : newestCab(curYear());
  return opts.includes(newest) ? newest : opts[opts.length - 1];
}
function renewOne(v) {
  const pick = renewPick(v); if (!pick) return false;
  const price = replacePrice(v, pick), pay = Math.max(0, price - tradeIn(v)); if (G.money < pay + 50000) return false;
  spend(pay);
  if (v.type === 'tag') { v.model = pick; const L = LOCOS[pick]; v.wagons = L.flex ? Math.max(2, Math.min(maxWagonsOf(pick), v.wagons)) : L.set ? L.set : Math.max(1, Math.min(maxWagonsOf(pick), v.wagons)); v.trail = v.trail || []; }
  else if (v.type === 'buss') v.bus = pick; else if (v.type === 'sparv') v.tram = pick; else v.cab = pick;
  Object.assign(v, { value: price, replaced: G.day, lastFix: G.day, broken: 0, oldBreak: false, oldNote: false, wornNote: false, ageNote: false, status: '' });
  return true;
}
function renewMonth() {
  const R = renewCfg(); if (!R.on) return;
  const old = G.vehicles.filter(v => !v.own && vAge(v) >= R.age && !(v.type === 'tag' && needsWire({ type: 'tag', model: renewPick(v) || v.model }) && !needsWire(v))).sort((a, b) => vAge(b) - vAge(a));
  const done = []; for (const q of (G.metro ? G.metro.tr : []).filter(q => vAge(q) >= R.age)) { const m = metroNow().pop(); if (done.length < 3 && G.money >= metroSwapPrice(q, m) + 50000 && metroSwap(q, m)) done.push(q); }
  for (const v of old) { if (done.length >= 3) break; if (renewOne(v)) done.push(v); }
  if (done.length) { toast(t('🔄 Renewed: {n}', { n: done.map(v => esc(v.name)).join(', ') }), 3500); recalcWants(); }
}

// ---------- 🏦 when the money runs out ----------
// Below zero: a warning every month. After 3 months the bank lends you what you need (up to the most it lends).
// If it will lend no more and you are still below zero, you have 12 months to get back above zero – then the bank
// takes over the company and the game is over.
const BANK_WAIT = 3, BANK_FINAL = 12;
function bankMonth() {
  const B = G.bank || (G.bank = { neg: 0, final: null });
  if (G.money >= 0) { if (B.neg || B.final != null) { if (B.final != null) toast('🏦 Your cash is above zero again – the bank is happy', 3500); B.neg = 0; B.final = null; } return; }
  B.neg++;
  if (B.final != null) {
    B.final--;
    if (B.final <= 0) return gameOver();
    return toast(`🏦 Last warning: get your cash above zero within ${B.final} month${B.final === 1 ? '' : 's'}, or the bank takes over the company! Sell what loses money.`, 6000);
  }
  if (B.neg < BANK_WAIT) return toast(`⚠️ Your cash is below zero (${fmt(G.money)}). In ${BANK_WAIT - B.neg} month${BANK_WAIT - B.neg === 1 ? '' : 's'} the bank steps in.`, 5000);
  const room = LOAN_MAX - G.loan;
  if (room >= LOAN_STEP) {
    const need = Math.min(Math.floor(room / LOAN_STEP) * LOAN_STEP, Math.ceil((25000 - G.money) / LOAN_STEP) * LOAN_STEP);
    G.loan += need; G.money += need; B.neg = 0;
    toast(`🏦 The bank has lent you ${fmt(need)} because your cash was below zero. Your loan is now ${fmt(G.loan)}.`, 6000);
    if (typeof addNews === 'function') try { addNews('bank', `The bank props up ${G.company}`, `It lent the company ${fmt(need)} after three months without money.`); } catch (e) { }
  } else { B.final = BANK_FINAL; toast(`🏦 The bank will lend you no more. Get your cash above zero within ${BANK_FINAL} months, or it takes over the company!`, 7000); }
}
function gameOver() {
  G.over = { day: G.day }; speed = 0; save && save(true);
  showGameOver();
}
function showGameOver() {
  if (document.getElementById('overBox')) return;
  const yrs = Math.floor(G.day / 360), best = Math.max(0, ...(G.finHist || []).map(r => r.inc || 0));
  const d = document.createElement('div'); d.id = 'overBox';
  d.style = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;background:rgba(10,14,12,.92);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML = `<div class="box" style="max-width:420px;text-align:center;padding:18px"><h2>🏦 Game over</h2>
    <p>The bank has taken over <b>${esc(G.company)}</b> in ${baseYear() + yrs}.</p>
    <p class="mut">You ran the company for ${yrs} year${yrs === 1 ? '' : 's'} · ${G.vehicles.filter(v => !v.own).length} vehicles at the end · best year's income ${fmt(best)}</p>
    <button id="overNew" class="big" style="width:100%;margin-top:10px">🏠 Back to the title</button></div>`;
  document.body.appendChild(d);
  d.querySelector('#overNew').onclick = () => { d.remove(); toTitle(); };
}

// ---------- 💡 a tip when the company stops growing ----------
function growthMonth() {
  const n = G.vehicles.filter(v => !v.own).length + G.stations.filter(s => !s.own).length, W = G.grow || (G.grow = { n, day: G.day, tip: -9999 });
  if (n > W.n) { W.n = n; W.day = G.day; return; }
  if (G.day - W.day > 720 && G.money > 300000 && G.day - W.tip > 1800 && (typeof tipsOn !== 'function' || tipsOn())) {
    W.tip = G.day;
    toast(`💡 Your company has not grown for two years. Buy more land (🗺️ next to the money) or build trains and ships to reach further.`, 8000);
  }
}

// ---------- every day / month / year ----------
const econTick = tick;
tick = function (dt) {
  if (G && G.over) { speed = 0; showGameOver(); return; }
  if (!inflSet || inflSet.G !== G || inflSet.c !== inflNow().c) inflApply();
  const y0 = Math.floor(G.day / 360); econTick(dt); if (Math.floor(G.day / 360) !== y0) inflYear();
};
const econMonthly = monthly;
function renewTipMonth() {
  const R = renewCfg(); if (R.on || G.renewTip === 'off' || (typeof tipsOn === 'function' && !tipsOn()) || G.day - (G.renewTip || -9999) < 1080) return;
  const old = G.vehicles.filter(v => !v.own && vAge(v) >= R.age).length + lines().filter(L => vAge(L) >= R.age).length;
  if (old < 5) return;
  G.renewTip = G.day;
  toast(`👴 ${old} of your vehicles are ${R.age} years or older – they cost more to run and break down more. Turn on 🔄 Auto-renew to replace old ones by itself? <button class="chip on" style="pointer-events:auto" onclick="renewTipSet(true)">🔄 Turn on</button> <button class="chip" style="pointer-events:auto" onclick="renewTipSet(false)">No thanks</button><br><small>You can switch it on or off any time under 💰 Finances.</small>`, 12000);
}
function renewTipSet(on) { if (on) { renewCfg().on = true; toast('🔄 Auto-renew is on – up to 3 old vehicles a month are replaced. Switch it off under 💰 Finances.', 5000); } else { G.renewTip = 'off'; toast('OK – no more reminders. Auto-renew is under 💰 Finances.', 3500); } }
monthly = function () { const r = econMonthly(); try { bankMonth(); renewMonth(); growthMonth(); renewTipMonth(); } catch (e) { gameError(e, 'the bank'); } return r; };

// ---------- 💰 Finances: prices, auto-renew and the vehicles that lose money ----------
const econRender = renderFinance;
renderFinance = function () {
  econRender();
  if (finTab !== 0 || finYear) return;
  const I = inflNow(), R = renewCfg(), L = el('fList');
  const loss = G.vehicles.filter(v => !v.own && vAge(v) >= 1 && (v.profitLast || 0) < 0).sort((a, b) => (a.profitLast || 0) - (b.profitLast || 0));
  const h = `<div class="box"><h4>📉 Vehicles that lose money</h4>${loss.length ? `<p class="mut">These earned less than they cost to run last year. Change their route or sell them.</p>
    <table class="fintab">${loss.slice(0, 15).map(v => `<tr><td>${VT[v.type].i} ${esc(v.name)}<br><small class="mut">${Math.floor(vAge(v))} years old</small></td><td class="neg">${fmt(v.profitLast)}</td>
      <td style="white-space:nowrap"><button data-f="vopen:${v.id}">🔍 Route</button> <button data-f="vsell:${v.id}">💲 Sell</button></td></tr>`).join('')}</table>${loss.length > 15 ? `<p class="mut">and ${loss.length - 15} more</p>` : ''}`
      : '<p class="mut">None – every vehicle made a profit last year. 👍</p>'}</div>
    <div class="box"><h4>🔄 Auto-renew</h4><p>Vehicles older than <b>${R.age} years</b> are swapped for the newest model of their kind (3 a month, only when you have money to spare). Old vehicles cost more to run and break down more often.</p>
      <div style="display:flex;gap:8px"><button data-f="renew" style="flex:1;min-height:44px" class="${R.on ? 'on' : ''}">${R.on ? '✅ On – tap to turn off' : 'Off – tap to turn on'}</button><button data-f="renewAge" style="min-height:44px">${R.age} years ↻</button></div></div>
    <div class="box"><h4>📈 Prices</h4><p>Since ${baseYear()} prices and running costs have gone up <b>${Math.round((I.c - 1) * 100)}%</b> and fares <b>${Math.round((I.f - 1) * 100)}%</b> (about 2% and 1.5% a year).</p></div>`;
  L.insertAdjacentHTML('beforeend', h);
  L.querySelectorAll('[data-f^="vopen"],[data-f^="vsell"],[data-f="renew"],[data-f="renewAge"]').forEach(b => b.onclick = () => finAct(b.dataset.f));
};
const econAct = finAct;
finAct = function (a) {
  const [k, id] = a.split(':'), v = id ? vById(+id) : null;
  if (k === 'vopen' && v) { closeFinance(); selVeh = v.id; openVehicle(v); return; }
  if (k === 'vsell' && v) { sellVehicle(v); renderFinance(); updateTop(); return; }
  if (k === 'renew') { renewCfg().on = !renewCfg().on; renderFinance(); return; }
  if (k === 'renewAge') { const R = renewCfg(); R.age = R.age >= 30 ? 10 : R.age + 5; renderFinance(); return; }
  return econAct(a);
};
