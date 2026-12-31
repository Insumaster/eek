'use strict';
// ===================== 🛠️ The boat depot: buy boats and look after them, almost like the train depot =====================
// Tap the depot: choose freight or passengers, the boat, what it carries and the two harbours (in a list, or on the
// map where the ones it can reach are green). The page also lists the boats that belong to the depot. Boats go for
// their service by themselves, can wait for a full load, and can change route or cargo without being sold.
// The old island in separate maps (G.world) keeps its old pages.
const boatLand = () => !!(G && G.land && !G.world);
const boatRef = id => ({ m: hereMap(), id });
const boatHubs = people => G.inds.filter(o => o.type === (people ? 'hamnpass' : 'hamn') && owned(idx(o.x, o.y)));
const boatUnit = cargo => cargo === 'pass' ? t('seats') : 't';
// the boats that carry freight, or people (the lists of models and cargo follow the harbour that is open)
function boatModels(people) { hubNow = { type: people ? 'hamnpass' : 'hamn' }; return lineModelsNow('ship'); }
// why a boat cannot sail between two harbours, or '' when it can
function boatWhy(from, to, m, oneWay) {
  const big = !isSmallBoat(m), there = waterWay(from, to, big);
  if (there && (oneWay || waterWay(to, from, big))) return '';
  return there || (!oneWay && waterWay(to, from, big)) ? t('a one-way canal stops the way back') : t('no water all the way');
}
const boatDepotOf = L => { const y = L.home != null && G.inds[L.home]; if (y && y.type === 'varv') return y; const h = hubOf(L.a); return h ? yardFor(h, lineModelKey(L)) : null; };
const boatsOf = d => lines().filter(L => L.kind === 'ship' && boatDepotOf(L) === d);
const boatWaits = (h, c) => Math.floor((h && h.out && h.out[c]) || 0);

// ---------- choosing the two harbours on the map ----------
let boatPick = null; // { G, yard, model, people, a, done(a, b), from }
function boatPicking() { if (boatPick && (boatPick.G !== G || $('#banner').style.display === 'none')) boatPick = null; return !!boatPick; }
function startBoatPick(P) {
  if (tool !== 'info') selectTool('info'); endPick(); closePanel(); boatPick = Object.assign({ G, a: null }, P);
  $('#bannerOk').style.display = 'none'; $('#banner span').innerHTML = t('🚢 Tap the first harbour – where the boat loads'); $('#banner').style.display = 'flex';
  const L = boatHubs(P.people), z = L.length ? L.reduce((a, o) => [a[0] + o.x / L.length, a[1] + o.y / L.length], [0, 0]) : null; // all harbours in view
  if (z) { const p = L.map(o => iso(o.x, o.y)), w = Math.max(...p.map(q => q.x)) - Math.min(...p.map(q => q.x)) + 260, h = Math.max(...p.map(q => q.y)) - Math.min(...p.map(q => q.y)) + 260; cam.z = Math.max(0.12, Math.min(1, vw / w, vh * 0.7 / h)); centerOn(Math.round(z[0]), Math.round(z[1])); }
}
const boatPickWhy = (P, o) => P.a == null ? boatWhy(P.from, o, P.model, P.oneWay) : o.id === P.a ? '' : boatWhy(G.inds[P.a], o, P.model);
const boatTap = onTap;
onTap = function (sxp, syp) {
  if (!boatPicking()) return boatTap(sxp, syp);
  const P = boatPick, q = s2t(sxp, syp), near = Math.max(2, 34 / (cam.z * TW)); let best = null, bd = near;
  for (const o of boatHubs(P.people)) { const d = Math.max(Math.abs(q.x - o.x - 0.5), Math.abs(q.y - o.y - 0.5)); if (d < bd) { bd = d; best = o; } }
  if (!best) return toast(t('Tap a harbour with a green ring'));
  const why = boatPickWhy(P, best); if (why) return toast('⛔ ' + esc(best.name) + ': ' + why, 3500);
  if (P.a == null) { P.a = best.id; $('#banner span').innerHTML = t('🚢 From {a}. Now tap the second harbour', { a: '<b>' + esc(best.name) + '</b>' }); return; }
  if (best.id === P.a) { P.a = null; $('#banner span').innerHTML = t('🚢 Tap the first harbour – where the boat loads'); return; }
  boatPick = null; $('#banner').style.display = 'none'; P.done(P.a, best.id);
};
const boatBannerX = $('#bannerX').onclick;
$('#bannerX').onclick = function (e) { if (boatPicking()) { const P = boatPick; boatPick = null; $('#banner').style.display = 'none'; if (P.cancel) P.cancel(); return; } return boatBannerX && boatBannerX.call(this, e); };
function drawBoatPick() {
  const P = boatPick, u = 1 / Math.max(0.12, Math.min(1, cam.z)); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const blink = 0.65 + 0.35 * Math.sin(performance.now() / 220);
  for (const o of boatHubs(P.people)) {
    const on = o.id === P.a, why = on ? '' : boatPickWhy(P, o), p = iso(o.x + 1, o.y + 1), r = Math.max(44, 20 * u), col = on ? '#ffd84a' : why ? '#9aa0a8' : '#4ee07a';
    ctx.globalAlpha = on || why ? 1 : blink; ctx.strokeStyle = col; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r / 2, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    const txt = (on ? '✓ ' : why ? '⛔ ' : '') + trLabel(o.name), y = p.y - r / 2 - 14 * u; ctx.font = `bold ${12 * u}px Barlow,sans-serif`; const w = ctx.measureText(txt).width + 12 * u;
    ctx.fillStyle = 'rgba(10,16,24,.9)'; rrect(p.x - w / 2, y - 9 * u, w, 18 * u, 5 * u); ctx.fill(); ctx.fillStyle = col; ctx.fillText(txt, p.x, y + 0.5 * u);
  }
  ctx.restore();
}
const boatDepPush = pushLines;
pushLines = function (D, vis) { boatDepPush(D, vis); if (boatPicking()) D.push({ d: 2e9, fn: drawBoatPick }); };

