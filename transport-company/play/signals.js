'use strict';
// ===================== 🚦 Placing signals =====================
// Trains → 🚦 Signal: tap a plain straight track to put up a signal, tap it again to take it down.
// Old games had a signal in front of every switch by itself: those become signals of your own once, so the
// trains keep running as before, and you can take down the ones you do not want.

COST.signal = 400;
// A signal shows its light one way: to the trains it stops before they drive on – put one in front of a switch
// for the trains going in, and one after it, turned the other way, for the trains coming back. Trains coming
// from behind a signal drive past it when their way is already free. Tap a signal to turn it, again for a
// signal both ways, and once more to take it down.
const sigDirs = () => G.sigDir || (G.sigDir = {});
function sigDefaultDir(i) {
  const along = G.rail[i] === SEG_EW ? [1, 3] : [0, 2];
  for (const d of along) if (parTrack(i, (d + 3) % 4) && !parTrack(i, (d + 1) % 4)) return d; // double track: the way trains run on this track (keep right)
  let best = along[0], bd = 99; // single track: towards the nearest switch, so the light stands in front of it
  for (const d of along) { let t = i; for (let k = 1; k <= 12; k++) { if (!linked(t, d)) break; t = stepT(t, d); if (isJunction(t)) { if (k < bd) { bd = k; best = d; } break; } } }
  return best;
}
const sigFaces = i => { const d = sigDirs()[i]; return d === undefined || d < 0 ? null : d; };
function signalTap(x, y) {
  const i = idx(x, y);
  if (sigSet().has(i)) {
    const D = sigDirs(), d = D[i];
    if (d === undefined) { D[i] = sigDefaultDir(i); toast('🚦 One-way signal – the light shows to the trains it stops. Tap again to turn it', 3500); }
    else if (d >= 0 && d === sigDefaultDir(i)) { D[i] = oppD(d); toast('🚦 Signal turned the other way. Tap again for a signal both ways', 3000); }
    else if (d >= 0) { D[i] = -1; toast('🚦 Signal both ways. Tap again to take it down', 3000); }
    else { dropSignal(i); G.money += COST.signal / 2; fx(x, y, '+' + fmt(COST.signal / 2)); toast('🚦 Signal taken down'); }
    redrawAround(x, y); return;
  }
  if (!G.rail[i]) return toast('Tap a track to put up a signal');
  if (!sigOk(i)) return toast('A signal stands on a plain straight track – not on a bend, a switch, a station or a depot', 3500);
  if (G.money < COST.signal) return toast('Not enough money! Need ' + fmt(COST.signal));
  spend(COST.signal);
  G.signals = sigSet().size ? G.signals.concat([i]) : [i]; secOf = null; sigDirs()[i] = sigDefaultDir(i);
  fx(x, y, '-' + fmt(COST.signal), '#ff9a8a');
  toast('🚦 Signal up – it stops trains coming this way until the track ahead is free. Tap it to turn it', 3500);
}
// The signals the game used to put in front of every switch, as signals you own.
function oldAutoSignals() {
  const out = new Set(), done = new Set();
  for (let i = 0; i < N * N; i++) {
    if (!G.rail[i] || done.has(i) || !isJunction(i)) continue;
    const block = junctionBlock(i); for (const t of block) done.add(t);
    for (const t of block) for (let d = 0; d < 4; d++) { const n = stepT(t, d); if (n >= 0 && !block.has(n) && linked(t, d) && sigOk(n)) out.add(n); }
  }
  return [...out];
}
const afterLoadSignals = afterLoad;
afterLoad = function () {
  const r = afterLoadSignals();
  if (!G.signals) { G.signals = G.vehicles.some(v => v.type === 'tag') ? oldAutoSignals() : []; secOf = null; }
  return r;
};

// Trains that wait at a red signal for a long time are most likely waiting for each other: say so, with a tip.
const monthlySignals = monthly;
monthly = function () {
  const r = monthlySignals();
  const long = G.vehicles.filter(v => v.type === 'tag' && !v.own && v.redSince != null && G.day - v.redSince > 25 && !v.stuckNote);
  if (long.length) {
    for (const v of long) v.stuckNote = true;
    toast(`🚦 ${long.map(v => esc(v.name)).join(', ')} ${long.length === 1 ? 'has' : 'have'} waited at a red signal for a long time – trains may be waiting for each other. Tip: on double track put an ❌ X-over in front of each station, and on single track a passing loop with room for a whole train.`, 12000, long.slice(0, 3).map(vehGo));
  }
  return r;
};
