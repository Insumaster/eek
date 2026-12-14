'use strict';
// ===================== 📊 what each kind of goods earns, and 📜 contracts =====================

// ---------- 📊 money earned per kind of goods (this year in G.yr.pay, earlier years in G.finHist) ----------
function goodsPay(c, pay) { const Y = yrData(); Y.pay = Y.pay || {}; Y.pay[c] = (Y.pay[c] || 0) + pay; }
const gsYearRec = yearRec;
yearRec = function (y) { const r = gsYearRec(y), P = yrData().pay || {}; r.pay = {}; for (const c in P) r.pay[c] = Math.round(P[c]); return r; };
function openGoodsStats() { // a page of its own (it opens from the head office page)
  openPage('📊 Goods', () => {
    const Y = yrData(), last = (G.finHist || [])[(G.finHist || []).length - 1] || {}, P = Y.pay || {}, D = Y.del || {}, LP = last.pay || {}, LD = last.del || {};
    const cs = Object.keys(CARGO).filter(c => P[c] || D[c] || LP[c] || LD[c]).sort((a, b) => (P[b] || 0) - (P[a] || 0) || (LP[b] || 0) - (LP[a] || 0));
    const tot = cs.reduce((s, c) => s + (P[c] || 0), 0), top = Math.max(1, ...cs.map(c => P[c] || 0));
    const unit = c => c === 'pass' ? 'people' : 't';
    return {
      html: `
      <div class="row muted">What each kind of goods (and passengers) has earned this year, and last year.</div>
      ${cs.length ? `<table class="fintab"><tr><th></th><th>This year</th><th>Last year</th></tr>${cs.map(c => `<tr><td>${CARGO[c].i} ${CARGO[c].n}<div style="height:4px;background:#2a6aa8;width:${Math.round((P[c] || 0) / top * 100)}%;border-radius:2px"></div></td>
        <td><b class="pos">${fmt(P[c] || 0)}</b><br><small class="muted">${Math.round(D[c] || 0).toLocaleString('en-US')} ${unit(c)}</small></td>
        <td>${fmt(LP[c] || 0)}<br><small class="muted">${Math.round(LD[c] || 0).toLocaleString('en-US')} ${unit(c)}</small></td></tr>`).join('')}
        <tr><td><b>All</b></td><td><b class="pos">${fmt(tot)}</b></td><td>${fmt(cs.reduce((s, c) => s + (LP[c] || 0), 0))}</td></tr></table>`
        : '<div class="row muted">Nothing delivered yet this year.</div>'}
      ${typeof WCLASS === 'object' ? `<div class="row"><b>By wagon type this year</b></div><table class="fintab">${Object.values(WCLASS).map(W => [W, W.cargos.reduce((s, c) => s + (P[c] || 0), 0)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([W, n]) => `<tr><td>${W.i} ${W.n}</td><td>${fmt(n)}</td></tr>`).join('') || '<tr><td class="muted">None yet</td></tr>'}</table>` : ''}`,
      h: {},
    };
  });
}

// ---------- 📜 contracts: a town or an industry wants an amount of goods within a time, for a bonus ----------
const CT_MAX_ON = 3, CT_OFFERS = 3, CONTRACTS_ON = false; // 📜 contracts are switched off for now
const contracts = () => G.contracts || (G.contracts = []);
const ctOk = (x, y) => !G.land || owned(idx(x, y));
function ctTargets() {
  const prod = new Set(G.inds.filter(d => IND[d.type] && IND[d.type].prod && ctOk(d.x, d.y)).map(d => IND[d.type].prod)), out = [];
  for (const d of G.inds) { const D = IND[d.type]; if (!D || D.hub || !D.acc || !ctOk(d.x, d.y)) continue; for (const c of D.acc) if (c !== 'pass' && prod.has(c)) out.push({ k: 'i', id: d.id, c, name: d.name }); }
  G.towns.forEach((t, k) => { if (!ctOk(t.x, t.y)) return; for (const c in TOWN_TAKES) if (prod.has(c)) out.push({ k: 't', id: k, c, name: t.name }); });
  return out;
}
function ctOffer() {
  const T = ctTargets().filter(t => !contracts().some(q => q.state !== 'done' && q.state !== 'fail' && q.k === t.k && q.tid === t.id && q.c === t.c));
  if (!T.length) return;
  const t = T[Math.floor(Math.random() * T.length)], amt = 50 * Math.round((150 + Math.random() * 450) / 50), days = 30 * Math.round((300 + Math.random() * 420) / 30);
  contracts().push({ id: G.nextId++, c: t.c, k: t.k, tid: t.id, name: t.name, amt, got: 0, days, reward: Math.round(amt * CARGO[t.c].rate * 30 / 1000) * 1000, state: 'offer', end: G.day + 60 });
}
let ctDay = -1;
const ctTick = tick;
tick = function (dt) {
  ctTick(dt);
  if (!G || Math.floor(G.day) === ctDay) return; ctDay = Math.floor(G.day);
  const A = contracts();
  for (const q of A) {
    if (q.state === 'offer' && G.day > q.end) q.state = 'gone';
    if (q.state === 'on' && G.day > q.end) { q.state = 'fail'; toast(`📜 The contract with ${esc(q.name)} ran out – ${Math.floor(q.got)} of ${q.amt} ${CARGO[q.c].n.toLowerCase()} delivered`, 4000); }
  }
  G.contracts = A.filter(q => q.state !== 'gone').slice(-20);
  if (CONTRACTS_ON && G.stations.some(s => !s.own) && contracts().filter(q => q.state === 'offer').length < CT_OFFERS && ctDay % 20 === 0) ctOffer();
};
const ctArrive = arrive;
arrive = function (v, st) {
  const Y0 = yrData(), before = Object.assign({}, Y0.del), pay0 = G.incomeYear, c0 = v.cargo;
  const r = ctArrive(v, st);
  if (v.own) return r;
  const Y = yrData(); if (Y !== Y0) return r;
  const got = Object.keys(Y.del).filter(c => (Y.del[c] || 0) > (before[c] || 0));
  if (got.length === 1) goodsPay(got[0], G.incomeYear - pay0); // the money of this stop goes to the goods delivered
  else if (got.length > 1) { const n = got.reduce((s, c) => s + Y.del[c] - (before[c] || 0), 0); for (const c of got) goodsPay(c, (G.incomeYear - pay0) * (Y.del[c] - (before[c] || 0)) / n); }
  for (const c of got) {
    const amt = Y.del[c] - (before[c] || 0);
    for (const q of contracts()) {
      if (q.state !== 'on' || q.c !== c || !(q.k === 'i' ? st.inds.includes(q.tid) : st.towns.includes(q.tid))) continue;
      q.got += amt;
      if (q.got >= q.amt) { q.state = 'done'; q.doneDay = G.day; G.money += q.reward; G.incomeYear += q.reward; goodsPay(c, q.reward); fx(st.x, st.y, '+' + fmt(q.reward), '#ffe27a'); toast(`📜🎉 Contract done: ${esc(q.name)} pays a bonus of ${fmt(q.reward)}!`, 4500); }
    }
  }
  return r;
};
const ctPlace = q => q.k === 'i' ? G.inds[q.tid] : G.towns[q.tid];
const ctHasStation = q => G.stations.some(s => !s.own && (q.k === 'i' ? s.inds.includes(q.tid) : s.towns.includes(q.tid)) && stationFor(s, q.c));
const ctDate = d => { const y = baseYear() + Math.floor(d / 360), m = Math.floor((d % 360) / 30); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m] + ' ' + y; };
function openContracts() {
  openPanel(() => {
    const A = contracts(), on = A.filter(q => q.state === 'on'), offers = A.filter(q => q.state === 'offer'), old = A.filter(q => q.state === 'done' || q.state === 'fail').slice(-6).reverse();
    const what = q => `${CARGO[q.c].i} <b>${q.amt} ${CARGO[q.c].n.toLowerCase()}</b> to ${q.k === 'i' ? '🏭' : '🏘️'} ${esc(q.name)}`;
    const where = q => { const p = ctPlace(q), hq = G.prop, far = p && hq ? Math.round(Math.hypot(p.x - hq.x, p.y - hq.y)) : null, has = ctHasStation(q);
      return `<div class="row muted" style="font-size:12px">${has ? '✅ You have a station there' : '❌ No station of yours there yet'}${far != null ? ` · ${far} tiles from your head office` : ''} <button class="chip" data-a="show" data-v="${q.id}">📍 Show</button></div>`; };
    return {
      html: `<h3>📜 Contracts</h3>
      <div class="row muted">Deliver the goods to a station near the town or industry before the time runs out, and you get a bonus on top of the usual pay. At most ${CT_MAX_ON} at a time.</div>
      <div class="row"><b>Your contracts</b></div>
      ${on.map(q => `<div class="box"><div class="row">${what(q)}</div>${where(q)}<div class="row" style="height:8px;background:#333;border-radius:4px"><div style="height:8px;width:${Math.min(100, Math.round(q.got / q.amt * 100))}%;background:#4ed23e;border-radius:4px"></div></div>
        <div class="row muted">${Math.floor(q.got)} of ${q.amt} · by ${ctDate(q.end)} · bonus <b class="pos">${fmt(q.reward)}</b></div></div>`).join('') || '<div class="row muted">None yet – take one of the offers.</div>'}
      <div class="row"><b>Offers</b></div>
      ${offers.map(q => `<div class="box"><div class="row">${what(q)}</div>${where(q)}<div class="row muted">within ${Math.round(q.days / 30)} months · bonus <b class="pos">${fmt(q.reward)}</b> · offer open until ${ctDate(q.end)}</div>
        <div class="row"><button class="chip on" data-a="take" data-v="${q.id}" ${on.length >= CT_MAX_ON ? 'disabled style="opacity:.5"' : ''}>✍️ Sign</button> <button class="chip" data-a="no" data-v="${q.id}">✖ No thanks</button></div></div>`).join('') || '<div class="row muted">No offers right now – new ones come every few weeks.</div>'}
      ${old.length ? `<div class="row"><b>Earlier</b></div>${old.map(q => `<div class="row muted">${q.state === 'done' ? '✅' : '❌'} ${what(q)}${q.state === 'done' ? ' · ' + fmt(q.reward) : ''}</div>`).join('')}` : ''}`,
      h: {
        take: id => { const q = A.find(x => x.id === +id); if (!q || on.length >= CT_MAX_ON) return; q.state = 'on'; q.end = G.day + q.days; q.got = 0; toast(`📜 Signed: ${q.amt} ${CARGO[q.c].n.toLowerCase()} to ${esc(q.name)}`, 3000); },
        show: id => { const q = A.find(x => x.id === +id), p = q && ctPlace(q); if (!p) return; closePanel(); centerOn(p.x + 0.5, p.y + 0.5); },
        no: id => { const q = A.find(x => x.id === +id); if (q) q.state = 'gone'; G.contracts = A.filter(x => x.state !== 'gone'); },
      },
    };
  }, true);
}

