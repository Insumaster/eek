'use strict';
// ===================== 📰 The newspaper =====================
// Every New Year a newspaper comes out with the news of the year that went: new vehicles you can buy now,
// the towns (new buildings, more people), the industries, your company's result and the rival. The paper
// changes with the times: an old broadsheet (1930–1959), a colour tabloid (1960–1994) and a news app
// (1995 on). Read it again under ☰ → 📰 Newspaper. The last 12 editions are kept.

SHARED_KEYS.push('news'); // one paper for the whole company, on every map
const POP_MILESTONES = [500, 1000, 2000, 3000, 5000, 8000];
const newsData = () => G.news || (G.news = { items: [], papers: [], best: null });
function addNews(kind, h, s, pic, w = 1) { const n = newsData(); n.items.push({ kind, h, s, pic, w }); if (n.items.length > 60) n.items.shift(); }
const eraOf = y => y < 1960 ? 'p30' : y < 1995 ? 'p60' : 'p90';
const PAPER = { p30: { n: 'The Island Courier', price: 'Price 5 cents' }, p60: { n: 'ISLAND DAILY', price: '50c' }, p90: { n: 'island·news', price: 'Free' } };

// ---------- collecting the news while the year goes on ----------
const newsPlaceCivic = placeCivic;
placeCivic = function (t, c) {
  const ok = newsPlaceCivic(t, c);
  if (ok) addNews('civic', `${t.name} opens a new ${CIVIC[c].n.toLowerCase()}`, `The town now has ${Object.keys(t.civic).length} town building${Object.keys(t.civic).length === 1 ? '' : 's'} and about ${fmtPop(townPop(t))} people.`, { k: 'civ', c }, 3 + CIVIC_ORDER.indexOf(c) * 0.2);
  return ok;
};
const fmtPop = n => Math.round(n).toLocaleString('en-US');
const newsMonthly = monthly;
monthly = function () {
  const rates = G.inds.map(d => d.rate);
  newsMonthly();
  G.inds.forEach((d, k) => { if (rates[k] !== undefined && d.rate !== rates[k]) addNews('ind', `${d.name} ${d.rate > rates[k] ? 'increases' : 'cuts'} production`, '', { k: 'ind', type: d.type }, 1.5); });
  for (const t of G.towns) {
    const p = townPop(t), m = POP_MILESTONES.filter(x => p >= x).pop() || 0;
    if (t.ms === undefined) { t.ms = m; continue; } // an old save: start from where the town is now
    if (m > t.ms) { t.ms = m; addNews('pop', `${t.name} passes ${fmtPop(m)} people`, `${t.name} is growing fast${G.stations.some(s => s.towns.includes(t.id) && !s.own) ? ' – your stops and stations bring people in' : ''}.`, { k: 'town', t: t.id }, 2 + m / 2000); }
  }
};