// ---------- the depot's page ----------
function hubSelect(act, list, cur, why) {
  return `<select class="picksel" data-s="${act}" style="width:100%;margin-top:4px"><option value="">${t('Choose a harbour')}</option>${list.map(o => { const w = why(o); return `<option value="${o.id}" ${o.id === cur ? 'selected' : ''} ${w ? 'disabled' : ''}>${esc(o.name)}${w ? ' – ⛔ ' + w : ''}</option>`; }).join('')}</select>`;
}
// a big ship crawls through two-way canals
const slowNote = (way, big) => wayLen(way, big) > way.length * 1.15 ? `<div class="row muted">🐌 ${t('A big ship goes very slowly through ↔️ two-way canals. A small boat is faster here.')}</div>` : '';
const boatRow = L => `<button data-a="line" data-v="${L.id}"><span>${LINE.ship.i} ${esc(L.name)} ${CARGO[L.cargo].i}<br><small class="${boatTroubles(L).length ? 'neg' : 'muted'}">${boatTroubles(L)[0] || lineStatus(L)}</small></span><span class="${L.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(L.profitThis)}</span></button>`;
const openLineId = id => { const L = lines().find(l => l.id === +id); if (L) openLine(L); };
function openYard(d, start) {
  selSt = null;
  if (!boatLand()) return openOldYard(d);
  const b = Object.assign({ tab: 'buy', people: !boatHubs(false).length && boatHubs(true).length > 0, model: null, cargo: null, a: null, b: null, full: false }, start);
  openPanel(() => {
    if (!G.inds.includes(d) || d.type !== 'varv') return null;
    const mine = boatsOf(d); panelLive = b.tab === 'boats';
    const head = `<h3>🛠️ ${esc(d.name)}</h3>
      <div class="row grid"><button class="chip ${b.tab === 'buy' ? 'on' : ''}" data-a="tab" data-v="buy">🛒 ${t('Buy a boat')}</button><button class="chip ${b.tab === 'boats' ? 'on' : ''}" data-a="tab" data-v="boats">🚢 ${t('Boats ({n})', { n: mine.length })}</button></div>`;
    const tab = v => { b.tab = v; };
    if (b.tab === 'boats') return {
      html: head + `<div class="row muted">${t('The boats that belong here. They come by themselves for a service every {n} years.', { n: SVC_YEARS })}</div>
      <div class="list">${mine.map(boatRow).join('') || `<div class="row muted">${t('No boats yet.')}</div>`}</div>`,
      h: { tab, line: openLineId },
    };
    const models = boatModels(b.people); if (!models.includes(b.model)) b.model = models.filter(k => b.people || LINE_MODELS.ship[k].only === 'freight').pop() || models[models.length - 1];
    const m = b.model, M = LINE_MODELS.ship[m], hubs = boatHubs(b.people), big = !isSmallBoat(m);
    const whyA = o => boatWhy(d, o, m, true), whyB = o => o.id === b.a ? t('the boat loads here') : b.a == null ? '' : boatWhy(G.inds[b.a], o, m);
    if (b.a != null && (!hubs.includes(G.inds[b.a]) || whyA(G.inds[b.a]))) b.a = null;
    if (b.a == null && !b.asked) { const ok = hubs.filter(o => !whyA(o)); if (hubs.length === 2 && ok.length) b.a = ok[0].id; }
    if (b.b != null && (!hubs.includes(G.inds[b.b]) || whyB(G.inds[b.b]))) b.b = null;
    if (b.b == null && b.a != null && !b.asked) { const ok = hubs.filter(o => !whyB(o)); if (ok.length === 1) b.b = ok[0].id; }
    const A = b.a != null ? G.inds[b.a] : null, B = b.b != null ? G.inds[b.b] : null, cargos = b.people ? ['pass'] : shipCargos(m);
    if (!b.cset || !cargos.includes(b.cargo)) { b.cset = false; b.cargo = A ? cargos.slice().sort((p, q) => boatWaits(A, q) - boatWaits(A, p) || quayMakes(A, q).length - quayMakes(A, p).length)[0] : orElse(cargos.includes(b.cargo) ? b.cargo : null, cargos[0]); }
    const price = linePrice('ship', m), run = LINE.ship.run * M.run, way = A && B ? waterWay(A, B, big) : null, ok = way && G.money >= price, wait = A ? boatWaits(A, b.cargo) : 0;
    const days = way ? Math.max(0.5, Math.round(wayLen(way, big) / LINE_TPD[m] * 10) / 10) : 0, earn = way ? M.cap * Math.max(SHIP_MIN, way.length) * CARGO[b.cargo].rate * LINE.ship.pay * (M.pay || 1) : 0;
    return {
      html: head + `<div class="row grid"><button class="chip ${b.people ? '' : 'on'}" data-a="kind" data-v="">📦 ${t('Freight')}</button><button class="chip ${b.people ? 'on' : ''}" data-a="kind" data-v="1">🧍 ${t('Passengers')}</button></div>
      ${pickArrows('m', models, m, k => LINE.ship.i + ' ' + LINE_MODELS.ship[k].n)}
      ${linePic('ship', m)}
      <div class="row">${t('Capacity')}: <b>${M.cap} ${boatUnit(b.cargo)}</b> · ${t('Speed')}: <b>${t('{n} tiles a day', { n: LINE_TPD[m] })}</b></div>
      <div class="row">${t('Price')}: <b>${fmt(price)}</b> · ${t('Running cost')}: ${fmt(run)}/${t('yr')}</div>${vehInfo('ship', m)}
      ${b.people ? '' : `<div class="row"><b>${t('Cargo')}:</b> ${pickSelect('c', cargos, b.cargo, c => CARGO[c].i + ' ' + t(CARGO[c].n) + (A && boatWaits(A, c) ? ' (' + boatWaits(A, c) + ')' : ''))}</div>`}
      ${hubs.length < 2 ? `<div class="row neg">${b.people ? t('You need two ferry terminals 🛳️ first (Ports → Harbours).') : t('You need two freight harbours ⚓ first (Ports → Harbours).')}</div>` : `
      <div class="row"><b>${t('Loads at')}:</b>${hubSelect('a', hubs, b.a, whyA)}</div>
      <div class="row"><b>${t('Sails to')}:</b>${hubSelect('b', hubs.filter(o => o.id !== b.a), b.b, whyB)}</div>
      <button class="chip" data-a="map">🗺️ ${t('Choose the two harbours on the map')}</button>
      ${way ? `<div class="row">↔️ ${t('{n} tiles · {d} days each way', { n: way.length, d: days })}<br>💰 ${t('A full boat earns about {p} a trip', { p: fmt(Math.round(earn / 100) * 100) })}</div>` : ''}
      ${way ? slowNote(way, big) : ''}${way && !wait ? (b.cargo === 'pass' ? `<div class="row neg">⚠️ ${t('Nobody waits at {h} yet.', { h: esc(A.name) })}</div>` : quayEmpty(A, b.cargo) ? `<div class="row neg">${quayEmpty(A, b.cargo)}</div>` : `<div class="row acc">${t('🏭 {f} fills the harbour by itself once the boat is bought.', { f: esc(quayMakes(A, b.cargo)[0].name) })}</div>`) : ''}
      <button class="chip ${b.full ? 'on' : ''}" data-a="full">⏳ ${t('Wait for a full load')}</button>`}
      <button class="big" data-a="ok" ${ok ? '' : 'disabled style="opacity:.5"'}>${t('Buy {n} →', { n: M.n })}</button>
      <div class="row muted">🛠️ ${t('It is built here in {n} days and then sails to its harbour.', { n: YARD_DAYS(m) })}</div>`,
      h: {
        tab, kind: v => { b.people = !!v; b.a = b.b = null; b.cset = b.asked = false; b.model = null; }, m: v => { b.model = v; }, c: v => { b.cargo = v; b.cset = true; },
        a: v => { b.a = v === '' ? null : +v; b.asked = true; }, b: v => { b.b = v === '' ? null : +v; b.asked = true; }, full: () => { b.full = !b.full; },
        map: () => startBoatPick({ from: d, oneWay: true, model: m, people: b.people, done: (p, q) => openYard(d, Object.assign(b, { a: p, b: q, asked: true })), cancel: () => openYard(d, b) }),
        ok: () => { if (!ok) return; hubNow = A; const L = buyLine(A, boatRef(B.id), 'ship', b.cargo, m, d); if (L) { if (b.full) L.full = true; openLine(L); } },
      },
    };
  }, false);
}
function openOldYard(d) { // the old island in parts: boats are bought at a harbour as before
  openPanel(() => !G.inds.includes(d) ? null : { html: `<h3>🛠️ ${esc(d.name)}</h3><div class="list">${lines().filter(L => L.state === 'yard' && L.yard === d.id).map(boatRow).join('')}</div>`, h: { line: openLineId } }, true);
}

