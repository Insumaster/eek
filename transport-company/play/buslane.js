'use strict';
// ===================== Bus lanes =====================
// In busy towns the cars slow down buses and trucks on the town streets. Paint a 🟥 bus lane on a street
// (Road → Bus lane, drag along it) and buses drive past the queue in their own dark red lane at full speed.

COST.buslane = 300;
const BUSY_TOWN = 1500;          // towns with this many people get queues
function laneSet() {
  const a = G.buslane || (G.buslane = []);
  if (laneSet.c && laneSet.a === a && laneSet.n === a.length) return laneSet.c;
  laneSet.c = new Set(a); laneSet.a = a; laneSet.n = a.length; return laneSet.c;
}
const hasLane = i => laneSet().has(i);
function addLane(i) { if (!hasLane(i)) G.buslane = (G.buslane || []).concat([i]); }
function dropLane(i) { if (hasLane(i)) G.buslane = G.buslane.filter(j => j !== i); }
// A bus lane fits on a plain town street: no station, depot, tunnel or level crossing on the tile.
function laneOk(i) { return !!G.road[i] && !G.rail[i] && !occ[i] && isTownStreet(i % N, (i / N) | 0); }

// Which town's streets a tile belongs to, and how crowded they are (cars per street tile).
function trafficAt(i) {
  const day = G.day | 0;
  if (trafficAt.day !== day || trafficAt.G !== G) {
    trafficAt.day = day; trafficAt.G = G; trafficAt.m = new Map();
    G.towns.forEach((t, ti) => {
      const pop = townPop(t); if (pop < BUSY_TOWN) return;
      const roads = townRoads(t), n = cars.filter(c => c.t === ti).length;
      const slow = Math.min(0.35, n / Math.max(1, roads.length) * 0.8); // the share of speed lost in the queue
      for (const r of roads) trafficAt.m.set(r, slow);
    });
  }
  return trafficAt.m.get(i) || 0;
}
// How fast a bus or truck gets on in town traffic (1 = free road).
function trafficFactor(v) {
  if (v.type === 'tag') return 1;
  const i = idx(Math.floor(v.px), Math.floor(v.py)), slow = trafficAt(i);
  const was = (v.status || '').startsWith('🚗');
  if (!slow || (v.type === 'buss' && hasLane(i))) { if (was) v.status = ''; return 1; }
  if (!v.status || was) v.status = '🚗 In town traffic' + (v.type === 'buss' ? ' – a bus lane would help' : '');
  return 1 - slow;
}
// Buses keep to the bus lane where there is one; the move across is smooth.
function busLaneOffset(v) {
  const want = v.type === 'buss' && hasLane(idx(Math.floor(v.px), Math.floor(v.py))) ? 0.22 : 0.08;
  v._off = v._off == null ? want : v._off + (want - v._off) * 0.12;
  return v._off;
}
// The street of a tile with a bus lane: sidewalk, a narrow bike path, the dark red bus lane and the car lanes.
function drawLaneRoad(x, y, X, Y) {
  const cx = X + 16, cy = Y + 16;
  const band = (w, col) => { sx.fillStyle = col; sx.fillRect(cx - w, cy - w, w * 2, w * 2); arms(x, y, G.road, () => sx.fillRect(-w, -16, w * 2, 16)); };
  band(13, '#c2beb2');
  sx.fillStyle = '#d8d4c8'; arms(x, y, G.road, () => { sx.fillRect(-13, -16, 0.8, 16); sx.fillRect(12.2, -16, 0.8, 16); });
  band(11.4, '#a85a44');                                   // bike path
  band(9.4, '#7a2620');                                    // bus lane
  sx.fillStyle = '#efe6d2'; arms(x, y, G.road, () => { sx.fillRect(-9.6, -16, 0.5, 16); sx.fillRect(9.1, -16, 0.5, 16); sx.fillRect(-5.9, -16, 0.9, 16); sx.fillRect(5.0, -16, 0.9, 16); });
  arms(x, y, G.road, () => { if ((x + y) % 2 === 0) { sx.fillStyle = 'rgba(255,240,220,.85)'; for (const s of [-1, 1]) { sx.fillRect(s * 7.4 - 1.2, -11, 2.4, 0.7); sx.fillRect(s * 7.4 - 1.2, -9.4, 2.4, 0.7); sx.fillRect(s * 7.4 - 1.2, -7.8, 2.4, 0.7); } } }); // "BUS" marks
  band(5.0, '#5a5a5c');                                    // car lanes
  sx.fillStyle = '#e8e6d4'; arms(x, y, G.road, () => { sx.fillRect(-0.45, -13, 0.9, 4); sx.fillRect(-0.45, -5, 0.9, 2.5); });
}
