'use strict';
// ===================== 👥 Staff: managers who make the company better =====================
// Hire managers at the head office. Each one gives a bonus, is paid a wage every month and gets better with the
// years (level 1–3: up after 5 and 10 years, or sooner on a training course). How many you can have depends on
// the head office: steps 1–3 give 1 place, 4–6 give 2, 7–9 give 3 and 10–11 give 4.

for (const k of ['staff', 'staffHunt']) if (!SHARED_KEYS.includes(k)) SHARED_KEYS.push(k);
const STAFF = {
  assistant: { n: 'Assistant',        i: '🗂️', wage: 12000, d: lv => `Looks for staff when you ask: ${2 + lv} applicants in ${HUNT_DAYS[lv]} days, for the jobs you need most${lv >= 3 ? ' – some with experience (level 2 and 3)' : lv >= 2 ? ' – one with experience (level 2)' : ''}. Hire the assistant first; it does not take a place` },
  service:  { n: 'Customer Service Manager', i: '💬', wage: 18000, d: lv => `Your stops and stations rate ${[0, 10, 20, 30, 40][lv]}% better – where you and the rival pick up at the same industry, you get more of the cargo` },
  workshop: { n: 'Workshop Manager', i: '🔧', wage: 20000, d: lv => `Repairs ${[0, 15, 20, 25, 30][lv]}% cheaper and faster; old vehicles break down less often` },
  traffic:  { n: 'Traffic Manager',  i: '🚦', wage: 22000, d: lv => `Shorter stops at stations (${[0, 15, 25, 35, 45][lv]}%); trains find a way round sooner at red signals` },
  finance:  { n: 'Finance Manager',  i: '📊', wage: 18000, d: lv => `Loan interest ${6 - lv}% instead of 6%; a report each New Year on the lines that lose money` },
  builder:  { n: 'Building Manager', i: '🏗️', wage: 20000, d: lv => `Track, roads, tram track, canals and bridges ${[0, 10, 15, 20, 25][lv]}% cheaper` },
  land:     { n: 'Land Manager',     i: '🗺️', wage: 16000, d: lv => `Land ${[0, 10, 15, 20, 25][lv]}% cheaper, and an extra 🎫 land permit every 8 years` },
  sales:    { n: 'Sales Manager',    i: '🤝', wage: 18000, d: lv => `${[0, 5, 8, 10, 12][lv]}% better pay for freight delivered to industries` },
};
const STAFF_FIRST = ['Alice', 'Ben', 'Clara', 'David', 'Emma', 'Frank', 'Grace', 'Henry', 'Ida', 'Jack', 'Karin', 'Leo', 'Maya', 'Nils', 'Olivia', 'Peter', 'Rosa', 'Sam', 'Tara', 'Victor'];
const STAFF_LAST = ['Archer', 'Brooks', 'Carter', 'Dalton', 'Ellis', 'Fowler', 'Grant', 'Hale', 'Irving', 'Jensen', 'Keller', 'Lund', 'Moss', 'Norris', 'Olsen', 'Price', 'Reed', 'Stone', 'Turner', 'Ward'];
const staffList = () => G.staff || (G.staff = []);
const staffLv = role => { const s = staffList().find(q => q.role === role); return s ? s.level : 0; };
const staffWage = s => Math.round(STAFF[s.role].wage * [0, 1, 1.5, 2.2, 3][s.level] / 100) * 100;
const staffUsed = () => staffList().filter(s => s.role !== 'assistant').length; // the assistant sits at the front desk, not in a place
const staffPlaces = () => { if (G.hqMap == null && !G.prop) return 0; const st = hqStep(); return (st >= 10 ? 4 : st >= 7 ? 3 : st >= 4 ? 2 : 1) + (typeof officeStaff === 'function' ? officeStaff() : 0); }; // + 1 for every small office
const staffCourse = s => staffWage(s) * 2;
// Level 4: every place beyond the 7 jobs (more offices than there are jobs) lets one manager take a 4th course.
const staffL4Free = () => Math.max(0, staffPlaces() - (Object.keys(STAFF).length - 1)) - staffList().filter(s => s.level >= 4).length;
const staffMaxLv = s => s.level >= 4 || (s.role !== 'assistant' && staffL4Free() > 0) ? 4 : 3;
// the bonuses, used round the game
const staffRepairF = () => [1, 0.85, 0.8, 0.75, 0.7][staffLv('workshop')];
const staffWearF = () => [1, 0.8, 0.65, 0.5, 0.4][staffLv('workshop')];
const staffStopF = () => [1, 0.85, 0.75, 0.65, 0.55][staffLv('traffic')];
const staffRate = () => 0.06 - 0.01 * staffLv('finance');
const staffBuildF = () => [1, 0.9, 0.85, 0.8, 0.75][staffLv('builder')];
const staffLandF = () => [1, 0.9, 0.85, 0.8, 0.75][staffLv('land')];
const staffSalesF = () => [1, 1.05, 1.08, 1.1, 1.12][staffLv('sales')];