// ---------- the new edition on 1 January ----------
function modelNews(Y) {
  const out = [];
  for (const m in LOCOS) { const L = LOCOS[m]; if (L.from === Y) out.push({ w: 9, kind: 'model', h: `New ${L.n} reaches ${L.kmh} km/h`, s: `The new ${L.kind === 'hydrogen' ? 'hydrogen' : L.kind} ${L.set ? 'train set' : 'engine'} is for sale at your train depot from today${L.kind === 'electric' ? ' – it runs under ⚡ overhead wires' : ''}.`, pic: { k: 'train', m } }); else if (L.to === Y - 1) out.push({ brief: `The last ${L.n} engine has been built.` }); }
  for (const m in BUS_MODELS) { const B = BUS_MODELS[m]; if (B.from === Y) out.push({ w: 7, kind: 'model', h: `The ${B.n} rolls out`, s: `${B.seats} seats and ${B.kmh} km/h – buy it at your bus depot.`, pic: { k: 'bus', m } }); else if (B.to === Y - 1) out.push({ brief: `No more ${B.n} buses are made.` }); }
  for (const m in TRAM_MODELS) { const T = TRAM_MODELS[m]; if (T.from === Y) out.push({ w: 7.5, kind: 'model', h: `The ${T.n} tram is here`, s: `${T.seats} seats, ${T.kmh} km/h: ${T.note}. For sale at your tram depot.`, pic: { k: 'tram', m } }); else if (T.to === Y - 1) out.push({ brief: `The last ${T.n} tram has left the works.` }); }
  for (const c in TRUCK_CABS) { const C = TRUCK_CABS[c]; if (C.from === Y) out.push({ w: 6, kind: 'model', h: `Truck makers show the ${C.n} cab`, s: `New trucks and road trains get the ${C.n} cab from this year.`, pic: { k: 'truck', c } }); }
  for (const kind in LINE_MODELS) for (const m in LINE_MODELS[kind]) { const M = LINE_MODELS[kind][m]; if (M.from === Y) out.push({ w: 6, kind: 'model', h: `The ${M.n} ${kind === 'ship' ? 'sets sail' : 'takes off'}`, s: `${M.cap} ${kind === 'ship' ? 'tonnes' : 'seats'} – new ${kind === 'ship' ? 'ships for your harbours' : 'planes for your airports'}.`, pic: { k: 'emoji', e: kind === 'ship' ? '🚢' : '✈️' } }); }
  if (typeof MAG_FROM !== 'undefined' && MAG_FROM === Y) out.push({ w: 10, kind: 'model', h: 'The maglev age begins', s: 'Trains that float on magnets, at over 400 km/h, on a guideway of their own. Build it under Trains → 🧲 Maglev.', pic: { k: 'emoji', e: '🧲' } });
  return out;
}
function makeEdition() {
  const n = newsData(), Y = curYear(), res = (G.lastIncome || 0) - (G.lastCost || 0);
  const mine = G.vehicles.filter(v => !v.own).concat(G.mag ? G.mag.tr : [], G.metro ? G.metro.tr : []), stories = modelNews(Y), briefs = stories.filter(s => s.brief).map(s => s.brief);
  const main = stories.filter(s => !s.brief);
  const inds = [...new Set(n.items.filter(it => it.kind === 'ind').map(it => it.h + '.'))].slice(-2);
  for (const it of n.items) if (it.kind !== 'ind') main.push(it);
  n.items = [];
  // the company
  const first = !n.papers.length;
  if (first) main.push({ w: 12, kind: 'company', h: `${G.company} is born`, s: `${G.ceo && G.ceo.name ? G.ceo.name + ' starts a new' : 'A new'} transport company on the island. ${mine.length ? 'It already runs ' + mine.length + ' vehicle' + (mine.length === 1 ? '' : 's') + '.' : 'The first buses and trains are expected soon.'}`, pic: { k: 'logo' } });
  else if (n.papers.length >= 2 && n.best != null && res > n.best && res > 0) main.push({ w: 8, kind: 'company', h: `Record year for ${G.company}`, s: `A result of ${fmt(res)} – the best year the company has had.`, pic: { k: 'logo' } });
  if (res > 0) n.best = Math.max(orElse(n.best, res), res);
  const star = mine.filter(v => v.profitLast > 0).sort((a, b) => b.profitLast - a.profitLast)[0];
  if (star) briefs.push(`Star of the year: ${star.name} earned ${fmt(star.profitLast)}.`);
  const old = typeof isOldV === 'function' ? mine.filter(isOldV).length : 0;
  if (old) briefs.push(`${old} of the company's vehicles are old and break down now and then.`);
  const big = G.towns.slice().sort((a, b) => townPop(b) - townPop(a))[0];
  if (big) briefs.push(`The biggest town is ${big.name}, with about ${fmtPop(townPop(big))} people.`);
  briefs.push(...inds);
  let rival = null;
  if (G.rival) { const rv = G.vehicles.filter(v => v.own); rival = { name: G.rival.name, veh: rv.length, res: rv.reduce((a, v) => a + (v.profitLast || 0), 0) }; }
  main.sort((a, b) => b.w - a.w);
  const top = main[0] || { kind: 'company', h: `A quiet year for ${G.company}`, s: `The result: ${fmt(res)}.`, pic: { k: 'logo' } };
  const ed = { y: Y, no: n.papers.length + 1, top, side: main.slice(1, 5), brief: briefs.slice(0, 6), res: { res, inc: G.lastIncome || 0, cost: G.lastCost || 0, money: G.money, veh: mine.length }, rival };
  n.papers.push(ed); if (n.papers.length > 12) n.papers.shift();
  return ed;
}
const newsYearly = yearly;
yearly = function () {
  const r = newsYearly();
  try { makeEdition(); if (!newsData().off) setTimeout(() => openPaper(), 300); } catch (e) { if (typeof logError === 'function') logError('newspaper', e); }
  return r;
};