// ---------- a harbour's page: what waits, what came, its boats, and the way to the depot ----------
const boatHubPage = openHub;
openHub = function (d) {
  if (!boatLand() || IND[d.type].hub !== 'ship') return boatHubPage(d);
  selSt = null; hubNow = d; const people = d.type === 'hamnpass';
  openPanel(() => {
    if (!G.inds.includes(d) || !isHub(d)) return null;
    const mine = lines().filter(L => L.a.id === d.id || L.b.id === d.id), y = yardFor(d, 'motor');
    const list = o => Object.keys(o || {}).filter(c => o[c] >= 1).map(c => `${CARGO[c].i} ${Math.floor(o[c])}`).join(' · ') || `<span class="muted">${t('nothing')}</span>`;
    return {
      html: `<h3>${IND[d.type].i} ${esc(d.name)}</h3>
      <div class="row muted">${people ? t('People from the houses nearby come here, and more if a bus or tram stops next to it.') : t('Boats load and deliver within {n} tiles of the harbour, like a freight station. For places further away, use a train or truck to a station next to the harbour.', { n: QUAY_R })}</div>${people ? '' : quayHtml(d)}
      <div class="row"><b>${t('Waiting to leave')}:</b> ${list(d.out)}</div>
      ${people ? '' : `<div class="row"><b>${t('Arrived, waiting for a train or truck')}:</b> ${list(d.inbox)}</div>`}
      ${seaNote(d)}
      <div class="row"><b>🚢 ${t('Boats')}:</b></div>
      <div class="list">${mine.map(boatRow).join('') || `<div class="row muted">${t('No boats yet.')}</div>`}</div>
      ${y ? `<button class="big" data-a="buy">🛒 ${t('Buy a boat at {y} →', { y: esc(y.name) })}</button>` : `<div class="row neg">🛠️ ${t('Boats are bought at a boat depot. Build one by water that reaches this harbour (⚓ Ports → 🛠️ Boat Depot).')}</div>`}`,
      h: { line: openLineId, buy: () => openYard(y, { people, a: d.id, asked: false }) },
    };
  }, true);
};

