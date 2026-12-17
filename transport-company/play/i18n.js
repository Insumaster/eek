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
  return v ? r.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : r;
}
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
    const lit = lits.join('').trim().length; if (lit < 3) continue; // "{0} {1}" would match anything
    list.push({ k, anchor, order, lit, re: new RegExp('^' + lits.map((l, i) => esc(l) + (i < lits.length - 1 ? hole(l, lits[i + 1]) : '')).join('') + '$', 's') });
  }
  list.sort((a, b) => b.lit - a.lit || b.anchor.length - a.anchor.length); // the most specific first
  trPat = { lang: LANG, list }; trMemo = new Map(); return list;
}
function trKey(k, deep) {
  const L = LANGS[LANG]; if (!L) return null;
  if (L[k] != null) return L[k];
  const m = k.match(/^([^A-Za-z\u00c0-\u024f]*)(.*?)([\s.:,;!?)\]\p{Extended_Pictographic}\uFE0F]*)$/su); // a number, emoji or sign before; punctuation or emoji after
  const pre = m ? m[1] : '', core = m ? m[2] : k, post = m ? m[3] : '';
  if (core && (pre || post) && L[core] != null) return pre + L[core] + post;
  if (deep > 1) return null;
  if (trMemo.has(k)) return trMemo.get(k);
  const pat = x => {
    for (const p of trPats()) {
      if (!x.includes(p.anchor)) continue;
      const g = x.match(p.re); if (!g) continue;
      const parts = g.slice(1).map(y => { const z = y.trim(), r = z ? trKey(z, deep + 1) : null; return r != null ? y.replace(z, r) : y; });
      return L[p.k].replace(/\{(\d+)\}/g, (q, n) => orElse(parts[p.order.indexOf(+n)], q));
    }
    return null;
  };
  let out = pat(k);
  if (out == null && core && core !== k) { const r = pat(core); if (r != null) out = pre + r + post; }
  if (trMemo.size > 3000) trMemo.clear();
  trMemo.set(k, out); return out;
}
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
    if (n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE') return;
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