// ---------- pictures for the stories (made when the paper is shown, not saved) ----------
// a map sprite cut down to what is drawn on it, and made bigger
const trimCache = {};
function trimmed(key, c, S = 3) {
  if (trimCache[key]) return trimCache[key];
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return '';
  const w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas'); o.width = w * S; o.height = h * S;
  const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, x0, y0, w, h, 0, 0, w * S, h * S);
  return (trimCache[key] = o.toDataURL());
}
function newsPic(p) {
  try {
    if (!p) return '';
    if (p.k === 'train') return trainPicUrl(p.m, LOCOS[p.m].set ? 0 : 3, 'pass').u;
    if (p.k === 'bus') return busPicUrl(p.m, VT.buss.col).u;
    if (p.k === 'tram') return tramPicUrl(p.m).u;
    if (p.k === 'truck') return truckPicUrl('lastbil', 'varor', VT.lastbil.col, p.c).u;
    if (p.k === 'civ') return trimmed('civ' + p.c, sprite('civ_' + p.c, TW + 8, 150, 150 - TH / 2 - 4, g => civicDraw(g, p.c)).c);
    if (p.k === 'ind') return trimmed('ind' + p.type, indSprite(p.type).c, 2);
    if (p.k === 'town') { const t = G.towns[p.t], c = t && Object.values(t.civic).pop(); return c ? newsPic({ k: 'civ', c }) : ''; }
    if (p.k === 'logo') return typeof logoUrl === 'function' ? logoUrl(G.logo || 0, 4, G.company) : '';
  } catch (e) { return ''; }
  return '';
}
const picTag = (p, cls) => { if (p && p.k === 'emoji') return `<div class="nwEmoji ${cls}">${p.e}</div>`; const u = newsPic(p); return u ? `<img class="${cls}" src="${u}" alt="">` : ''; };