// ---------- change route or cargo without selling ----------
// The change is made when the boat is next at a harbour: what is on board goes back on the quay, and it sails
// empty to its new first harbour (meanwhile L.b is the harbour it left and L.nextB the one it will sail to).
const boatEnd = L => L.nextB || L.b;
function boatChange(L, R) {
  const Q = L.newRoute || {}; L.newRoute = { a: R.a || Q.a || L.a, b: R.b || Q.b || boatEnd(L), cargo: R.cargo || Q.cargo || L.cargo };
  if (L.state === 'yard' && L.svcIn == null && L.t > L.ysail) { // it is still being built
    const N2 = L.newRoute, s = yardSailDays(G.inds[L.yard], hubOf(N2.a), lineModelKey(L)); L.t += s - L.ysail; L.tot = L.t; L.ysail = s;
    Object.assign(L, { a: N2.a, b: N2.b, cargo: N2.cargo }); delete L.newRoute; delete L.nextB;
  } else if (L.state === 'load') boatApply(L);
  else toast(t('🔀 {n} changes when it reaches the next harbour', { n: esc(L.name) }), 3000);
}
function boatApply(L) {
  const R = L.newRoute, at = L[L.at], here = hubOf(at), same = (p, q) => p.id === q.id && p.m === q.m; delete L.newRoute; if (!here) return;
  if (L.load > 0 && (R.cargo !== L.cargo || !same(R.a, L.a) || !same(R.b, boatEnd(L)))) { here.out = here.out || {}; here.out[L.cargo] = (here.out[L.cargo] || 0) + L.load; L.load = 0; }
  L.cargo = R.cargo; L.a = R.a; delete L.nextB;
  if (same(at, R.a)) { L.b = R.b; L.at = 'a'; } else if (same(at, R.b)) { L.b = R.b; L.at = 'b'; }
  else { L.b = at; L.nextB = R.b; L.at = 'b'; L.state = 'go'; L.t = L.tot = lineDays(L); return; }
  L.t = LINE.ship.wait;
}
const boatInUse = builtInUse;
builtInUse = function (d) { return boatInUse(d) || (d.type !== 'varv' && lines().some(L => [L.nextB, L.newRoute && L.newRoute.a, L.newRoute && L.newRoute.b].some(r => r && r.id === d.id && r.m === hereMap())) ? 'a line still uses it – sell the line first' : ''); };

