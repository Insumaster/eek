'use strict';
// ===================== Build menus in 3 steps =====================
// 1. a main button in the toolbar (🚂 Trains, 🚚 Road, ⚓ Ports)
// 2. a group (🛤️ Track, 🔀 Junctions, 🚉 Stations, …) in the row above it
// 3. the thing to build (a certain track piece, a switch, a signal, …) in the row above that
// Each group remembers what you chose last, so tapping the group again gives you that straight back.
// A menu with only a few things (Ports) shows them right away in step 2.

const MENU_TREE = {
  rail: [
    { g: 'track', i: '🛤️', n: 'Track', items: [['rail:auto', '✨', 'Auto'], ['rail:sl', '', 'Straight'], ['rail:bs', '', 'Straight'], ['rail:top', '', 'Corner'], ['rail:bot', '', 'Corner'], ['rail:lft', '', 'Corner'], ['rail:rgt', '', 'Corner'], ['rail2', '2️⃣', 'Double'], ['connect', '🧭', 'Connect']] },
    { g: 'junc', i: '🔀', n: 'Junctions', items: [['switch', '🔀', 'Switch'], ['xover', '❌', 'X-over'], ['signal', '🚦', 'Signal']] },
    { g: 'stat', i: '🚉', n: 'Stations', items: [['tstation', '🚉', 'Passenger'], ['fstation', '🏗️', 'Freight']] },
    { g: 'more', i: '🔧', n: 'Depots', items: [['depot', '🔧', 'Depot'], ['rtunnel', '⛰️', 'Tunnel'], ['wire', '⚡', 'Wires'], ['tbridge', '🌉', 'Bridge']] },
    { g: 'mag', i: '🧲', n: 'Maglev', items: [['maglev', '🧲', 'Guideway'], ['mstation', '🚝', 'Station'], ['mloop', '🔁', 'Passing']] },
  ],
  road: [
    { g: 'roads', i: '🛣️', n: 'Roads', items: [['road', '🛣️', 'Road'], ['buslane', '🟥', 'Bus lane'], ['stunnel', '⛰️', 'Tunnel'], ['rbridge', '🌉', 'Bridge']] },
    { g: 'stops', i: '🚏', n: 'Stops', items: [['rstation', '🚏', 'Bus stop'], ['bcentral', '🚌', 'Bus central'], ['gyard', '📦', 'Goods yard']] },
    { g: 'rdeps', i: '🏢', n: 'Depots', items: [['rdepot', '🏢', 'Bus depot'], ['tdepot', '🚚', 'Truck depot']] },
  ],
};
// keep SUBMENUS as the flat list of tools per menu, so the toolbar still knows which main button is on
for (const m in MENU_TREE) SUBMENUS[m] = MENU_TREE[m].flatMap(G0 => G0.items).map(([k, i, n]) => [k.split(':')[0], i, n]).filter((e, k, a) => a.findIndex(o => o[0] === e[0]) === k);

