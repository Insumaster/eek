'use strict';
// ===================== 🌐 Only in the web version (iPhone, Safari): added by tools/make_web.js, never in the Android app =====================
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isHomeApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
// ask the browser to keep the saves, and save when Safari puts the page away
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
window.addEventListener('pagehide', () => { if (inGame && G) save(true); });
// no page zoom: two fingers zoom the map only
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
// files go out through the share sheet (Save to Files / Save Image): download links do not work well in a home screen app
const dataToBlob = u => { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.slice(5).split(';')[0] }); };
const blobs = new Map(), makeURL = URL.createObjectURL.bind(URL);
URL.createObjectURL = b => { const u = makeURL(b); blobs.set(u, b); setTimeout(() => blobs.delete(u), 10000); return u; };
const plainClick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () {
  if (isIOS && this.download && navigator.canShare) {
    const b = this.href.startsWith('data:') ? dataToBlob(this.href) : blobs.get(this.href);
    if (b) {
      const f = new File([b], this.download, { type: b.type });
      if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') plainClick.call(this); }); return; }
    }
  }
  plainClick.call(this);
};
// the file picker: in the page, and open for every file (iPhone greys out .ptc.json otherwise)
importGame = function () {
  const inp = document.createElement('input'); inp.type = 'file'; inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) f.text().then(x => window.onPickedFile(x)); };
  inp.click();
};
// the test code: asked once on each phone. It keeps ordinary visitors out, no more than that. Only its hash is here:
// new code = sha256 of 'ptc-web:' + the code, and every tester then has to type the new one.
const GATE = '1a97d8355f5c179fe4b203e92c636c331d6833b9bc027e91437e412eca3429ef', GATE_KEY = 'ptc-web-code';
const GATE_T = {
  en: ['Test version', 'Type the code you got from us', 'Open', 'Wrong code – try again'],
  sv: ['Testversion', 'Skriv koden du har fått av oss', 'Öppna', 'Fel kod – försök igen'],
  de: ['Testversion', 'Gib den Code ein, den du von uns bekommen hast', 'Öffnen', 'Falscher Code – versuch es noch einmal'],
  es: ['Versión de prueba', 'Escribe el código que te hemos dado', 'Abrir', 'Código incorrecto: inténtalo de nuevo'],
  fr: ['Version de test', 'Saisissez le code que nous vous avons donné', 'Ouvrir', 'Code incorrect – réessayez'],
  ja: ['テスト版', 'お渡ししたコードを入力してください', '開く', 'コードが違います。もう一度お試しください'],
  zh: ['测试版', '请输入我们提供给你的代码', '打开', '代码错误，请重试'],
};
{
  const unlock = () => document.documentElement.classList.add('unlocked');
  let have = ''; try { have = localStorage.getItem(GATE_KEY); } catch (e) { }
  if (have === GATE) unlock();
  else {
    const T = GATE_T[LANG] || GATE_T.en, d = document.createElement('form'); d.id = 'gate'; d.noValidate = true;
    d.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--bg);padding:calc(70px + env(safe-area-inset-top)) 24px 24px;text-align:center;font-size:17px;line-height:1.4';
    d.innerHTML = `<img src="icon-192.png" alt="" width="96" height="96"><div class="acc" style="font-size:24px;font-weight:700;margin-top:10px">Pixel Transport Company</div><div class="mut">${T[0]}</div>
      <label for="gateIn" style="display:block;margin:22px 0 8px">${T[1]}</label>
      <input id="gateIn" inputmode="numeric" autocomplete="off" maxlength="20" style="width:200px;font:700 26px Barlow,sans-serif;letter-spacing:4px;text-align:center;padding:8px;color:var(--text);background:var(--panel);border:2px solid var(--accent);border-radius:0">
      <div id="gateMsg" class="neg" role="alert" style="min-height:26px;margin:6px 0"></div><button class="gold" style="width:200px">${T[2]}</button>`;
    d.onsubmit = async e => {
      e.preventDefault(); const inp = d.querySelector('input');
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ptc-web:' + inp.value.trim()));
      if ([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') !== GATE) { d.querySelector('#gateMsg').textContent = T[3]; inp.value = ''; inp.focus(); return; }
      try { localStorage.setItem(GATE_KEY, GATE); } catch (e) { }
      inp.blur(); d.remove(); unlock();
    };
    d.addEventListener('keydown', e => e.stopPropagation());
    document.body.appendChild(d);
  }
}
// the short guide: how to put the game on the home screen (the menu words are the ones the iPhone shows in each language)
const A2HS = {
  en: ['Play it as an app', 'Tap <b>Share</b> in Safari', 'Choose <b>Add to Home Screen</b>', 'Start the game from its new icon', 'Do this before you start a company: the home screen app has its own saves, and they are safer there.'],
  sv: ['Spela det som en app', 'Tryck på <b>Dela</b> i Safari', 'Välj <b>Lägg till på hemskärmen</b>', 'Starta spelet från den nya ikonen', 'Gör det innan du startar ett företag: appen på hemskärmen har egna sparade spel, och de är säkrare där.'],
  de: ['Als App spielen', 'Tippe in Safari auf <b>Teilen</b>', 'Wähle <b>Zum Home-Bildschirm</b>', 'Starte das Spiel über das neue Symbol', 'Mach das, bevor du eine Firma gründest: Die App auf dem Home-Bildschirm hat eigene Spielstände, und dort sind sie sicherer.'],
  es: ['Juega como una app', 'Toca <b>Compartir</b> en Safari', 'Elige <b>Añadir a pantalla de inicio</b>', 'Abre el juego desde su nuevo icono', 'Hazlo antes de crear una empresa: la app de la pantalla de inicio tiene sus propias partidas, y allí están más seguras.'],
  fr: ['Jouer comme une app', 'Touchez <b>Partager</b> dans Safari', 'Choisissez <b>Sur l’écran d’accueil</b>', 'Lancez le jeu depuis sa nouvelle icône', 'Faites-le avant de créer une entreprise : l’app de l’écran d’accueil a ses propres sauvegardes, et elles y sont plus sûres.'],
  ja: ['アプリとして遊ぶ', 'Safariの<b>共有</b>をタップ', '<b>ホーム画面に追加</b>を選ぶ', '新しいアイコンからゲームを起動', '会社を始める前に行ってください。ホーム画面のアプリには専用のセーブがあり、そのほうが安全です。'],
  zh: ['像应用一样游玩', '在 Safari 中点按<b>共享</b>', '选择<b>添加到主屏幕</b>', '从新图标启动游戏', '请在创建公司之前完成：主屏幕应用有自己的存档，存放在那里更安全。'],
};
if (isIOS && !isHomeApp()) {
  let seen = false; try { seen = sessionStorage.getItem('ptc-a2hs') === '1'; } catch (e) { }
  if (!seen) {
    const d = document.createElement('div'); d.id = 'a2hs';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:60;background:var(--panel);border:3px solid var(--accent);padding:12px 14px;font-size:16px;line-height:1.4';
    const T = A2HS[LANG] || A2HS.en;
    d.innerHTML = `<b class="acc" style="font-size:18px">📱 ${T[0]}</b><br>1. ${T[1]}<br>2. ${T[2]}<br>3. ${T[3]}
      <div class="mut" style="font-size:14px;margin:6px 0 10px">${T[4]}</div>
      <button class="gold" style="width:100%">OK</button>`;
    d.querySelector('button').onclick = () => { try { sessionStorage.setItem('ptc-a2hs', '1'); } catch (e) { } d.remove(); };
    document.body.appendChild(d);
  }
}