// ---------- every day: service by itself, waiting for cargo ----------
const boatAuto = L => L.autoSvc !== false;
function boatHolds(L) { // 'full' = waits for a full load, 'none' = nothing to carry either way
  if (L.kind !== 'ship' || L.state !== 'load' || L.at !== 'a' || L.nextB) return '';
  const have = L.load + boatWaits(hubOf(L.a), L.cargo); if (have >= lineCap(L)) return '';
  return L.full ? 'full' : have < 1 && !boatWaits(hubOf(L.b), L.cargo) ? 'none' : '';
}
function boatDay(L, dt) {
  if (L.state !== 'load') return;
  if (L.nextB && L.at === 'a') { L.b = L.nextB; delete L.nextB; }
  if (L.newRoute) { boatApply(L); if (L.state !== 'load') return; }
  if (boatAuto(L) && svcDue(L) && !L.svcWant && !L.nextB && !(G.day - L.svcTry < 1) && !(L.broken > G.day)) {
    L.svcTry = G.day; const h = hubOf(L[L.at]);
    if (h && G.money >= svcCost(L) * 2 && yardFor(h, lineModelKey(L))) { startService(L, true); return; }
  }
  if (boatHolds(L)) L.t = Math.max(L.t, dt + 0.001);
  else if (L.at === 'b' && L.t <= 0 && L.load < 1 && !boatWaits(hubOf(L.b), L.cargo)) L.t = -LINE.ship.wait * 3 - 1; // nothing to take back: home for more
}
const boatDepTick = linesTick;
linesTick = function (dt) {
  if (boatLand()) for (const L of lines()) if (L.kind === 'ship') try { boatDay(L, dt); } catch (e) { gameError(e, L.name); }
  return boatDepTick(dt);
};
const boatDepStatus = lineStatus;
lineStatus = function (L) {
  if (!boatLand() || L.kind !== 'ship' || lineNoWay(L) || L.broken > G.day) return boatDepStatus(L);
  const h = boatHolds(L), q = h && hubOf(L.a), c = h && t(CARGO[L.cargo].n).toLowerCase();
  if (h === 'full') return t('Waiting for a full load at {h} – {a}/{b}', { h: esc(q.name), a: Math.floor(L.load), b: lineCap(L) });
  if (h === 'none') return t('Waiting for {c} at {h}', { c, h: esc(q.name) });
  return boatDepStatus(L);
};
// what is wrong with a boat, in plain words (the first is the most important)
function boatTroubles(L) {
  const out = []; if (!boatLand() || L.kind !== 'ship') return out;
  if (lineNoWay(L)) out.push(t('⚠️ No water all the way between the harbours. Dig a ⛏️ canal or change the route.'));
  const a = hubOf(L.a), b = hubOf(L.b), c = t(CARGO[L.cargo].n).toLowerCase(); if (!a || !b) return out;
  if (L.broken > G.day) out.push(t('💨 Broken down'));
  if (boatHolds(L) && boatWaits(a, L.cargo) < 1 && !L.load) out.push(L.cargo === 'pass' ? t('⚠️ Nobody waits at {h}. Let a bus stop next to the terminal.', { h: esc(a.name) }) : quayEmpty(a, L.cargo));
  if (L.state !== 'yard' && svcDue(L)) {
    if (!yardFor(a, lineModelKey(L))) out.push(t('⚠️ It needs a service, but no 🛠️ boat depot can be reached.'));
    else if (boatAuto(L) && G.money < svcCost(L) * 2) out.push(t('⚠️ It needs a service, but there is too little money.'));
  }
  if (L.cargo !== 'pass') for (const h of [b, a]) { const n = Math.floor((h.inbox && h.inbox[L.cargo]) || 0); if (n >= 100) { out.push(t('⚠️ {n} t of {c} is left at {h}. A train or truck must take it on from there.', { n, c, h: esc(h.name) })); break; } }
  return out.filter(Boolean);
}

