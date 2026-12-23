'use strict';
// Undo: after every build (track, road, station, depot, switch, X-over, demolish) an ↩️ button shows for a
// while, with the number of builds it can take back (the last 3, newest first). Each tap puts the map back as it
// was before that build and gives the money back.

const UNDO_SECONDS = 30, UNDO_STEPS = 3; // seconds after the last build or undo
let undoSnap = null, undoOld = [], undoTimer = 0; // undoSnap = the newest, undoOld = those before it

const deepCopy = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

function takeUndoSnap() {
  return {
    terrain: G.terrain.slice(), road: G.road.slice(), rail: G.rail.slice(),
    towns: deepCopy(G.towns.map(t => Object.assign({}, t, { _lb: null }))),
    inds: deepCopy(G.inds),
    stations: deepCopy(G.stations.map(s => Object.assign({}, s, { want: null }))),
    sites: deepCopy(G.sites), depots: deepCopy(G.depots), tunnels: deepCopy(G.tunnels || []), wire: (G.wire || []).slice(), sigDir: Object.assign({}, G.sigDir || {}), buslane: (G.buslane || []).slice(), signals: (G.signals || []).slice(), squares: deepCopy(G.squares || []),
    game: G, money: G.money, vehIds: new Set(G.vehicles.filter(v => !v.own).map(v => v.id)),
  };
}

// Wrap a build function: if it spent money, remember how things were before it.
function undoable(fn) {
  return function (...args) {
    if (!G) return fn.apply(this, args);
    const snap = takeUndoSnap(), r = fn.apply(this, args);
    const cost = snap.money - G.money;
    if (cost > 0) { snap.cost = cost; if (undoSnap && undoSnap.game === G) undoOld.push(undoSnap); else undoOld = []; undoOld = undoOld.slice(1 - UNDO_STEPS); undoSnap = snap; undoTimer = UNDO_SECONDS; showUndo(); }
    return r;
  };
}

// Why the last build cannot be undone any more, or '' if it can.
function undoBlocked(s) {
  if (G.vehicles.some(v => !v.own && !s.vehIds.has(v.id))) return 'a vehicle was bought after it';
  if (G.stations.some(st => st.own && !s.stations.some(o => o.id === st.id))) return 'the rival has built since';
  const stIds = new Set(s.stations.map(st => st.id));
  for (const v of G.vehicles) {
    if ((v.orders || []).some(id => !stIds.has(id))) return v.name + ' has a route to it';
    if (v.state === 'depot') continue;
    const spots = [[v.px, v.py]];
    if (v.type === 'tag') for (let k = 1; k <= v.wagons + 1; k++) { const p = trailPoint(v, k * WAGON_GAP); spots.push([p.x / TS, p.y / TS]); }
    for (const [x, y] of spots) {
      const tx = Math.floor(x), ty = Math.floor(y); if (!inb(tx, ty)) continue;
      const i = idx(tx, ty), net = VT[v.type].net;
      if (net === 'rail' ? (G.rail[i] && !s.rail[i]) : (G.road[i] && !s.road[i])) return v.name + ' is on it';
    }
  }
  return '';
}

function doUndo() {
  const s = undoSnap; if (!s || !G || s.game !== G) return hideUndo();
  const why = undoBlocked(s);
  if (why) { toast('Cannot undo – ' + why); return hideUndo(); }
  G.terrain = s.terrain; G.road = s.road; G.rail = s.rail;
  G.towns = s.towns; for (const t of G.towns) townData(t);
  G.inds = s.inds; G.sites = s.sites; G.depots = s.depots; G.squares = s.squares; G.tunnels = s.tunnels; G.wire = s.wire; G.sigDir = s.sigDir || {}; G.buslane = s.buslane || []; G.signals = s.signals || []; secOf = null;
  G.stations = s.stations;
  G.money += s.cost; G.costYear -= s.cost;
  moveQueue = []; stationDraft = null; $('#banner').style.display = 'none'; $('#bannerX').textContent = 'Cancel';
  $('#nameBox').classList.add('hide');
  for (const v of G.vehicles) { v.path = null; v.pts = null; v.resSec = null; }
  secOf = null; closePanel();
  railDefaults(); rebuildOcc(); recalcCatchments(); recalcWants(); redrawAll(); updateTop();
  toast('↩️ Undone – ' + fmt(s.cost) + ' back');
  if (!undoOld.length) return hideUndo();
  undoSnap = undoOld.pop(); undoTimer = UNDO_SECONDS; showUndo();
}

function showUndo() { const b = $('#undoBtn'); b.classList.remove('hide'); b.querySelector('i').textContent = 1 + undoOld.length; }
function hideUndo() { undoSnap = null; undoOld = []; undoTimer = 0; $('#undoBtn').classList.add('hide'); }
function undoTick(dt) {
  if (!undoSnap) return;
  undoTimer -= dt; if (undoTimer <= 0 || !G || undoSnap.game !== G) hideUndo();
}
setInterval(() => undoTick(0.25), 250);

$('#undoBtn').onclick = doUndo;
commitBuild = undoable(commitBuild);
railCommit = undoable(railCommit); // also called on its own after the "This removes something" box
railCommit2 = undoable(railCommit2);
railSwitchTap = undoable(railSwitchTap);
railXoverTap = undoable(railXoverTap);
buildRailStation = undoable(buildRailStation);
buildStation = undoable(buildStation);
buildBusCentral = undoable(buildBusCentral);
buildTunnel = undoable(buildTunnel);
buildHub = undoable(buildHub);
pieceCommit = undoable(pieceCommit);
signalTap = undoable(signalTap);
buildDepot = undoable(buildDepot);