// ---------- 📦 goods piling up at a station, and 🏭 goods nobody picks up ----------
function pileBuy(id) { const v = vById(+id); if (v) buyAnother(v); }
const pileMonthly = monthly;
monthly = function () {
  const r = pileMonthly();
  if (typeof tipsOn === 'function' && !tipsOn()) return r; // tips are turned off
  const told = G.pileTold || (G.pileTold = {});
  for (const s of G.stations) {
    if (s.own) continue;
    for (const c in s.cargo) {
      if (s.cargo[c] < (typeof cargoCap === 'function' ? cargoCap(s) : 600) * 0.75 || !s.want.has(c)) continue;
      const key = s.id + ':' + c; if (told[key] && G.day - told[key] < 120) continue;
      const v = G.vehicles.find(q => !q.own && q.orders.includes(s.id) && (q.cargo === c || (q.mix && q.mix.includes(c)) || (typeof wcSame === 'function' && c !== 'pass' && q.cargo !== 'pass' && wcSame(q.cargo, c))));
      if (!v) continue;
      told[key] = G.day;
      toast(`${CARGO[c].i} ${c === 'pass' ? 'Passengers crowd' : esc(CARGO[c].n) + ' piles up'} at ${esc(s.name)} (${Math.round(stWaiting(s, c))}) – more vehicles would carry it <button class="chip on" style="pointer-events:auto" onclick="pileBuy(${v.id})">➕ Buy another ${esc(VT[v.type].n.toLowerCase())}</button>`, 7000);
      return r; // one at a time
    }
  }
  for (const d of G.inds) {
    const D = IND[d.type]; if (!D || !D.prod || !D.acc.length || d.lProd < 5 || d.lTrans > d.lProd * 0.1 || d._unusedTold) continue;
    if (G.land && !owned(idx(d.x, d.y))) continue;
    if (!G.stations.some(s => !s.own && s.inds.includes(d.id))) continue; // you deliver here (it makes something) but take nothing away
    d._unusedTold = true;
    toast(`🏭 ${esc(d.name)} makes ${prodsOf(D).map(c => CARGO[c].n.toLowerCase()).join(' and ')} that nobody picks up – a line from its station would earn more`, 6000);
    break;
  }
  return r;
};
function unusedNote(d) {
  const D = IND[d.type]; if (!D || !D.prod || d.lProd < 1 || d.lTrans > d.lProd * 0.1) return '';
  return `<div class="row neg">⚠️ ${prodsOf(D).map(c => CARGO[c].i + ' ' + CARGO[c].n).join(' and ')} waits here – no station with a vehicle for it picks it up. Build a station nearby and a line that carries it.</div>`;
}

// ---------- 🗨️ a name question waits until the newspaper (or another name question) is closed ----------
const nmQueueBase = askName;
askName = function (st, title, ideas) {
  const busy = () => { const p = document.getElementById('paperBox'), b = document.getElementById('nameBox'); return (p && !p.classList.contains('hide')) || (b && !b.classList.contains('hide')); };
  if (!busy()) return nmQueueBase(st, title, ideas);
  const t = setInterval(() => { if (!busy()) { clearInterval(t); nmQueueBase(st, title, ideas); } }, 400);
};
