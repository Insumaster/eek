'use strict';
// ===================== Farm industries: milk, potatoes, chicken, meat and sausages =====================
//   🐄 Cow Farm → milk → 🧀 Dairy → dairy products → towns
//   🥔 Potato Farm → potatoes → 🍞 Food Factory
//   🐔 Chicken Farm → chickens → 🔪 Slaughterhouse (pigs too) → meat → 🌭 Sausage Factory → sausages → towns
// Milk, potatoes and meat are food as well, so towns take them straight from the farm or slaughterhouse too.

Object.assign(CARGO, {
  mjolk:    { n: 'Milk',           i: '🥛', rate: 2.4, c: '#f4f4ee' },
  mejeri:   { n: 'Dairy Products', i: '🧀', rate: 2.8, c: '#f2d060' },
  potatis:  { n: 'Potatoes',       i: '🥔', rate: 2.0, c: '#b08850' },
  kyckling: { n: 'Chickens',       i: '🐔', rate: 2.4, c: '#f0ece0' },
  kott:     { n: 'Meat',           i: '🥩', rate: 2.8, c: '#c8504a' },
  korv:     { n: 'Sausages',       i: '🌭', rate: 3.0, c: '#c8703a' },
});
for (const c of ['mjolk', 'mejeri', 'potatis', 'kyckling', 'kott', 'korv']) { FREIGHT.push(c); VT.lastbil.cargos.push(c); VT.tag.cargos.push(c); }
Object.assign(IND, {
  kofarm:       { n: 'Cow Farm',        i: '🐄', prod: 'mjolk',    acc: [],                 col: '#6a8a3a' },
  mejerifabrik: { n: 'Dairy',           i: '🧀', prod: 'mejeri',   acc: ['mjolk'],          col: '#9aa4ae' },
  potatisfarm:  { n: 'Potato Farm',     i: '🥔', prod: 'potatis',  acc: [],                 col: '#7a5a3a' },
  kycklingfarm: { n: 'Chicken Farm',    i: '🐔', prod: 'kyckling', acc: [],                 col: '#8a7a50' },
  slakteri:     { n: 'Slaughterhouse',  i: '🔪', prod: 'kott',     acc: ['gris', 'kyckling'], col: '#8c8a80' },
  korvfabrik:   { n: 'Sausage Factory', i: '🌭', prod: 'korv',     acc: ['kott'],           col: '#8a5a40' },
});
IND.kvarn.acc.push('potatis');                             // the food factory takes potatoes too
Object.assign(TOWN_TAKES, { mjolk: 2, mejeri: 2, potatis: 2, kott: 4, korv: 2 });
Object.assign(PAD, { kofarm: '#6a9a3a', mejerifabrik: '#9a968c', potatisfarm: null, kycklingfarm: '#8a7a50', slakteri: '#8c8a80', korvfabrik: '#8a7a68' });
Object.assign(SMOKE, { mejerifabrik: [[0.62, -0.62, 50]], slakteri: [[-0.62, -0.62, 44]], korvfabrik: [[-0.6, -0.6, 52], [0.5, -0.7, 30]] });
// the extra 5 industries of every map, now with the new farms
REGION_EXTRA.splice(0, 9,
  ['skog', 'skog', 'sagverk', 'kofarm', 'mejerifabrik'],               // North-West
  ['jarngruva', 'jarngruva', 'kolgruva', 'skog', 'kycklingfarm'],       // North
  ['oljekalla', 'jarngruva', 'kofarm', 'gris', 'potatisfarm'],          // North-East
  ['kofarm', 'kofarm', 'potatisfarm', 'kycklingfarm', 'kycklingfarm'],  // West: farms only
  ['kofarm', 'mejerifabrik', 'potatisfarm', 'kycklingfarm', 'slakteri'], // Heartland: every chain complete
  ['oljekalla', 'oljekalla', 'potatisfarm', 'slakteri', 'korvfabrik'],  // East
  ['skog', 'skog', 'pappersbruk', 'kycklingfarm', 'gard'],              // South-West
  ['jarngruva', 'kolgruva', 'slakteri', 'korvfabrik', 'kycklingfarm'],  // South
  ['oljekalla', 'kofarm', 'mejerifabrik', 'gris', 'potatisfarm'],       // South-East
);

