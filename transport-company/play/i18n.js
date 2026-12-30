'use strict';
// The first value that is set. Used instead of ?? and ?. – an old WebView (Nexus 6P: Chrome 75) cannot read those
function orElse(...a) { for (const v of a) if (v !== undefined && v !== null) return v; return a[a.length - 1]; }
// ===================== 🌐 Languages =====================
// t('English text', {n: 3}) gives the text in the player's language (lang-<code>.js), or the English when a
// translation is missing. The language follows the phone, and can be changed under ☰ → 🌐 Language.
// The translations are made by tools/make_lang.py – add new texts there and run it.
const LANG_NAMES = { en: 'English', sv: 'Svenska', de: 'Deutsch', es: 'Español', fr: 'Français', ja: '日本語', zh: '简体中文' };
const LANGS = {};
let LANG = 'en';
try { LANG = localStorage.getItem('ptc-lang') || (navigator.language || 'en').slice(0, 2).toLowerCase(); } catch (e) { }
if (!LANG_NAMES[LANG]) LANG = 'en';
function t(s, v) {
  const L = LANGS[LANG], r = (L && L[s]) || s;
  return v ? r.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? tPart(v[k]) : m)) : r;
}
// a part put into a text: the name of an industry, a boat and so on is translated too
function tPart(x) { if (typeof x !== 'string' || LANG === 'en' || !/[A-Za-z]{3}/.test(x)) return x; const w = trWord(x); return w != null ? w : orElse(trName(x), x); }
// A game date: "16 okt 1969", or 1969年10月16日 in Japanese and Chinese.
function tDate(day, mo, y) { return LANG === 'ja' || LANG === 'zh' ? `${y}年${mo + 1}月${day}日` : `${day}${LANG === 'de' ? '.' : ''} ${t(MON[mo])} ${y}`; }
function setLang(c) { LANG = LANG_NAMES[c] ? c : 'en'; try { localStorage.setItem('ptc-lang', LANG); } catch (e) { } }

// ---------- older phones: an emoji the phone does not have would be an empty box, so a similar older one is shown ----------
const EMO_OLD = { '🟥': '🔴', '🟩': '💚', '🟫': '🔶', '🟡': '🔶', '🧵': '➰', '🧍': '🚶', '🧲': '🚄', '🧭': '📍', '🪵': '🌲', '🪨': '⛏️', '🧩': '🎲', '🧪': '🔬', '🧹': '🗑️', '🛟': '⛑️' };
let emoRe = null;
(() => {
  if (typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); if (!g) return;
  g.font = '16px sans-serif'; g.textBaseline = 'top';
  const look = s => { g.clearRect(0, 0, 24, 24); g.fillText(s, 2, 2); return g.getImageData(0, 0, 24, 24).data.join(); };
  const none = look('\u{1FFFD}'), gone = Object.keys(EMO_OLD).filter(e => look(e) === none); // looks like a character that does not exist
  if (!gone.length) return;
  emoRe = new RegExp(gone.join('|'), 'gu');
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText', 'measureText']) { const base = P[k]; P[k] = function (s, ...a) { return base.call(this, emoFix(String(s)), ...a); }; }
})();
function emoFix(s) { return emoRe ? s.replace(emoRe, e => EMO_OLD[e]) : s; }