// a candidate for a job: a face, a name and a wage
function staffCandidate(role, k = 0) {
  const h = ((G.day / 30) | 0) * 31 + role.length * 7 + staffList().length * 13 + k * 17, lv = k === 1 && staffLv('assistant') >= 2 ? 2 : 1;
  return { role, name: STAFF_FIRST[h % STAFF_FIRST.length] + ' ' + STAFF_LAST[(h * 7 + 3) % STAFF_LAST.length], face: (h * 11) % (typeof PEOPLE !== 'undefined' ? PEOPLE.length : 40), level: lv, hired: G.day - (lv - 1) * 5 * 360 };
}
// Everyone you see is a different person: no applicant has the face (or the name) of the CEO, of your staff or of
// another applicant. The assistant finds 3 applicants for each job, 4 at level 2 and 5 at level 3.
const staffAppN = () => 2 + Math.max(1, staffLv('assistant'));
function staffAllApplicants() {
  const P = typeof PEOPLE !== 'undefined' ? PEOPLE.length : 40, L = staffList();
  const faces = new Set([G.ceo ? G.ceo.face : -1, ...L.map(s => s.face)]), names = new Set(L.map(s => s.name)), out = {};
  // only the jobs that are free: so there are faces enough (40) for everyone
  for (const role of Object.keys(STAFF).filter(r => !L.some(s => s.role === r))) out[role] = Array.from({ length: role === 'assistant' ? 1 : staffAppN() }, (_, k) => {
    const c = staffCandidate(role, k);
    for (let j = 0; j < P && faces.has(c.face); j++) c.face = (c.face + 7) % P;
    for (let j = 1; j < 40 && names.has(c.name); j++) c.name = STAFF_FIRST[(j * 5 + k) % STAFF_FIRST.length] + ' ' + c.name.split(' ').slice(1).join(' ');
    faces.add(c.face); names.add(c.name); return c;
  });
  return out;
}
// ---------- 🔎 the assistant looks for staff ----------
// You ask the assistant to search. After some days (70, 50 or 30 by level) a few people come: two for the job the
// assistant thinks you need most and one each for the next ones. A better assistant finds more and better people.
const HUNT_DAYS = [0, 70, 50, 30, 30];
const staffHunt = () => G.staffHunt || null;
// You can only take on staff when the company can carry them: at least 20 vehicles, and last year's income at least
// 10 times what the staff would cost in a year (with the new person).
const STAFF_MIN_VEH = 20, STAFF_INC_X = 10;
function staffAfford(wage) {
  const n = G.vehicles.filter(v => !v.own).length, H = G.finHist || [], inc = H.length ? H[H.length - 1].inc || 0 : 0;
  const cost = staffList().reduce((a, s) => a + staffWage(s), 0) + (wage || 0), need = cost * STAFF_INC_X;
  if (n < STAFF_MIN_VEH) return { ok: false, why: `You need at least ${STAFF_MIN_VEH} vehicles before you take on staff (you have ${n}).` };
  if (inc < need) return { ok: false, why: `Last year's income (${fmt(inc)}) must be at least ${STAFF_INC_X} times what the staff cost a year – ${fmt(need)} with the new person.` };
  return { ok: true, why: '' };
}
const staffNextWage = () => { const L = staffList(), w = Object.keys(STAFF).filter(r => r !== 'assistant' && !L.some(s => s.role === r)).map(r => STAFF[r].wage); return w.length ? Math.min(...w) : 0; };
function staffNeeds() { // the free jobs, the one you need most first, with the assistant's reason
  const L = staffList(), free = Object.keys(STAFF).filter(r => r !== 'assistant' && !L.some(s => s.role === r));
  const n = typeof vcapCount === 'function' ? vcapCount() : 0, m = typeof vcapMax === 'function' ? vcapMax() : 999, lv = typeof vcapLv === 'function' ? vcapLv() : 0;
  const mine = G.vehicles.filter(v => !v.own), old = mine.filter(v => (G.day - (v.built || G.day)) / 360 >= 12).length, trains = mine.filter(v => v.type === 'tag').length;
  const rival = typeof activeRivals === 'function' && activeRivals().length > 0;
  const why = {
    land: n >= m * 0.6 && lv < 2 ? [100, `you run ${n} of ${m} vehicles – with a Land Manager you can raise the limit`] : lv === 0 ? [70, 'with a Land Manager you can grow past 50 vehicles later on'] : [G.land ? 30 : 15, 'land gets cheaper, and an extra 🎫 permit now and then'],
    traffic: n >= m * 0.6 && lv >= 2 ? [95, `you run ${n} of ${m} vehicles – past 150 you need a Traffic Manager`] : [trains >= 5 ? 45 : 20, trains >= 5 ? `you have ${trains} trains – shorter stops keep them moving` : 'shorter stops at stations'],
    finance: G.loan > 0 ? [20 + Math.min(40, G.loan / 10000), `you owe the bank ${fmt(G.loan)} – the interest gets lower`] : [10, 'a yearly report on the lines that lose money'],
    workshop: old >= 5 ? [50, `${old} of your vehicles are old – fewer breakdowns, cheaper repairs`] : [25, 'cheaper repairs and fewer breakdowns'],
    service: rival ? [45, 'the rival competes with you for cargo – better rated stations win more of it'] : [18, 'your stops and stations rate better'],
    builder: [25, 'track, roads and bridges get cheaper'],
    sales: [mine.length >= 10 ? 30 : 15, 'better pay for freight'],
  };
  return free.map(r => ({ r, s: why[r][0], why: why[r][1] })).sort((a, b) => b.s - a.s);
}
function staffHuntMake() {
  const alv = staffLv('assistant'), need = staffNeeds(), want = [];
  if (need.length) { want.push(need[0].r, need[0].r); for (let k = 1; want.length < 2 + alv && k < need.length; k++) want.push(need[k].r); }
  const P = typeof PEOPLE !== 'undefined' ? PEOPLE.length : 40, L = staffList();
  const faces = new Set([G.ceo ? G.ceo.face : -1, ...L.map(s => s.face)]), names = new Set(L.map(s => s.name));
  const list = want.map((role, k) => {
    const c = staffCandidate(role, k + 3); c.level = alv >= 3 && k === 0 ? 3 : (alv >= 2 && k === 1) || (alv >= 3 && k === 2) ? 2 : 1;
    for (let j = 0; j < P && faces.has(c.face); j++) c.face = (c.face + 7) % P;
    for (let j = 1; j < 40 && names.has(c.name); j++) c.name = STAFF_FIRST[(j * 5 + k) % STAFF_FIRST.length] + ' ' + c.name.split(' ').slice(1).join(' ');
    faces.add(c.face); names.add(c.name); return c;
  });
  return { ready: Math.floor(G.day) + HUNT_DAYS[alv], list, top: need[0] ? need[0].r : null, why: need[0] ? need[0].why : '' };
}
const staffHuntTick = tick;
tick = function (dt) {
  staffHuntTick(dt);
  const H = G && G.staffHunt; if (H && !H.told && G.day >= H.ready) { H.told = true; const a = staffList().find(s => s.role === 'assistant'); toast(`🗂️ ${a ? esc(a.name) : 'Your assistant'} has found ${H.list.length} people for you – see 👥 Staff`, 5000); }
};
const staffApplicants = role => staffAllApplicants()[role] || [];
function openStaff() {
  openPage('👥 Staff', () => {
    const L = staffList(), places = staffPlaces(), free = places - staffUsed(), hasAsst = L.some(s => s.role === 'assistant');
    const card = s => { const S = STAFF[s.role], yrs = Math.floor((G.day - s.hired) / 360); return `<div class="box" style="display:flex;gap:10px;align-items:flex-start"><img src="${faceUrl(s.face, 2)}" style="width:56px;height:63px;image-rendering:pixelated;border-radius:4px;border:2px solid #c8a040">
      <div style="flex:1"><b>${S.i} ${S.n}</b><div class="row" style="margin:2px 0">${esc(s.name)} · level ${s.level} of ${staffMaxLv(s)} · ${yrs} year${yrs === 1 ? '' : 's'} with you</div>
      <div class="row muted" style="font-size:12px">${S.d(s.level)}</div><div class="row muted" style="font-size:12px">Wage ${fmt(staffWage(s))}/yr${s.level < 3 ? ` · level ${s.level + 1} after ${s.level * 5} years` : ''}</div>
      <div class="row grid">${s.level < staffMaxLv(s) ? `<button class="chip" data-a="course" data-v="${s.role}" ${G.money < staffCourse(s) ? 'disabled style="opacity:.5"' : ''}>🎓 Course – ${fmt(staffCourse(s))}</button>` : ''}<button class="chip" data-a="fire" data-v="${s.role}">👋 Let go (${fmt(Math.round(staffWage(s) / 2))})</button></div></div></div>`; };
    const H = staffHunt(), asst = L.find(s => s.role === 'assistant'), hunting = H && G.day < H.ready, found = H && !hunting ? H.list.filter(c => !L.some(s => s.role === c.role)) : [];
    return {
      html: `<div class="row muted">Managers make the company better. Each one is paid a wage and gets better with the years. The head office has room for <b>${places}</b> (a bigger head office gives more room: steps 4, 7 and 10).</div>
      ${staffL4Free() > 0 ? `<div class="row acc">🎓 You have more offices than jobs: ${staffL4Free()} of your managers can take a 4th course (level 4).</div>` : ''}
      ${L.filter(q => q.role === 'assistant').map(card).join('') || '<div class="box"><p class="mut">No staff yet.</p></div>'}
      <div class="row"><b>Hire${free > 0 ? ` – ${free} place${free === 1 ? '' : 's'} free` : ''}</b></div>
      ${places === 0 ? '<div class="row neg">Place your head office first.</div>' : free <= 0 ? '<div class="row neg">The head office is full – upgrade it under 🏠 Properties for more room.</div>' : ''}
      ${hasAsst ? '' : '<div class="row acc">🗂️ First hire an assistant – the assistant finds the applicants for every other job.</div>'}
      ${(() => { const a = staffAfford(hasAsst ? staffNextWage() : STAFF.assistant.wage); return a.ok ? '' : `<div class="row neg">💶 ${a.why}</div>`; })()}
      ${hasAsst && found.length && H.top && found.some(c => c.role === H.top) ? `<div class="row acc">🗂️ ${esc(asst.name)}: “I think you need a ${STAFF[H.top].i} ${STAFF[H.top].n} – ${esc(H.why)}.”</div>` : ''}
      <div class="list">${(hasAsst ? found.map((c, k) => [c, 'h:' + H.list.indexOf(c)]) : staffApplicants('assistant').map((c, k) => [c, 'assistant:' + k])).map(([c, v]) => { const r = c.role, S = STAFF[r], full = (r !== 'assistant' && free <= 0) || !staffAfford(staffWage(c)).ok; return `<button data-a="hire" data-v="${v}" ${full || places === 0 ? 'disabled style="opacity:.5"' : ''} style="display:flex;gap:8px;align-items:center;text-align:left"><img src="${faceUrl(c.face, 2)}" style="width:36px;height:40px;image-rendering:pixelated;border-radius:3px"><span style="flex:1"><b>${S.i} ${S.n}</b>${r === (H && H.top) ? ' <small class="acc">👍 recommended</small>' : ''}${c.level > 1 ? ' <small class="acc">⭐ level ' + c.level + '</small>' : ''}<br><small class="muted">${esc(c.name)} · ${S.d(c.level)}</small></span><span>${fmt(staffWage(c))}/yr</span></button>`; }).join('')}</div>
      ${!hasAsst ? '' : hunting ? `<div class="row muted">🔎 ${esc(asst.name)} is looking for staff – ready in ${Math.max(1, Math.ceil(H.ready - G.day))} day${Math.ceil(H.ready - G.day) <= 1 ? '' : 's'}.</div>`
        : staffNeeds().length ? `<button class="chip on" data-a="hunt" ${staffAfford(staffNextWage()).ok ? '' : 'disabled style="opacity:.5"'}>🔎 ${found.length ? 'Search again' : 'Ask ' + esc(asst.name) + ' to find staff'} (${HUNT_DAYS[asst.level]} days)</button>` : '<div class="row muted">Every job is filled.</div>'}
      ${L.filter(q => q.role !== 'assistant').map(card).join('')}
      ${typeof capHtml === 'function' ? capHtml() : ''}
      ${typeof crewHtml === 'function' ? crewHtml() : ''}`,
      h: {
        hire: v => { const [r, k] = v.split(':'); if (!staffPlaces()) return toast('Place your head office first'); if (r !== 'assistant' && !staffList().some(s => s.role === 'assistant')) return toast('🗂️ Hire an assistant first'); if (r !== 'assistant' && staffUsed() >= staffPlaces()) return toast('No room – upgrade the head office'); const c = r === 'h' ? (staffHunt() || { list: [] }).list[+k] : staffApplicants(r)[+k || 0]; if (!c || staffList().some(s => s.role === c.role)) return; const af = staffAfford(staffWage(c)); if (!af.ok) return toast('💶 ' + af.why, 5000); c.hired = G.day - (c.level - 1) * 5 * 360; staffList().push(c); toast(`👥 ${c.name} is your new ${STAFF[c.role].n}!`); },
        hunt: () => { if (!staffList().some(s => s.role === 'assistant')) return; const af = staffAfford(staffNextWage()); if (!af.ok) return toast('💶 ' + af.why, 5000); G.staffHunt = staffHuntMake(); const a = staffList().find(s => s.role === 'assistant'); toast(`🔎 ${esc(a.name)} starts looking – back in ${HUNT_DAYS[a.level]} days`, 3500); },
        cap: () => { if (typeof capUp === 'function') capUp(); },
        course: r => { const s = staffList().find(q => q.role === r); if (!s || s.level >= staffMaxLv(s)) return; const c = staffCourse(s); if (G.money < c) return toast('Not enough money'); spend(c); s.level++; s.hired = Math.min(s.hired, G.day - (s.level - 1) * 5 * 360); toast(`🎓 ${s.name} is now level ${s.level}`); },
        fire: r => { const s = staffList().find(q => q.role === r); if (!s) return; spend(Math.round(staffWage(s) / 2)); G.staff = staffList().filter(q => q !== s); toast(`👋 ${s.name} has left the company`); },
      },
    };
  });
}
// wages every month, and a step up after 5 and 10 years
const staffMonthly = monthly;
monthly = function () {
  const r = staffMonthly();
  for (const s of staffList()) {
    const w = staffWage(s) / 12; spend(w); yrData().run += w;
    const yrs = (G.day - s.hired) / 360; if (s.level < 3 && yrs >= s.level * 5) { s.level++; toast(`⭐ ${s.name}, your ${STAFF[s.role].n}, is now level ${s.level}`, 4000); }
  }
  // the land manager: an extra land permit every 8 years
  if (staffLv('land') && G.land && typeof givePermit === 'function') { const L = G.land; if (L.chiefPermit == null) L.chiefPermit = curYear() + 8; if (curYear() >= L.chiefPermit) { L.chiefPermit = curYear() + 8; givePermit('your Land Manager found some'); } }
  return r;
};
// the finance manager's New Year report: the lines that lost money
const staffYearly = yearly;
yearly = function () {
  const r = staffYearly();
  if (staffLv('finance')) { const bad = G.vehicles.filter(v => !v.own && v.profitLast < 0).sort((a, b) => a.profitLast - b.profitLast).slice(0, 3); if (bad.length) toast(`📊 Your Finance Manager: ${bad.map(v => `${esc(v.name)} lost ${fmt(-Math.round(v.profitLast))}`).join(', ')} last year`, 7000, bad.map(vehGo)); }
  return r;
};
// building costs less with a building manager
const staffBuildCost = buildCost;
buildCost = function (kind, i) { const c = staffBuildCost(kind, i); return c > 0 && ['road', 'tram', 'canal', 'canal1', 'maglev'].includes(kind) ? Math.round(c * staffBuildF()) : c; };
const staffRailPlan = railPlan;
railPlan = function (tiles) { const p = staffRailPlan(tiles), f = staffBuildF(); if (f < 1) for (const q of p) if (q.cost > 0) q.cost = Math.round(q.cost * f); return p; };