let openGroup = null; const lastItem = {};
const itemKey = () => tool === 'rail' ? 'rail:' + railMode : tool;
const groupOfKey = key => { for (const m in MENU_TREE) for (const G0 of MENU_TREE[m]) if (G0.items.some(it => it[0] === key)) return G0; return null; };
function useItem(key, toggle) {
  const [t, mode] = key.split(':');
  if (toggle && itemKey() === key && t !== 'info') { selectTool(t); return; } // tap the chosen one again: off
  if (t === 'rail') railMode = mode || 'auto';
  const g = groupOfKey(key); if (g) lastItem[g.g] = key;
  if (tool !== t) selectTool(t); else showSubmenu(openMenuName);
  if (t === 'rail') toast(railMode === 'auto' ? 'Auto: drag to lay track – bends and switches come by themselves' : 'Tap a tile to lay this piece, or drag to lay a line of it. Lay it onto a track to join them', 2600);
}
const itemBtn = ([key, i, n]) => {
  const p = key.startsWith('rail:') && key !== 'rail:auto' ? PIECES.find(q => q.id === key.split(':')[1]) : null;
  return `<button data-it="${key}" class="${itemKey() === key ? 'on' : ''}">${p ? `<img src="${pieceIcon(p)}" alt="">` : `<b>${i}</b>`}${n}</button>`;
};
const itemBar = document.createElement('div'); itemBar.id = 'itemBar'; itemBar.className = 'hide'; document.body.appendChild(itemBar);
showSubmenu = function (name) {
  const sb = $('#subtools'); if (name !== openMenuName) openGroup = null; openMenuName = name;
  if (!name) { sb.classList.add('hide'); itemBar.classList.add('hide'); layoutBars(); updateTop(); return; }
  const tree = MENU_TREE[name];
  if (!tree) { // a short menu: the things to build right away
    sb.innerHTML = SUBMENUS[name].map(([t, i, n]) => `<button data-sub="${t}" class="${tool === t ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
    sb.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => selectTool(b.dataset.sub));
    itemBar.classList.add('hide');
  } else {
    const cur = groupOfKey(itemKey());
    if (!openGroup && cur && tree.includes(cur)) openGroup = cur.g;
    sb.innerHTML = tree.map(G0 => `<button data-grp="${G0.g}" class="${openGroup === G0.g ? 'on' : ''}"><b>${G0.i}</b>${G0.n}</button>`).join('');
    sb.querySelectorAll('[data-grp]').forEach(b => b.onclick = () => {
      const G0 = tree.find(x => x.g === b.dataset.grp);
      if (openGroup === G0.g) { openGroup = null; selectTool('info'); return; } // tap the open group again: close it
      openGroup = G0.g; useItem(lastItem[G0.g] || G0.items[0][0], false);
    });
    const G0 = tree.find(x => x.g === openGroup);
    if (G0) {
      itemBar.innerHTML = G0.items.map(itemBtn).join('');
      itemBar.querySelectorAll('[data-it]').forEach(b => b.onclick = () => useItem(b.dataset.it, true));
      itemBar.classList.remove('hide');
    } else itemBar.classList.add('hide');
  }
  sb.classList.remove('hide'); layoutBars(); updateTop();
};
// the old piece row is now step 3 of Track
placePieceBar = function () { pieceBar.classList.add('hide'); };
const layoutBarsBase = layoutBars;
layoutBars = function () {
  layoutBarsBase();
  const sb = $('#subtools'), th = $('#tools').offsetHeight, sh = sb.classList.contains('hide') ? 0 : sb.offsetHeight;
  if (!itemBar.classList.contains('hide')) itemBar.style.bottom = (th + sh) + 'px';
  const ih = itemBar.classList.contains('hide') ? 0 : itemBar.offsetHeight;
  document.documentElement.style.setProperty('--ui-h', th + sh + ih + 'px');
};
(function itemStyle() {
  const s = document.createElement('style');
  s.textContent = `#itemBar{position:fixed;left:0;right:0;display:flex;flex-wrap:wrap;gap:3px;padding:5px 10px 5px 10px;padding:5px max(10px, env(safe-area-inset-right)) 5px max(10px, env(safe-area-inset-left));background:var(--bg);border-top:2px solid var(--border);z-index:5;justify-content:center}
  #itemBar.hide{display:none}
  #itemBar button{flex:1 0 calc(100% / 5 - 4px);max-width:86px;min-width:0;display:flex;flex-direction:column;align-items:center;padding:3px 1px;font-size:11px;line-height:1.1;white-space:nowrap}
  #itemBar button b{font-size:18px;font-weight:400;line-height:1.3}#itemBar img{width:40px;height:22px;image-rendering:pixelated;margin:1px 0}`;
  document.head.appendChild(s);
})();
window.addEventListener('resize', () => { if (openMenuName) layoutBars(); });