// ---------- the screen: every text that is shown is looked up as it appears ----------
// A text node (or a title/placeholder) whose whole text is an English key is swapped for the translation.
// Text built from parts (numbers, names) uses t('… {n} …', {n}) in the code instead.
// Each node remembers its English, so a change of language turns it back and translates it again.
const I18N_ATTR = ['title', 'placeholder', 'aria-label'];
// A key with {0}, {1} … is a pattern: "Sold for {0}" also matches "Sold for €1,200", and the parts are put
// into the translation (a part that is itself a key is translated too).
let trPat = null, trMemo = new Map();
function trPats() {
  if (trPat && trPat.lang === LANG) return trPat.list;
  const L = LANGS[LANG] || {}, esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), list = [];
  // a part glued to a word ("year{1}", "Hire{0}", "{0}Boatyard") is only a plural s or starts/ends with a non-letter
  const isL = c => /[A-Za-z]/.test(c || ''), hole = (a, b) => isL(a.slice(-1)) ? '(s?|[^A-Za-z].*?)' : isL(b[0]) ? '(|.*?[^A-Za-z])' : '(.*?)';
  for (const k in L) {
    if (!/\{\d+\}/.test(k)) continue;
    const lits = k.split(/\{\d+\}/), order = [...k.matchAll(/\{(\d+)\}/g)].map(m => +m[1]);
    const anchor = lits.reduce((a, b) => (b.length > a.length ? b : a), '');
    const lit = lits.join('').trim().length; if (lit < 3 && k !== '{0} hp') continue; // "{0} {1}" would match anything
    list.push({ k, anchor, order, lit, re: new RegExp('^' + lits.map((l, i) => esc(l) + (i < lits.length - 1 ? hole(l, lits[i + 1]) : '')).join('') + '$', 's') });
  }
  list.sort((a, b) => b.lit - a.lit || b.anchor.length - a.anchor.length); // the most specific first
  trPat = { lang: LANG, list }; trMemo = new Map(); return list;
}
// The names of goods, industries, town buildings and vehicles are also looked up inside a sentence ("crude oil" finds
// "Crude Oil"), in small letters where the language writes them so.
let trNounMap = null;
function trNouns() {
  if (trNounMap) return trNounMap;
  const M = new Map(), add = o => { for (const k in o) if (o[k] && typeof o[k].n === 'string') M.set(o[k].n.toLowerCase(), o[k].n); };
  if (typeof CARGO !== 'undefined') add(CARGO); if (typeof IND !== 'undefined') add(IND); if (typeof CIVIC !== 'undefined') add(CIVIC); if (typeof VT !== 'undefined') add(VT);
  if (typeof LINE !== 'undefined') add(LINE); if (typeof LINE_MODELS !== 'undefined') for (const k in LINE_MODELS) add(LINE_MODELS[k]);
  if (typeof document !== 'undefined' && document.readyState !== 'loading') trNounMap = M; // all files are loaded
  return M;
}
const low1 = x => x[0].toLowerCase() + x.slice(1), up1 = x => x[0].toUpperCase() + x.slice(1);
function trWord(x) { // one whole text or word, also when only the first letter differs
  const L = LANGS[LANG]; if (!x) return null; if (L[x] != null) return L[x];
  const n = trNouns().get(x); if (n && L[n] != null) return LANG === 'de' ? L[n] : low1(L[n]);
  if (/^[A-Z][a-z -]/.test(x) && / /.test(x) && L[low1(x)] != null) return up1(L[low1(x)]);
  if (/^[A-Z]{3,}$/.test(x) && L[x[0] + x.slice(1).toLowerCase()] != null) return L[x[0] + x.slice(1).toLowerCase()].toUpperCase();
  return null;
}
// "Bergamo Coal Mine" → "Bergamo kolgruva". A station's name is the player's own and stays as it is.
const IND_NAME = { sv: (p, n) => p + ' ' + low1(n), de: (p, n) => n + ' ' + p, es: (p, n) => n + ' de ' + p, fr: (p, n) => n + ' ' + p, ja: (p, n) => p + n, zh: (p, n) => p + n };
const NAME_ENDS = ['Airfield', 'Harbour', 'Boat Depot', 'Bus Depot', 'Truck Depot', 'Train Depot', 'Tram Depot', 'Metro Depot'];
function trName(x) {
  if (typeof G === 'undefined' || !G || !G.towns || !IND_NAME[LANG]) return null;
  const same = o => o.name === x;
  const m = x.match(/^(.*?)( \d+)?$/); if (!m) return null; const b = m[1], num = m[2] || '';
  for (const n of Object.keys(IND).map(k => IND[k].n).concat(NAME_ENDS)) {
    if (!b.endsWith(' ' + n)) continue;
    const p = b.slice(0, -n.length - 1), tr = LANGS[LANG][n];
    if (tr != null && G.towns.some(o => o.name === p)) return IND_NAME[LANG](p, tr) + num;
  }
  return G.towns.some(same) || G.stations.some(same) || (G.metro && G.metro.st.some(same)) || (G.mag && G.mag.st.some(same)) ? x : null;
}
const TR_AND = { sv: ' och ', de: ' und ', es: ' y ', fr: ' et ', ja: 'と', zh: '和' };
function trList(k, re, deep, some) { // parts with commas, dots or arrows between: every part must be known
  const parts = k.split(re); if (parts.length < 2) return null;
  let hit = false; const out = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; if (i % 2) { out.push(p === ' and ' ? TR_AND[LANG] : p); continue; }
    if (!/[A-Za-z]/.test(p)) { out.push(p); continue; }
    const r = trKey(p.trim(), deep + 1); if (r == null) { if (some) { out.push(p); continue; } return null; }
    hit = true; out.push(p.replace(p.trim(), () => r));
  }
  return hit ? out.join('') : null;
}
function trKey(k, deep) {
  const L = LANGS[LANG]; if (!L) return null;
  trPats(); // empties the memory when the language has changed
  let w = trWord(k); if (w != null) return w;
  const dot = k.match(/^(.*[^.!?])([.!])$/s); if (dot && (w = trWord(dot[1])) != null) return w + (dot[2] === '.' && (LANG === 'ja' || LANG === 'zh') ? '。' : dot[2]);
  const m = k.match(/^([^A-Za-z\u00c0-\u024f]*)(.*?)([\s\d.:,;!?()\]+–→·\p{Extended_Pictographic}\uFE0F]*)$/su); // a number, emoji or sign before; punctuation, numbers or emoji after
  const pre = m ? m[1] : '', core = m ? m[2] : k, post = m ? m[3] : '';
  if (core && (pre || post) && (w = trWord(core)) != null) return pre + w + post;
  if (pre && core && post && (w = trWord(core + post)) != null) return pre + w; // "(steam)" ends with a sign of its own
  if (trMemo.has(k)) return trMemo.get(k);
  if (core && (w = trName(core)) != null) { trMemo.set(k, pre + w + post); return pre + w + post; }
  if ((w = trName(k)) != null) { trMemo.set(k, w); return w; } // a name that ends with a number
  if (deep > 2) return null;
  const pat = (x, many, lead) => {
    for (const p of trPats()) {
      if (lead && p.k[0] === '{') continue;
      if (!x.includes(p.anchor) || (many && !/[.!?] \S/.test(p.k))) continue;
      const g = x.match(p.re); if (!g) continue;
      const parts = g.slice(1).map(y => { const z = y.trim(), r = z ? trKey(z, deep + 1) : null; return r != null ? y.replace(z, () => r) : y; });
      return L[p.k].replace(/\{(\d+)\}/g, (q, n) => orElse(parts[p.order.indexOf(+n)], q));
    }
    return null;
  };
  let out = null; const many = /[.!?] \S/.test(k);
  if (/ (→|⇄) \S/.test(k)) { const q = trPats().find(p => /[→⇄]/.test(p.k) && k.includes(p.anchor) && p.re.test(k)); out = q ? null : trList(k, /( → | ⇄ )/, deep, true); if (!q && out == null) { trMemo.set(k, null); return null; } }
  if (out == null && many) { // several sentences: a text that is written so, or else one at a time
    out = pat(k, true);
    if (out == null) { const S = k.replace(/([.!?]) (?=\S)/g, '$1 \u0001').split('\u0001'), R = S.map(x => /[A-Za-z]/.test(x) ? trKey(x.trim(), deep + 1) : x); if (R.every(x => x != null)) out = R.map((x, i) => x + (i < R.length - 1 && !/。$/.test(x) ? ' ' : '')).join(''); }
  }
  if (out == null && / · /.test(k)) out = trList(k, /( · )/, deep);
  if (out == null && pre && !/\d/.test(pre)) { out = pat(k, false, true); if (out == null) { const r = pat(core + post); if (r != null) out = pre + r; } } // "✈️ Flight 1": the sign is not part of the text
  if (out == null) out = pat(k);
  if (out == null && core && core !== k) { const r = pat(core); if (r != null) out = pre + r + post; }
  if (out == null) out = trList(k, /(, | · | and )/, deep);
  if (out == null && !deep && / · /.test(k)) out = trList(k, /( · )/, deep, true); // a person's or a vehicle's name in the list stays
  if (trMemo.size > 3000) trMemo.clear();
  trMemo.set(k, out); return out;
}
// a text drawn on the map
const trLabel = s => LANG === 'en' ? s : trText(s);
function trText(v) {
  const k = v.trim(); if (!k || !/[A-Za-z]/.test(k)) return emoFix(v);
  const r = trKey(k, 0);
  return emoFix(r != null && r !== k ? v.replace(k, () => r) : v);
}
function trNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA')) return;
    if (n._tr !== undefined && n.nodeValue === n._tr) return;
    const en = n.nodeValue, v = trText(en);
    if (v !== en) { n._en = en; n._tr = v; n.nodeValue = v; } else { n._en = undefined; n._tr = undefined; }
  } else if (n.nodeType === 1) {
    if (n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || (n.classList && n.classList.contains('notr'))) return; // notr: stays in English
    for (const a of I18N_ATTR) if (n.hasAttribute(a)) {
      const cur = n.getAttribute(a), en = n['_en_' + a] !== undefined && cur === n['_tr_' + a] ? n['_en_' + a] : cur, v = trText(en);
      n['_en_' + a] = en; n['_tr_' + a] = v; if (v !== cur) n.setAttribute(a, v);
    }
    for (let c = n.firstChild; c; c = c.nextSibling) trNode(c);
  }
}
// back to English everywhere, then into the language now chosen
function trUndo(n) {
  if (n.nodeType === 3) { if (n._tr !== undefined && n.nodeValue === n._tr) n.nodeValue = n._en; n._en = n._tr = undefined; return; }
  if (n.nodeType !== 1) return;
  for (const a of I18N_ATTR) if (n['_tr_' + a] !== undefined && n.getAttribute(a) === n['_tr_' + a]) n.setAttribute(a, n['_en_' + a]);
  for (let c = n.firstChild; c; c = c.nextSibling) trUndo(c);
}
let trObs = null;
function trStart() {
  if (typeof document === 'undefined' || !document.body) return;
  trUndo(document.body); if (trObs) trObs.disconnect(); trObs = null;
  if ((LANG === 'en' || !LANGS[LANG]) && !emoRe) return;
  trNode(document.body); document.title = t('Pixel Transport Company');
  trObs = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') trNode(m.target);
      else if (m.type === 'attributes') { if (I18N_ATTR.includes(m.attributeName)) trNode(m.target); }
      else for (const n of m.addedNodes) trNode(n);
    }
  });
  trObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: I18N_ATTR });
}
const trSetLang = setLang;
setLang = function (c) { trSetLang(c); trStart(); };
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', trStart);