// ---------- the boat's page ----------
const boatLinePage = openLine;
openLine = function (L) {
  if (!boatLand() || L.kind !== 'ship') return boatLinePage(L);
  let cg = false, sure = 0;
  openPanel(() => {
    if (!lines().includes(L)) return null;
    const R = L.newRoute, a = hubOf(R ? R.a : L.a), b = hubOf(R ? R.b : boatEnd(L)), m = lineModelKey(L), M = lineModel(L), way = a && b ? waterWay(a, b, shipBig(L)) : null, people = a ? a.type === 'hamnpass' : L.cargo === 'pass', y = boatDepotOf(L), cargo = R ? R.cargo : L.cargo;
    const days = way ? Math.max(0.5, Math.round(wayLen(way, shipBig(L)) / lineSpeed(L) * 10) / 10) : 0, asking = Date.now() - sure < 4000;
    return {
      html: `<h3>${LINE.ship.i} ${esc(L.name)}</h3>${linePic('ship', m)}
      <div class="row"><b>${esc(a ? a.name : '?')} ⇄ ${esc(b ? b.name : '?')}</b>${way ? `<br>${t('{n} tiles · {d} days each way', { n: way.length, d: days })}` : ''}${R ? `<br><span class="muted">🔀 ${t('Changes at the next harbour')}</span>` : ''}</div>
      ${way ? slowNote(way, shipBig(L)) : ''}<div class="row"><b>${t('Cargo')}:</b> ${CARGO[cargo].i} ${t(CARGO[cargo].n)} · ${t('up to {n}', { n: lineCap(L) })}</div>
      <div class="row"><b>${t('Status')}:</b> ${lineStatus(L)}</div>${lineAboard(L)}
      ${boatTroubles(L).map(s => `<div class="row neg">${s}</div>`).join('')}
      <div class="row">${t('Profit this year')}: <b class="${L.profitThis >= 0 ? 'pos' : 'neg'}">${fmt(L.profitThis)}</b> · ${t('last year')}: <b class="${L.profitLast >= 0 ? 'pos' : 'neg'}">${fmt(L.profitLast)}</b></div>
      <div class="row muted">${M.n} · ${t('Running cost')}: ${fmt(Math.round(lineRun(L)))}/${t('yr')}</div>
      ${oldNote(M.to, L)}
      <div class="row grid"><button class="chip" data-a="route">🔀 ${t('Change route')}</button>${people ? '' : `<button class="chip ${cg ? 'on' : ''}" data-a="cg">📦 ${t('Change cargo')}</button>`}
      <button class="chip ${L.full ? 'on' : ''}" data-a="full">⏳ ${t('Wait for a full load')}</button></div>
      ${cg ? `<div class="row grid">${FREIGHT.filter(c => c !== 'pass').map(c => `<button class="chip ${c === cargo ? 'on' : ''}" data-a="c" data-v="${c}">${CARGO[c].i} ${t(CARGO[c].n)}${a && boatWaits(a, c) ? ' (' + boatWaits(a, c) + ')' : ''}</button>`).join('')}</div>` : ''}
      <div class="row grid"><button class="chip ${boatAuto(L) ? 'on' : ''}" data-a="auto">🔁 ${boatAuto(L) ? t('Automatic service: on') : t('Automatic service: off')}</button>${svcBtn(L)}</div>
      <div class="row grid">${y ? `<button class="chip" data-a="yard">🛠️ ${esc(y.name)}</button><button class="chip" data-a="more">➕ ${t('Buy another')}</button>` : ''}${curYear() > M.to ? `<button class="chip on" data-a="repl">🔄 ${t('Replace')}</button>` : ''}<button class="chip ${asking ? 'on' : ''}" data-a="sell">${asking ? '⚠️ Sure? Tap to sell' : '💲 Sell (' + fmt(Math.round(L.value * 0.5)) + ')'}</button></div>`,
      h: {
        route: () => {
          const st = L.state === 'yard' ? (L.svcIn == null && L.t > L.ysail ? G.inds[L.yard] : hubOf(L[L.svcHub || 'a'])) : hubOf(L.state === 'go' ? L[L.at === 'a' ? 'b' : 'a'] : L[L.at]);
          if (!st) return; startBoatPick({ from: st, oneWay: st.type === 'varv', model: m, people, done: (p, q) => { boatChange(L, { a: boatRef(p), b: boatRef(q) }); openLine(L); }, cancel: () => openLine(L) });
        },
        cg: () => { cg = !cg; }, c: c => { cg = false; if (c !== cargo) boatChange(L, { cargo: c }); }, full: () => { L.full = !L.full; }, auto: () => { L.autoSvc = !boatAuto(L); },
        svc: () => askService(L), yard: () => openYard(y, { tab: 'boats' }), more: () => openYard(y, { people, model: m, cargo, cset: true, a: a && a.id, b: b && b.id, full: !!L.full }), repl: () => openReplaceLine(L),
        sell: () => { if (!asking) { sure = Date.now(); return; } G.money += Math.round(L.value * 0.5); const A = lines(), k = A.indexOf(L); if (k >= 0) A.splice(k, 1); toast(L.name + ' sold'); closePanel(); },
      },
    };
  }, true);
};
// a boat that is replaced gets a model for what its own harbour handles
const boatReplace = openReplaceLine;
openReplaceLine = function (L) { hubNow = L.kind === 'ship' ? hubOf(L.a) : null; return boatReplace(L); };