// ---------- the look ----------
function cow(g, u, v) {
  const [x, y] = P(u, v, 2.5);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 1, y + 2, 3.4, 1.3, 0, 0, 7); g.fill();
  g.fillStyle = '#f4f2ea'; g.fillRect(x - 3, y - 2, 6, 3); g.fillStyle = '#222'; g.fillRect(x - 2, y - 2, 2, 1.5); g.fillRect(x + 1, y - 1, 1.5, 1.2);
  g.fillStyle = '#f4f2ea'; g.fillRect(x + 3, y - 3, 2, 2); g.fillStyle = '#333'; g.fillRect(x - 2.5, y + 1, 1, 1.5); g.fillRect(x + 1.5, y + 1, 1, 1.5);
}
function hen(g, u, v) { const [x, y] = P(u, v, 1); g.fillStyle = '#fbfaf2'; g.beginPath(); g.ellipse(x, y, 1.6, 1.1, 0, 0, 7); g.fill(); g.fillStyle = '#d83a2a'; g.fillRect(x + 1, y - 1.6, 0.8, 0.8); }
const indSpriteFarms = indSprite;
indSprite = function (type) {
  if (!['kofarm', 'mejerifabrik', 'potatisfarm', 'kycklingfarm', 'slakteri', 'korvfabrik'].includes(type)) return indSpriteFarms(type);
  return sprite('i' + type, 2 * TW + 30, 210, 210 - TH - 10, g => {
    if (type === 'kofarm') {
      shadow(g, -0.85, -0.85, 0.15, -0.25, 0.3);
      block(g, -0.85, -0.85, 0.15, -0.25, 0, 15, '#a8322a');
      poly(g, [P(-0.5, -0.25, 0), P(-0.25, -0.25, 0), P(-0.25, -0.25, 10), P(-0.5, -0.25, 10)], '#f0ece0');
      roof(g, -0.88, -0.88, 0.18, -0.22, 15, 11, '#4e4640', '#a8322a', true);
      cylinder(g, 0.5, -0.65, 9, 34, '#d8d8d0', true); cylinder(g, 0.72, -0.3, 7, 26, '#c8c8c0', true);
      g.strokeStyle = '#e8e0d0'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(...P(-0.9, 0.0, 3)); g.lineTo(...P(0.9, 0.0, 3)); g.lineTo(...P(0.9, 0.9, 3)); g.stroke();
      for (const [u, v] of [[-0.6, 0.3], [-0.2, 0.55], [0.25, 0.25], [0.55, 0.65], [-0.5, 0.75]]) cow(g, u, v);
    } else if (type === 'mejerifabrik') {
      shadow(g, -0.85, -0.5, 0.35, 0.75, 0.3);
      block(g, -0.85, -0.5, 0.35, 0.75, 0, 18, '#f0ece4', '#7a9ab8');
      winY(g, -0.85, 0.35, 0.75, 3, 15, 6, 2, () => '#4a6a8a'); winX(g, -0.5, 0.75, 0.35, 3, 15, 5, 2, () => '#3a5a7a');
      roof(g, -0.89, -0.54, 0.39, 0.79, 18, 8, '#5a8ab8', '#f0ece4', true);
      block(g, -0.45, 0.73, -0.05, 0.77, 10, 5, '#3a6aa8');
      for (const [u, v] of [[0.62, -0.62], [0.62, -0.25], [0.62, 0.12]]) cylinder(g, u, v, 7, 22, '#e4e6ea', true);
      block(g, 0.5, 0.45, 0.85, 0.85, 0, 7, '#b8c0c8');
    } else if (type === 'potatisfarm') {
      shadow(g, -0.85, -0.85, -0.2, -0.3, 0.3);
      block(g, -0.85, -0.85, -0.2, -0.3, 0, 12, '#e8dcc0'); winY(g, -0.85, -0.2, -0.3, 2, 9, 3, 1, () => '#4a6080');
      roof(g, -0.88, -0.88, -0.17, -0.27, 12, 9, '#6a4a3a', '#e8dcc0', false);
      block(g, 0.1, -0.85, 0.75, -0.4, 0, 9, '#8a6a4a'); roof(g, 0.07, -0.88, 0.78, -0.37, 9, 6, '#5a5a62', '#8a6a4a', true);
      for (let k = 0; k < 5; k++) block(g, -0.7 + k * 0.12, 0.62, -0.62 + k * 0.12, 0.72, 0, 3, '#b08850', '#c8a068');
      block(g, 0.35, 0.3, 0.75, 0.55, 0, 5, '#a0703a', '#c8a068');
    } else if (type === 'kycklingfarm') {
      for (const v0 of [-0.85, -0.35]) { shadow(g, -0.9, v0, 0.6, v0 + 0.32, 0.2); block(g, -0.9, v0, 0.6, v0 + 0.32, 0, 7, '#f4f0e6'); roof(g, -0.92, v0 - 0.02, 0.62, v0 + 0.34, 7, 5, '#b84a34', '#f4f0e6', true); winY(g, -0.9, 0.6, v0 + 0.32, 2, 5, 6, 1, () => '#c8b878'); }
      cylinder(g, 0.8, -0.6, 6, 24, '#c8c8c0', true);
      for (const [u, v] of [[-0.6, 0.3], [-0.4, 0.45], [-0.1, 0.35], [0.15, 0.55], [0.4, 0.3], [0.6, 0.6], [-0.3, 0.7], [0.0, 0.8]]) hen(g, u, v);
      g.strokeStyle = '#e8e0d0'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(...P(-0.85, 0.15, 2.5)); g.lineTo(...P(0.85, 0.15, 2.5)); g.lineTo(...P(0.85, 0.9, 2.5)); g.stroke();
    } else if (type === 'slakteri') {
      block(g, -0.68, -0.68, -0.56, -0.56, 0, 44, '#8a8a88');
      shadow(g, -0.9, -0.45, 0.55, 0.75, 0.3);
      block(g, -0.9, -0.45, 0.55, 0.75, 0, 16, '#e0dcd4', '#9a9a98');
      winY(g, -0.9, 0.55, 0.75, 3, 13, 6, 1, () => '#3a4a5a');
      for (const u of [-0.2, 0.1, 0.4]) poly(g, [P(0.55, u - 0.1, 0), P(0.55, u + 0.1, 0), P(0.55, u + 0.1, 9), P(0.55, u - 0.1, 9)], '#4a5058');
      block(g, -0.9, -0.45, 0.55, 0.75, 16, 2, '#b8b4ac');
      block(g, 0.6, -0.8, 0.9, -0.45, 0, 9, '#c8c8c8', '#e0e0e0'); block(g, 0.6, -0.4, 0.9, -0.15, 0, 9, '#c8c8c8', '#e0e0e0');
    } else if (type === 'korvfabrik') {
      for (const [u, v, h] of [[-0.6, -0.6, 52], [0.5, -0.7, 30]]) block(g, u - 0.06, v - 0.06, u + 0.06, v + 0.06, 0, h, '#7a3a2a');
      shadow(g, -0.85, -0.45, 0.45, 0.75, 0.3);
      block(g, -0.85, -0.45, 0.45, 0.75, 0, 18, '#a8583a', '#6a5a50');
      winY(g, -0.85, 0.45, 0.75, 3, 15, 6, 2, () => '#f2d488'); winX(g, -0.45, 0.75, 0.45, 3, 15, 5, 2, () => '#e8c878');
      roof(g, -0.89, -0.49, 0.49, 0.79, 18, 8, '#4e4640', '#a8583a', true);
      block(g, -0.35, 0.73, 0.05, 0.77, 9, 5, '#f4f0e0');
      const [sx0, sy0] = P(-0.15, 0.77, 11.5); g.fillStyle = '#c8703a'; g.beginPath(); g.ellipse(sx0, sy0, 4, 1.4, 0, 0, 7); g.fill();
      block(g, 0.55, 0.2, 0.85, 0.75, 0, 12, '#8a8a88'); roof(g, 0.52, 0.17, 0.88, 0.78, 12, 6, '#5a5a62', '#8a8a88', true);
    }
  });
};