// ---------- the paper itself ----------
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dateLine = y => LANG !== 'en' ? new Date(y, 0, 1).toLocaleDateString(LANG, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${DAYS[new Date(y, 0, 1).getDay()]} 1 January ${y}`;
function paperHtml(ed) {
  const era = eraOf(ed.y), P = PAPER[era], up = s => era === 'p30' ? s.toUpperCase() : s;
  const story = (s, k) => `<div class="nwStory">${picTag(s.pic, 'nwPic')}<h4>${esc(up(s.h))}</h4>${s.s ? `<p>${esc(s.s)}</p>` : ''}</div>`;
  const R = ed.res, money = n => `<b class="${n >= 0 ? 'nwPos' : 'nwNeg'}">${fmt(n)}</b>`;
  const tag = era === 'p90' ? `<span class="nwLive">LIVE</span>` : '';
  return `<div class="paper ${era}">
    <div class="nwHead"><div class="nwName">${P.n}</div><div class="nwSub"><span>${dateLine(ed.y)}</span><span>${era === 'p90' ? 'News of ' + (ed.y - 1) : 'No. ' + (ed.no || 1)}</span><span>${P.price}</span></div></div>
    <div class="nwTop">${tag}${picTag(ed.top.pic, 'nwTopPic')}<h2>${esc(up(ed.top.h))}</h2>${ed.top.s ? `<p class="nwLead">${esc(ed.top.s)}</p>` : ''}</div>
    ${ed.side.length ? `<div class="nwCols">${ed.side.map(story).join('')}</div>` : ''}
    <div class="nwBox"><h4>${era === 'p30' ? 'BUSINESS' : era === 'p60' ? '💰 Money' : '📈 Business'}</h4>
      <div>${t('{c}: result {r} (income {i}, costs {k}). Cash {m}, vehicles: {v}.', { c: esc(G.company), r: money(R.res), i: fmt(R.inc), k: fmt(R.cost), m: money(R.money), v: R.veh })}</div>
      ${ed.rival ? `<div>${t('{c}: result {r}, vehicles: {v}.', { c: esc(ed.rival.name), r: money(ed.rival.res), v: ed.rival.veh })}</div>` : ''}</div>
    ${ed.brief.length ? `<div class="nwBrief"><h4>${era === 'p30' ? 'IN BRIEF' : 'In brief'}</h4><ul>${ed.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>` : ''}
  </div>`;
}
let paperAt = -1, paperSpeed = 1;
function openPaper(k) {
  const n = newsData(); if (!n.papers.length) return toast('📰 The first paper comes out on 1 January');
  if (el('paperBox').classList.contains('hide')) { paperSpeed = speed || paperSpeed; speed = 0; closePanel(); }
  paperAt = k == null ? n.papers.length - 1 : Math.max(0, Math.min(n.papers.length - 1, k));
  el('paperBody').innerHTML = paperHtml(n.papers[paperAt]);
  el('paperOld').disabled = paperAt === 0; el('paperNew').disabled = paperAt === n.papers.length - 1;
  el('paperEvery').checked = !n.off;
  el('paperBox').classList.remove('hide'); el('paperBody').scrollTop = 0; updateTop();
}
function closePaper() { el('paperBox').classList.add('hide'); speed = paperSpeed || 1; updateTop(); }

(function paperDom() {
  const d = document.createElement('div'); d.id = 'paperBox'; d.className = 'screen hide';
  d.innerHTML = `<div id="paperBody"></div>
    <div class="bar" style="gap:6px"><button id="paperOld" style="min-width:52px">‹</button><button class="gold" id="paperClose" style="flex:1;min-height:46px">Read on ▶</button><button id="paperNew" style="min-width:52px">›</button></div>
    <label class="mut" style="font-size:13px;display:flex;gap:6px;align-items:center;justify-content:center"><input type="checkbox" id="paperEvery"> Show the paper every New Year</label>`;
  document.body.appendChild(d);
  el('paperClose').onclick = closePaper;
  el('paperOld').onclick = () => openPaper(paperAt - 1);
  el('paperNew').onclick = () => openPaper(paperAt + 1);
  el('paperEvery').onchange = e => { newsData().off = !e.target.checked; };
  const s = document.createElement('style');
  s.textContent = `#paperBox{z-index:40;gap:8px}
  #paperBody{flex:1;overflow-y:auto;display:flex;justify-content:center}
  .paper{width:100%;max-width:560px;padding:14px 14px 18px;box-sizing:border-box;align-self:flex-start;border-radius:4px}
  .paper img{image-rendering:pixelated;display:block;margin:6px auto;max-width:100%}
  .paper h2,.paper h4,.paper p{margin:0}
  .nwSub{display:flex;justify-content:space-between;gap:6px;font-size:11px;flex-wrap:wrap}
  .nwTop{margin:10px 0;position:relative}.nwTopPic{width:100%;max-height:150px;object-fit:contain}
  .nwTop h2{font-size:25px;line-height:1.1;margin-top:4px}.nwLead{font-size:15px;margin-top:6px!important;line-height:1.35}
  .nwCols{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}
  .nwStory h4{font-size:15px;line-height:1.15}.nwStory p{font-size:13px;line-height:1.3;margin-top:3px!important}.nwPic{width:100%;max-height:90px;object-fit:contain}
  .nwEmoji{font-size:54px;text-align:center;line-height:1.2}.nwTop .nwEmoji{font-size:90px}
  .nwBox,.nwBrief{margin-top:10px;padding:8px 10px;font-size:13px;line-height:1.4}.nwBox div{margin-top:3px}
  .nwBrief ul{margin:4px 0 0;padding-left:18px}.nwBrief li{margin:2px 0}
  .p30{background:#efe5c8;color:#2a2418;font-family:Georgia,'Times New Roman',serif}
  .p30 .nwHead{text-align:center;border-top:4px double #2a2418;border-bottom:4px double #2a2418;padding:6px 0 4px}
  .p30 .nwName{font-size:31px;font-weight:900;letter-spacing:1px;font-family:'Old English Text MT',Georgia,serif}
  .p30 img{filter:grayscale(1) sepia(.45) contrast(1.15)} .p30 .nwEmoji{filter:grayscale(1) sepia(.5)}
  .p30 .nwTop h2{font-size:26px;letter-spacing:.5px;text-align:center}.p30 .nwLead{text-align:justify}
  .p30 .nwCols{border-top:1px solid #2a2418;padding-top:8px}.p30 .nwStory+.nwStory{border-left:1px solid #8a7a5a;padding-left:10px}
  .p30 .nwBox,.p30 .nwBrief{border:1px solid #2a2418}.p30 .nwPos{color:#2a4a1a}.p30 .nwNeg{color:#7a1a10}
  .p60{background:#fbfaf5;color:#1a1a1a;font-family:Arial,Helvetica,sans-serif}
  .p60 .nwName{background:#c8202a;color:#fff;font-family:Impact,'Arial Black',sans-serif;font-size:38px;font-style:italic;padding:2px 10px;letter-spacing:1px}
  .p60 .nwSub{background:#ffd84a;color:#1a1a1a;padding:3px 10px;font-weight:700}
  .p60 .nwTop h2{font-family:Impact,'Arial Black',sans-serif;font-size:30px;font-weight:400;color:#c8202a}
  .p60 .nwStory h4{font-family:'Arial Black',Arial,sans-serif}.p60 .nwBox{background:#ffd84a33;border-left:5px solid #c8202a}.p60 .nwBrief{background:#eeeeea}
  .p60 .nwPos{color:#1a7a2a}.p60 .nwNeg{color:#c8202a}
  .p90{background:#eef2f6;color:#1c2630;font-family:system-ui,'Segoe UI',sans-serif;border-radius:12px}
  .p90 .nwHead{background:#1e3a5f;color:#fff;border-radius:10px;padding:8px 12px}.p90 .nwName{font-size:26px;font-weight:800;letter-spacing:-.5px}.p90 .nwSub{opacity:.8}
  .p90 .nwTop,.p90 .nwStory,.p90 .nwBox,.p90 .nwBrief{background:#fff;border-radius:10px;padding:10px;box-shadow:0 1px 3px rgba(0,0,0,.12)}
  .p90 .nwTop h2{font-size:23px;font-weight:800}.p90 .nwLive{position:absolute;top:8px;left:8px;background:#e0302a;color:#fff;font-size:11px;font-weight:800;padding:2px 7px;border-radius:9px}
  .p90 .nwPos{color:#1a8a4a}.p90 .nwNeg{color:#d0302a}
  @media (max-width:380px){.nwCols{grid-template-columns:1fr}.p30 .nwStory+.nwStory{border-left:0;padding-left:0;border-top:1px solid #8a7a5a;padding-top:8px}}`;
  document.head.appendChild(s);
})();

// ☰ → 📰 Newspaper
const newsOpenMenu = openMenu;
openMenu = function () {
  newsOpenMenu();
  const g = panelEl.querySelector('.row.grid'); if (!g) return;
  const b = document.createElement('button'); b.className = 'chip'; b.textContent = '📰 Newspaper'; b.onclick = () => openPaper();
  g.insertBefore(b, g.children[1] || null);
};

const newsBack = window.onAndroidBack;
window.onAndroidBack = () => { if (!el('paperBox').classList.contains('hide')) { closePaper(); return true; } return newsBack ? newsBack() : false; };