// ---------- undo: canals too, and not while a boat uses what would be taken away ----------
const boatSnap = takeUndoSnap;
takeUndoSnap = function () { const s = boatSnap(); s.canal = Object.assign({}, G.canal || {}); s.filled = Object.assign({}, G.filled || {}); return s; };
const boatBlocked = undoBlocked;
undoBlocked = function (s) {
  const lost = r => r && r.m === hereMap() && (!s.inds[r.id] || s.inds[r.id].type === 'gone');
  if (boatLand()) for (const L of lines()) if ([L.a, L.b, L.nextB, L.newRoute && L.newRoute.a, L.newRoute && L.newRoute.b].some(lost) || (L.state === 'yard' && !s.inds[L.yard])) return L.name + ' has a route to it';
  return boatBlocked(s);
};
const boatUndo = doUndo;
doUndo = function () { const s = undoSnap, ok = s && G && s.game === G && !undoBlocked(s); if (ok) { G.canal = s.canal; G.filled = s.filled; waterCache.clear(); } boatUndo(); waterCache.clear(); };
$('#undoBtn').onclick = doUndo;

// ---------- old saves: "… Boatyard" is now "… Boat Depot" ----------
const boatAfterLoad = afterLoad;
afterLoad = function () { const r = boatAfterLoad.apply(this, arguments); if (G && G.inds) for (const d of G.inds) if (d.type === 'varv') d.name = String(d.name).replace(/Boatyard(?= \d+$|$)/, 'Boat Depot'); return r; };
