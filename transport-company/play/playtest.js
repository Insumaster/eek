'use strict';
// ===================== 📝 For the test on Google Play: feedback, and moving a game to another phone =====================
// The feedback mail gets the version, the phone and the last errors filled in, so a tester only writes what happened.
const FEEDBACK_MAIL = 'johaneek@outlook.com'; // the address feedback goes to ('' = the player picks the mail app and address)
const phoneInfo = () => { try { return window.AndroidApp && AndroidApp.deviceInfo ? AndroidApp.deviceInfo() : navigator.userAgent; } catch (e) { return '?'; } };
function sendFeedback(what) {
  const errs = (typeof errorLog === 'function' ? errorLog() : []).slice(0, 5)
    .map(r => `[${r.t}] ${r.v}${r.n > 1 ? ' x' + r.n : ''}${r.day ? ' game ' + r.day : ''}\n${r.msg}\n${r.stack || ''}`).join('\n\n');
  const game = G ? `${G.company} · ${typeof clim === 'function' ? clim() : ''} · year ${baseYear() + Math.floor(G.day / 360)} · ${G.stations.length} stations · ${G.vehicles.length} vehicles` : 'not in a game';
  const subject = `${GAME_NAME} ${VERSION} – feedback`;
  const body = `${what ? what + '\n\n' : ''}What happened? What did you expect?\n\n\n\n---\n${GAME_NAME} ${VERSION} (build ${BUILD})\nPhone: ${phoneInfo()}\nGame: ${game}\n${errs ? '\nLast errors:\n' + errs : 'No errors logged.'}\n`;
  if (window.AndroidApp && AndroidApp.sendMail) { AndroidApp.sendMail(FEEDBACK_MAIL, subject, body); return; }
  location.href = `mailto:${FEEDBACK_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
// ---------- 📦 export a game to a file, and 📥 bring it back (on this phone or another) ----------
function exportGame() {
  if (!G) return toast(t('Start or load a game first'));
  save(true);
  const data = localStorage.getItem(SAVE_KEY + SLOT), meta = localStorage.getItem(META_KEY + SLOT);
  if (!data) return toast(t('Nothing to export yet'));
  const pad = n => String(n).padStart(2, '0'), d = new Date();
  const name = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}-${(G.company || 'game').replace(/[^\w-]+/g, '-')}.ptc.json`;
  const text = JSON.stringify({ ptc: 1, version: VERSION, meta: JSON.parse(meta || '{}'), data });
  if (window.AndroidApp && AndroidApp.saveText) {
    const err = AndroidApp.saveText(name, text);
    toast(err ? '📦 ' + t('Could not export:') + ' ' + esc(err) : `📦 ${t('Exported to Download/Pixel Transport Company:')}<br><small>${esc(name)}</small>`, 6000);
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('📦 Exported: ' + esc(name), 5000);
  }
}
function importGame() {
  if (window.AndroidApp && AndroidApp.pickText) { AndroidApp.pickText(); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => { const f = inp.files[0]; if (f) f.text().then(t => window.onPickedFile(t)); };
  inp.click();
}
window.onPickedFile = function (text) {
  let p = null; try { p = JSON.parse(text); } catch (e) { }
  if (!p || p.ptc !== 1 || typeof p.data !== 'string') return toast('📥 ' + t('This is not a Pixel Transport Company game file'));
  const m = p.meta || {};
  if (m.version > SAVE_VERSION) return toast('⬆️ ' + t('This game was saved by a newer version – update the game on Google Play to play it'), 6000);
  let slot = 0; for (let s = 1; s <= SLOTS; s++) if (!localStorage.getItem(SAVE_KEY + s)) { slot = s; break; }
  const put = s => {
    if (inGame && G) save(true);
    try { localStorage.setItem(SAVE_KEY + s, p.data); localStorage.setItem(META_KEY + s, JSON.stringify(m)); }
    catch (e) { return toast('📥 Could not import: ' + esc(e.message)); }
    playSlot(s); toast('📥 ' + t('{c} is in slot {n} – have fun!', { c: esc(m.company || 'The game'), n: s }), 4000);
  };
  const what = `${esc(m.company || t('A company'))} · ${t('year {y}', { y: esc(m.year || '?') })} · ${t('vehicles: {n}', { n: esc(orElse(m.vehicles, '?')) })}`;
  if (slot) askConfirm({ title: '📥 ' + t('Import this game?'), lines: [what, t('It goes into the free slot {n}', { n: slot })], ok: t('Import and play'), onOk: () => put(slot) });
  else { const s = inGame ? SLOT : 1; askConfirm({ title: '📥 ' + t('Import this game?'), lines: [what, t('All slots are used: it replaces the game in slot {n}', { n: s })], note: t('Export that game first if you want to keep it.'), ok: t('Replace and play'), onOk: () => put(s) }); }
};
// ---------- a save from a newer version of the game is never loaded or overwritten ----------
const ptLoad = load;
load = function (slot) {
  let m = null; try { m = JSON.parse(localStorage.getItem(META_KEY + slot) || 'null'); } catch (e) { }
  if (m && m.version > SAVE_VERSION) { toast('⬆️ ' + t('This game was saved by a newer version – update the game on Google Play to play it'), 6000); return false; }
  return ptLoad(slot);
};
