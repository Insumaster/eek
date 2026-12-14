'use strict';
// ===================== 🛒 Store: packs bought in the app (Google Play) =====================
// The free game is the Temperate landscape and the 4 starting plots. Packs are one-time buys:
// each other landscape, the whole island (more land, then bought with game money as before),
// each scenario with goals, or Everything (all packs, also future ones). Never pay-to-win.
// SHOP_OPEN = false (the beta): everything is open and no prices are shown. Set it to true for 1.0.
// What a player already plays stays free: old saves in a landscape keep working, and land already bought stays.
// The Android side (Google Play Billing) talks to this file only: AndroidApp.buy(id) / AndroidApp.restore(),
// and it calls back storeBought('id,id') after a buy and storeSync('id,id') with everything the account owns.
const SHOP_OPEN = false;
const PRODUCTS = {
  clim_south:  { n: 'South Seas landscape',  i: '🏝️', price: '€1.99', d: 'Turquoise sea, white beaches and palms – good for ships.' },
  clim_desert: { n: 'Desert landscape',      i: '🏜️', price: '€1.99', d: 'Sand and sun, green oases and rivers to the sea.' },
  clim_nordic: { n: 'Nordic landscape',      i: '❄️', price: '€1.99', d: 'Dark fir forests, grey rock, snow and long fjords.' },
  clim_archi:  { n: 'Archipelago landscape', i: '🛶', price: '€1.99', d: 'Hundreds of small islands and skerries – boats and bridges are a must.' },
  island:      { n: 'The whole island',      i: '🗺️', price: '€4.99', d: 'Grow beyond the 4 starting plots: buy more land with game money, as far as the island goes.' },
  all:         { n: 'Everything',            i: '⭐', price: '€9.99', d: 'All landscapes, the whole island and every scenario – also the ones that come later.' },
  // scenarios with goals come later as scen_<id>, €1.99 each
};
let storeOwned = new Set();
try { storeOwned = new Set(JSON.parse(localStorage.getItem('ptc-owned') || '[]')); } catch (e) { }
function storeSave() { try { localStorage.setItem('ptc-owned', JSON.stringify([...storeOwned])); } catch (e) { } }
function hasPack(id) { return !SHOP_OPEN || storeOwned.has('all') || storeOwned.has(id); }
const climPack = k => k === 'temperate' ? null : 'clim_' + k;
const climOpen = k => { const p = climPack(k); return !p || hasPack(p); };
function storeBuy(id) {
  if (window.AndroidApp && AndroidApp.buy) { try { AndroidApp.buy(id); } catch (e) { toast('🛒 The shop could not open – try again'); } }
  else toast('🛒 ' + t('Purchases work in the app from Google Play'));
}
function storeRefresh() { if (typeof renderClimPage === 'function') renderClimPage(); }
window.storeBought = function (ids) { for (const id of String(ids).split(',').filter(Boolean)) storeOwned.add(id); storeSave(); storeRefresh(); toast('⭐ ' + t('Thank you! The pack is yours.'), 3500); };
window.storeSync = function (ids) { storeOwned = new Set(String(ids).split(',').filter(Boolean)); storeSave(); storeRefresh(); };
// prices from Google Play in the player's own currency: '{"clim_south":"19,90 kr"}'
window.storePrices = function (json) { try { const p = JSON.parse(json); for (const id in p) if (PRODUCTS[id]) PRODUCTS[id].price = p[id]; } catch (e) { } storeRefresh(); };
if (SHOP_OPEN && window.AndroidApp && AndroidApp.restore) { try { AndroidApp.restore(); } catch (e) { } }
// a short offer: the pack, its price, and Everything as the other choice
function openPackOffer(id) {
  const P = PRODUCTS[id]; if (!P) return;
  askConfirm({ title: `${P.i} ${t(P.n)}`, lines: [], ok: t('Buy {p}', { p: P.price }), onOk: () => storeBuy(id) });
  $('#cfList').innerHTML = `<div class="wrow"><span>${t(P.d)}</span></div><div class="wrow"><span>${t('One-time buy:')} <b class="acc">${P.price}</b></span></div>` +
    (id !== 'all' ? `<div class="wrow"><span>⭐ ${t('Or get Everything for {p} – all packs, also future ones.', { p: PRODUCTS.all.price })} <button class="chip on" id="cfAll">⭐ ${t('Everything')}</button></span></div>` : '');
  const b = document.getElementById('cfAll'); if (b) b.onclick = () => { $('#confirm').classList.add('hide'); storeBuy('all'); };
}
// more land needs the island pack – unless the game already has land bought (it stays yours)
const storeBuyPlot = buyPlot;
buyPlot = function (p) { if (G && G.land && !hasPack('island') && !((G.land.bought || 0) > 0)) return openPackOffer('island'); return storeBuyPlot(p); };
// a locked landscape can't start a new game (the picker shows the offer instead)
const storeNewGame = newGame;
newGame = function (company) { if (!climOpen(CLIM_NEXT)) CLIM_NEXT = 'temperate'; return storeNewGame(company); };