// the customer service manager: your stations rate better where you and the rival share an industry
if (typeof stRating === 'function') { const staffRating = stRating; stRating = function (s) { const r = staffRating(s); return s.own ? r : r * [1, 1.1, 1.2, 1.3, 1.4][staffLv('service')]; }; }

// ---------- 🧑‍✈️ the crews: everybody who drives, fires, conducts, sails and flies for you ----------
// The wages are the part of each vehicle's running cost that goes to its crew (about half of it), shared out by role.
const CREW_SHARE = 0.5;
const CREW_ROLES = {
  busdrv: ['🚌', 'Bus drivers', 1], tramdrv: ['🚋', 'Tram drivers', 1], truckdrv: ['🚚', 'Truck drivers', 1],
  traindrv: ['🚂', 'Train drivers', 1.2], fireman: ['🔥', 'Firemen (steam)', 0.8], conductor: ['🎫', 'Conductors', 0.8],
  captain: ['⚓', 'Ship captains', 1.6], deckhand: ['🧑‍🔧', 'Deckhands', 0.8], steward: ['🛎️', 'Stewards', 0.7],
  pilot: ['🧑‍✈️', 'Pilots', 2], cabin: ['💺', 'Cabin crew', 0.8],
};
function crewOf(v) { // [[role, people], …]
  if (v.type === 'buss') return [['busdrv', 1]];
  if (v.type === 'sparv') return [['tramdrv', 1]];
  if (isTruck(v)) return [['truckdrv', 1]];
  if (v.type === 'tag') { const L = locoOf(v), c = [['traindrv', 1]]; if (L.kind === 'steam') c.push(['fireman', 1]); if (v.cargo === 'pass') c.push(['conductor', v.wagons > 4 ? 2 : 1]); return c; }
  return [];
}
function crewOfLine(L) {
  const m = lineModel(L);
  if (L.kind === 'ship') { const c = [['captain', 1], ['deckhand', isSmallBoat(lineModelKey(L)) ? 2 : 6]]; if (L.cargo === 'pass') c.push(['steward', Math.max(1, Math.round(m.cap / 60))]); return c; }
  return [['pilot', 2], ['cabin', L.cargo === 'pass' ? Math.max(1, Math.ceil(m.cap / 40)) : 0]];
}
function crewHtml() {
  const T = {}, add = (crew, run) => { const w = crew.reduce((s, [r, n]) => s + CREW_ROLES[r][2] * n, 0) || 1; for (const [r, n] of crew) { if (!n) continue; const e = T[r] || (T[r] = { n: 0, cost: 0 }); e.n += n; e.cost += run * CREW_SHARE * CREW_ROLES[r][2] * n / w; } };
  for (const v of G.vehicles) if (!v.own) add(crewOf(v), runOf(v));
  if (typeof lines === 'function') for (const L of lines()) add(crewOfLine(L), lineRun(L));
  const deps = (G.depots || []).length, mech = deps * 2, rep = Math.round((yrData().rep || 0));
  const rows = Object.keys(CREW_ROLES).filter(r => T[r]).map(r => { const R = CREW_ROLES[r], e = T[r]; return `<tr><td>${R[0]} ${R[1]}</td><td>${e.n}</td><td>${fmt(e.cost / e.n)}</td><td>${fmt(e.cost)}</td></tr>`; });
  const people = Object.values(T).reduce((s, e) => s + e.n, 0) + mech, cost = Object.values(T).reduce((s, e) => s + e.cost, 0);
  return `<div class="row" style="margin-top:8px"><b>🧑‍✈️ Crews and workers</b></div>
    <div class="row muted" style="font-size:13px">Everybody you need to run your vehicles. Their wages are part of the vehicles' running costs (about half), so they are already paid.</div>
    ${rows.length || mech ? `<table class="fintab"><tr><th></th><th>People</th><th>Wage each/yr</th><th>All/yr</th></tr>${rows.join('')}
      ${mech ? `<tr><td>🔧 Mechanics (2 per depot)</td><td>${mech}</td><td colspan="2">paid through the repair bills – ${fmt(rep)} this year</td></tr>` : ''}
      <tr><td><b>All</b></td><td><b>${people}</b></td><td></td><td><b>${fmt(cost)}</b></td></tr></table>` : '<div class="row muted">No vehicles yet – nobody to hire.</div>'}`;
}
