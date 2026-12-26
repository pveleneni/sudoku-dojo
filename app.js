{
'use strict';
const $ = s => document.querySelector(s);
const E = window.SE, D = window.SD;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const fmt = ms => { if (ms == null || !isFinite(ms)) return '–'; const s = Math.round(ms / 1000); return s >= 3600 ? Math.floor(s / 3600) + ':' + p2(Math.floor(s % 3600 / 60)) + ':' + p2(s % 60) : Math.floor(s / 60) + ':' + p2(s % 60); };
const fmtS = ms => ms == null ? '–' : (ms / 1000).toFixed(1) + 's';
const dkey = (d = new Date()) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const med = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const bit = E.bit;
const SINGLES = ['Full house', 'Hidden single', 'Naked single'];

/* ---------------- technique info, targets ---------------- */
const INFO = {
  'Full house': ['A row, column or box with one empty cell takes the one missing digit.', 'Check the units around every digit you place; an 8-digit unit is a free move.'],
  'Hidden single': ['A digit has only one possible cell left in a row, column or box.', 'Cross-hatch: take one digit, look at a box and cross out the rows and columns that already hold it. Go digit by digit, boxes first, starting with the most-placed digits.'],
  'Naked single': ['A cell sees eight different digits, so only one is left for it.', 'Look at cells where the row, column and box are all crowded and count what the cell sees.'],
  'Pointing': ['Inside a box, every candidate for a digit sits in one row or column, so the digit leaves the rest of that line.', 'While cross-hatching a box, notice when a digit is squeezed into one line of the box, then sweep it out of that line.'],
  'Claiming': ['In a row or column, every candidate for a digit sits inside one box, so the digit leaves the rest of that box.', 'Check lines where a digit has only two or three spots; if they share a box, clear the box.'],
  'Naked pair': ['Two cells in a unit hold the same two candidates, so those two digits leave every other cell of that unit.', 'Look for twin two-candidate cells in the same row, column or box.'],
  'Hidden pair': ['Two digits fit only in the same two cells of a unit, so every other candidate leaves those two cells.', 'In a busy unit, note where each missing digit can go; two digits with the same two-cell footprint are the pair.'],
  'Naked triple': ['Three cells of a unit hold only three digits between them, so those digits leave the rest of the unit.', 'The cells need not hold all three digits: {12} {23} {13} is a triple too.'],
  'Hidden triple': ['Three digits are confined to the same three cells of a unit, so other candidates leave those cells.', 'Look in units with many empty cells for digits with tiny footprints that overlap.'],
  'X-Wing': ['A digit has exactly two spots in each of two rows, and those spots share the same two columns, so the digit leaves the rest of those columns. Rows and columns can swap.', 'Pick one digit and list rows where it appears exactly twice; look for two that line up.'],
  'Skyscraper': ['Two rows each have a digit exactly twice, with one end of each in the same column. One of the two other ends must be the digit, so cells seeing both lose it.', 'Like a broken X-Wing: two towers sharing a base column, tops in different columns.'],
  '2-String Kite': ['A row link and a column link on one digit each have an end in the same box. One of the far ends must be the digit, so the cell seeing both loses it.', 'Find a box where a two-spot row and a two-spot column start, then check the cell where their far ends cross.'],
  'Empty rectangle': ['In a box, a digit sits only on one row and one column of the box (an L or cross). With a two-spot link outside the box, the digit is removed where the lines meet.', 'Look for boxes where a digit forms an L or + shape, then scan its row and column for a strong link.'],
  'Naked quad': ['Four cells of a unit hold only four digits between them, so those digits leave the rest of the unit.', 'Usually in units with 6–8 empty cells; the complement is often a hidden subset.'],
  'Hidden quad': ['Four digits are confined to the same four cells of a unit, so other candidates leave those cells.', 'Rarely spotted by eye; check the complement of a naked subset.'],
  'Swordfish': ['An X-Wing over three lines: in three rows a digit appears only in the same three columns, so it leaves those columns elsewhere.', 'Each row may have two or three spots; what matters is that all of them fit in three columns.'],
  'Jellyfish': ['A fish over four lines: in four rows a digit fits only in the same four columns, so it leaves those columns elsewhere.', 'Rare; worth a look when a digit has many two- and three-spot lines.'],
  'XY-Wing': ['A pivot {xy} sees two wings {xz} and {yz}. Whatever the pivot is, one wing becomes z, so z leaves cells seeing both wings.', 'Go through two-candidate cells as pivots; look for two-candidate peers that each share one digit with it and a third digit with each other.'],
  'XYZ-Wing': ['A pivot {xyz} sees wings {xz} and {yz}. One of the three is z, so z leaves cells that see all three.', 'Targets are almost always in the pivot\'s box, on the line of the wing outside the box.'],
  'W-Wing': ['Two identical pair cells {xy} that don\'t see each other, joined by a strong link on x. They can\'t both be x, so y leaves cells seeing both.', 'Spot twin pairs far apart, then look for a row or column where x appears twice, one spot near each twin.'],
  'Unique rectangle': ['Four cells on two rows, two columns and two boxes can\'t all end up {ab}, or the puzzle would have two solutions. That forbids the deadly pattern and removes candidates.', 'Three corners with the same pair: the fourth corner can\'t be either digit.'],
  'Simple coloring': ['Chain the strong links of one digit and colour alternate cells blue and orange. One colour holds every true digit. A cell seeing both colours loses the digit; a colour that sees itself is false.', 'Use it when a digit has many two-spot units; follow them like a path.'],
  'BUG+1': ['When every unsolved cell has two candidates except one with three, that cell takes the digit that appears three times in its row, column and box.', 'Late in hard puzzles, when the grid is almost all pairs.'],
  'X-Chain': ['An alternating chain of strong and weak links on one digit. One of the two ends must be the digit, so cells seeing both ends lose it.', 'Generalises the Skyscraper and Kite: walk two-spot links, hopping between them through shared units.'],
  'XY-Chain': ['A chain of two-candidate cells, each sharing a digit with the next. If it starts and ends on z, z leaves cells seeing both ends.', 'Extends the XY-Wing; trace through pairs, tracking which digit each cell is forced to.'],
  'AIC': ['An alternating inference chain mixing two-candidate cells and two-spot links. It proves one end or the other is true, so anything clashing with both ends goes.', 'Write it as A=B–C=D: "=" means if not this then that, "–" means not both.']
};
const TIERN = { 1: 'Easy', 2: 'Medium', 3: 'Hard', 4: 'Expert', 5: 'Master', 6: 'Beyond' };
const TGT = { 1: [180, 90], 2: [300, 150], 3: [480, 240], 4: [900, 420], 5: [1500, 720] };
const tierOf = t => E.TIER[t];
const drillTarget = t => t === 'Naked single' ? 8 : { 2: 10, 3: 20, 4: 35, 5: 60 }[tierOf(t)] || 30;
const DRILLABLE = E.TECHS.map(t => t[0]).filter(t => D.drills[t] && D.drills[t].length);

/* ---------------- storage + sync ---------------- */
const KEY = 'sdojo.v1';
const blank = () => ({ v: 1, start: dkey(), set: { mist: true, peers: true, notes: 'smart', breaks: true, sound: true }, log: {}, done: {}, used: {}, game: null, seen: { rank: 0, crests: [] }, focus: null, path: {} });
let S;
try { const x = JSON.parse(localStorage.getItem(KEY)); S = x && x.v === 1 ? Object.assign(blank(), x) : blank(); } catch (e) { S = blank(); }
S.set = Object.assign(blank().set, S.set); S.path = S.path || {}; S.seen = Object.assign({ rank: 0, crests: [] }, S.seen);
const LOGF = ['s', 'd', 'p', 'k', 'h'];
let _cd = null;
const hot = window.claude && window.claude.hot;
if (hot && hot.data && hot.data.game) S.game = hot.data.game;
if (hot && hot.snapshot) hot.snapshot(() => ({ game: S.game }));
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 150); }
const dayLog = k => { const L = S.log[k] || (S.log[k] = {}); for (const f of LOGF) L[f] ||= []; return L; };
function rec(kind, o) { o.id = uid(); o.t = Date.now(); const k = dkey(); dayLog(k)[kind].push(o); save(); sync('d-' + k); awardSoon(); }
const all = f => Object.keys(S.log).sort().flatMap(k => S.log[k][f] || []);
let DB = null, UID = null, busy = false, syncT = 0; const pend = new Set();
function sync(key) { if (!DB) return; pend.add(key); clearTimeout(syncT); syncT = setTimeout(flush, 1200); }
async function flush() {
  if (busy || !DB) return; busy = true;
  try { for (const key of [...pend]) { pend.delete(key); const data = key === 'meta' ? { key, start: S.start, done: S.done, seen: S.seen, path: S.path } : Object.assign({ key }, S.log[key.slice(2)] || {}); await DB.doc('data/users/' + UID + '/' + key).set(JSON.parse(JSON.stringify(data))); } } catch (e) {}
  busy = false; if (pend.size) flush();
}
function mergePath(px) {
  if (!px || typeof px !== 'object') return;
  for (const [t, v] of Object.entries(px)) { if (!v || typeof v !== 'object') continue; const P = S.path[t] || (S.path[t] = {}); for (const k of ['l', 'h', 'd']) if (v[k] && (!P[k] || v[k] < P[k])) P[k] = v[k]; if (v.hbm && (!P.hbm || v.hbm < P.hbm)) { P.hbm = v.hbm; P.hb = v.hb; } }
}
function mergeDoc(x) {
  if (!x || !x.key) return; _cd = null;
  if (x.key === 'meta') { if (x.start && x.start < S.start) S.start = x.start; mergePath(x.path); for (const [k, v] of Object.entries(x.done || {})) if (!S.done[k]) S.done[k] = v; if (x.seen) { S.seen.rank = Math.max(S.seen.rank, x.seen.rank || 0); for (const c of x.seen.crests || []) if (!S.seen.crests.includes(c)) S.seen.crests.push(c); } return; }
  const d = dayLog(x.key.slice(2));
  for (const f of LOGF) { const have = new Set(d[f].map(r => r.id)); for (const r of x[f] || []) if (r && !have.has(r.id)) d[f].push(r); d[f].sort((a, b) => a.t - b.t); }
}
(async () => {
  try {
    const c = window.claude; if (!c || !c.use) return;
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const snap = await db.collection('data/users/' + id).get();
    DB = db; UID = id; const remote = {};
    for (const d of snap.docs || []) { const x = d.data(); if (x && x.key) { remote[x.key] = x; mergeDoc(x); } }
    save();
    for (const k of Object.keys(S.log)) { const r = remote['d-' + k], l = dayLog(k); if (!r || LOGF.some(f => (r[f] || []).length < l[f].length)) pend.add('d-' + k); }
    pend.add('meta'); flush(); refresh();
  } catch (e) {}
})();

/* ---------------- plan ---------------- */
const PH = [
  { a: 1, b: 7, name: 'Scanning speed', focus: 'Make singles automatic, and fill candidates fast and clean.' },
  { a: 8, b: 18, name: 'Subsets and fish', focus: 'Pairs, triples, quads and the X-Wing family.' },
  { a: 19, b: 32, name: 'Patterns and wings', focus: 'Single-digit patterns, wings, uniqueness and coloring.' },
  { a: 33, b: 46, name: 'Chains', focus: 'X-Chains, XY-Chains and alternating inference chains.' },
  { a: 47, b: 60, name: 'Speed and stamina', focus: 'Mixed drills on your weak spots and fast Expert and Master solves.' }
];
const mixB = ['Naked pair', 'Hidden pair', 'Naked triple', 'Hidden triple', 'X-Wing', 'Swordfish'];
const mixC = ['Skyscraper', '2-String Kite', 'Empty rectangle', 'XY-Wing', 'XYZ-Wing', 'W-Wing', 'Unique rectangle', 'Simple coloring'];
const mixD = ['X-Chain', 'XY-Chain', 'AIC'];
const FOC = [null,
  ['Pointing'], ['Claiming'], ['Naked single'], ['Pointing', 'Claiming'], ['Naked single', 'Pointing', 'Claiming'], ['Pointing', 'Claiming'], ['Naked single', 'Pointing', 'Claiming'],
  ['Naked pair'], ['Hidden pair'], ['Naked pair', 'Hidden pair'], ['Naked triple'], ['Hidden triple'], ['X-Wing'], ['X-Wing', 'Naked triple', 'Hidden triple'], ['Swordfish'], ['Naked quad'], ['Hidden quad'], mixB,
  ['Skyscraper'], ['2-String Kite'], ['Empty rectangle'], ['Skyscraper', '2-String Kite', 'Empty rectangle'], ['XY-Wing'], ['XYZ-Wing'], ['W-Wing'], ['XY-Wing', 'XYZ-Wing', 'W-Wing'], ['Unique rectangle'], ['Simple coloring'], ['BUG+1'], mixC, mixC, mixC,
  ['X-Chain'], ['X-Chain'], ['XY-Chain'], ['XY-Chain'], ['AIC'], ['AIC'], ['Jellyfish'], mixD, [...mixD, 'Simple coloring'], mixD, [...mixD, 'W-Wing'], mixD, [...mixD, 'Swordfish'], mixD
];
const unlocked = n => [...new Set(FOC.slice(1, Math.min(n, 46) + 1).flat())].filter(t => DRILLABLE.includes(t));
const NEWT = n => FOC[n] ? FOC[n].filter(t => !FOC.slice(1, n).flat().includes(t)) : [];
const HABITS = [
  ['The stuck routine', 'When you stall, tap Stuck instead of staring: one pass per digit, then the nearly full lines.'],
  ['Pair marks only', 'Pencil a digit only when it has two spots in a box. Full notes are for when you are properly stuck.'],
  ['Hunt one pattern', 'In a hunt, look only for today\'s pattern, even when an easier move is sitting there.'],
  ['Read your stalls', 'Every hint is logged. The two or three patterns behind most stalls are what you drill.'],
  ['Stale notes', 'When a solve stops moving, tap Check notes first. A stall is often an old pencil mark.'],
  ['The 15-minute reset', 'At 15 minutes on one board, take two minutes away. Fresh eyes find the move.']
];
function dayPlan(n) {
  const pi = PH.findIndex(p => n >= p.a && n <= p.b), ph = PH[pi], bench = n % 7 === 0;
  const foc = n <= 46 ? FOC[n] : unlocked(60);
  const nw = NEWT(n).filter(t => DRILLABLE.includes(t));
  const ht = nw[0] || foc[n % foc.length];
  const B = [];
  B.push({ k: 'single', n: pi === 0 ? 20 : 15, label: 'Warm-up: singles sprint', sub: `${pi === 0 ? 20 : 15} placements on fresh boards. Scan, no pencil marks` });
  if (nw.length) B.push({ k: 'lesson', tech: nw[0], label: 'Lesson: ' + nw[0], sub: 'A worked example, step by step' });
  B.push({ k: 'hunt', tech: ht, n: pi === 0 ? 6 : 8, label: 'Hunt: ' + ht, sub: `Find ${pi === 0 ? 6 : 8} of them. Ignore every other move` });
  B.push({ k: 'drill', techs: foc, n: n > 46 ? 16 : 12, label: n > 46 ? 'Full mixed drill' : foc.length > 1 ? 'Mixed drill' : foc[0] + ' drill', sub: n > 46 ? 'Every technique, random order' : foc.join(', ') });
  if (n >= 4) B.push({ k: 'stall', n: n > 46 ? 12 : 8, label: 'Stall fix', sub: 'The patterns behind your stalls this week' });
  if (pi === 0 && n % 2 === 1) B.push({ k: 'cand', n: 6, label: 'Full-notes sprint', sub: 'Pencil 6 units exactly, for the times you are truly stuck' });
  const tiers = bench ? [2, 3, 4] : [[2, 3], [3, 3], [3, 4], [4, 4], [4, 5]][pi];
  for (const t of tiers) B.push({ k: 'solve', tier: t, label: (bench ? 'Benchmark: ' : '') + TIERN[t] + ' solve', sub: `Stuck before Hint. Target ${fmt(TGT[t][0] * 1000)}, elite ${fmt(TGT[t][1] * 1000)}` });
  if (bench) B.push({ k: 'review', label: 'Weekly stall review', sub: 'See which patterns stopped you this week' });
  return { n, ph, pi, foc, bench, B, habit: HABITS[(n - 1) % HABITS.length] };
}
const bkey = (n, k) => 'j' + n + '.' + k;
const isDone = (n, k) => !!S.done[bkey(n, k)];
const dayState = n => { const p = dayPlan(n), c = p.B.filter((_, k) => isDone(n, k)).length; return c === p.B.length ? 2 : c ? 1 : 0; };
const curDay = () => { if (_cd) return _cd; for (let n = 1; n <= 60; n++) if (dayState(n) < 2) return (_cd = n); return (_cd = 60); };
let planDay = null;

/* ---------------- stats ---------------- */
function techStats() {
  const m = {}; for (const r of all('d')) { (m[r.tech] ||= []).push(r); }
  const out = {};
  for (const t of DRILLABLE) {
    const a = (m[t] || []).slice(-20), n = a.length, acc = n ? a.filter(r => r.ok).length / n : null, md = med(a.filter(r => r.ok).map(r => r.ms));
    const tg = drillTarget(t) * 1000, mastered = n >= 10 && acc >= 0.9 && md != null && md <= tg;
    const score = n ? acc - 0.35 * Math.max(0, (md || tg * 2) / tg - 1) : -1;
    out[t] = { n: (m[t] || []).length, recent: n, acc, md, tg, mastered, score };
  }
  return out;
}
function weakest(pool, k = 3) { const st = techStats(); return [...pool].sort((a, b) => st[a].score - st[b].score || Math.random() - 0.5).slice(0, k); }
function streak() {
  const has = k => { const d = S.log[k]; return d && LOGF.some(f => d[f] && d[f].length); };
  let n = 0; const d = new Date(); if (!has(dkey(d))) d.setDate(d.getDate() - 1);
  while (has(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const pbOf = tier => { const a = all('s').filter(r => r.g === tier && !r.hints); return a.length ? Math.min(...a.map(r => r.ms)) : null; };

/* ---------------- board ---------------- */
const boardEl = $('#board'), linksEl = $('#links'), padEl = $('#pad'), toolsEl = $('#tools');
const cells = [], base = [], last = [];
for (let i = 0; i < 81; i++) {
  const c = document.createElement('div'); const r = E.ROW[i], k = E.COL[i];
  base[i] = 'cell' + (k % 3 === 2 && k < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '') + (k === 8 ? ' nr' : '') + (r === 8 ? ' nb' : '');
  c.className = base[i]; c.dataset.i = i; c.setAttribute('role', 'gridcell'); c.setAttribute('aria-label', E.rc(i));
  cells.push(c); boardEl.appendChild(c); last.push(['', '']);
}
const st = document.createElement('style'); st.textContent = '.cell.nr{border-right:0}.cell.nb{border-bottom:0}'; document.head.appendChild(st);
for (let d = 1; d <= 9; d++) { const b = document.createElement('button'); b.dataset.d = d; b.id = 'pad-' + d; b.setAttribute('aria-label', 'Digit ' + d); padEl.appendChild(b); }
let A = null, noteMode = false;
const flashes = new Map();
function flash(i, cls) { flashes.set(i, cls); draw(); setTimeout(() => { flashes.delete(i); draw(); }, 450); }
/* ---------------- game feel: sounds, pops, combos ---------------- */
const FX = (() => {
  let ac = null;
  const audio = () => { if (!S.set.sound) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  function tone(f, at, dur, type = 'triangle', vol = 0.07) { const a = audio(); if (!a) return; try { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; const t = a.currentTime + at; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03); } catch (e) {} }
  const SC = [659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568];
  const sfx = {
    good: (c = 1) => { tone(SC[Math.min(c - 1, 9)], 0, 0.09, 'sine', 0.032); tone(SC[Math.min(c - 1, 9)] * 2, 0, 0.04, 'sine', 0.008); },
    bad: () => { tone(155, 0, 0.14, 'sine', 0.06); tone(116, 0.05, 0.16, 'sine', 0.04); },
    unit: () => [880, 1319].forEach((f, k) => tone(f, k * 0.075, 0.32, 'sine', 0.032)),
    win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, k * 0.09, k === 3 ? 1.1 : 0.4, 'sine', 0.035)),
    pick: () => tone(1800, 0, 0.022, 'sine', 0.012)
  };
  const box = () => document.getElementById('boardbox');
  function float(i, text, kind = '') { const b = box(); if (!b || i == null) return; const el = document.createElement('div'); el.className = 'fxt ' + kind; el.textContent = text; el.style.left = (E.COL[i] * 11.111 + 5.555) + '%'; el.style.top = (E.ROW[i] * 11.111 + 5.555) + '%'; b.appendChild(el); setTimeout(() => el.remove(), 1100); }
  function banner(text, kind = '') { const b = box(); if (!b) return; for (const x of b.querySelectorAll('.fxb')) x.remove(); const el = document.createElement('div'); el.className = 'fxb ' + kind; el.textContent = text; b.appendChild(el); setTimeout(() => el.remove(), 1300); }
  function shake() { const b = box(); if (!b) return; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 450); }
  function sweep(list) { list.forEach((c, k) => setTimeout(() => flash(c, 'sweep'), k * 28)); }
  const unitsOf = i => [E.ROW[i], 9 + E.COL[i], 18 + ((E.ROW[i] / 3 | 0) * 3 + (E.COL[i] / 3 | 0))];
  const cheerWord = ms => (ms / 1000).toFixed(1) + 's';
  return { sfx, float, banner, shake, sweep, unitsOf, cheerWord };
})();
function draw() {
  if (!A) return;
  const sp = A.spec(); const sel = sp.sel; const hd = sp.hl != null ? sp.hl : sel != null ? sp.vals[sel] : 0;
  for (let i = 0; i < 81; i++) {
    const v = sp.vals[i]; let cls = base[i];
    if (v && sp.given[i]) cls += ' g';
    if (S.set.peers && sel != null && i !== sel && E.sees(i, sel)) cls += ' peer';
    if (hd && v === hd) cls += ' same';
    if (sp.cls && sp.cls[i]) cls += sp.cls[i];
    if (i === sel) cls += ' sel';
    if (flashes.has(i)) cls += ' ' + flashes.get(i);
    let html;
    if (v) html = String(v);
    else {
      const m = sp.notes ? sp.notes[i] : 0; let any = false, s = '';
      for (let d = 1; d <= 9; d++) {
        const has = m >> (d - 1) & 1, ck = sp.cand && sp.cand.get(i * 10 + d);
        if (has || ck) any = true;
        s += has || ck ? `<span class="${has && hd === d ? 'sd ' : ''}${ck || ''}">${d}</span>` : '<span></span>';
      }
      html = any ? '<div class="notes">' + s + '</div>' : '';
    }
    if (last[i][0] !== cls) { cells[i].className = cls; last[i][0] = cls; }
    if (last[i][1] !== html) { cells[i].innerHTML = html; last[i][1] = html; }
  }
  let ls = '';
  const pos = (i, d) => d ? [E.COL[i] * 100 + ((d - 1) % 3) * 33.3 + 16.7, E.ROW[i] * 100 + (((d - 1) / 3) | 0) * 33.3 + 16.7] : [E.COL[i] * 100 + 50, E.ROW[i] * 100 + 50];
  for (const l of sp.links || []) { const da = l[3] || sp.ld, db = l[4] || sp.ld; const [x1, y1] = pos(l[0], da), [x2, y2] = pos(l[1], db); ls += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${l[2] ? '' : 'w'}"/>`; }
  ls += sp.svg || '';
  if (linksEl.innerHTML !== ls) linksEl.innerHTML = ls;
  // pad
  const counts = new Array(10).fill(0); for (let i = 0; i < 81; i++) counts[sp.vals[i]]++;
  for (let d = 1; d <= 9; d++) { const b = padEl.children[d - 1]; const left = 9 - counts[d]; const h = d + (sp.counts ? `<small>${left}</small>` : ''); if (b.innerHTML !== h) b.innerHTML = h; b.classList.toggle('done', !!sp.counts && left === 0); }
  padEl.classList.toggle('notesmode', noteMode);
  $('#what').textContent = A.title(); $('#tag').textContent = A.tag ? A.tag() : ''; $('#tag').hidden = !$('#tag').textContent; $('#meta').textContent = A.meta ? A.meta() : '';
  const tl = A.tools(); const th = tl.map(t => `<button data-t="${t.id}" class="${t.on ? 'on' : ''}${t.main ? ' main' : ''}" id="tool-${t.id}">${esc(t.label)}</button>`).join('');
  if (toolsEl.innerHTML !== th) toolsEl.innerHTML = th;
  tick();
}
function tick() { if (A && A.time) $('#timer').textContent = fmt(A.time()); if (A && A.watch) A.watch(); focusTick(); }
setInterval(tick, 250);
const msgEl = $('#msg');
function msg(title, text, acts = [], ok = false) {
  msgEl.className = 'msg' + (ok ? ' ok' : ''); msgEl.innerHTML = '';
  const h = document.createElement('h3'); h.textContent = title; msgEl.appendChild(h);
  if (text) { const p = document.createElement('p'); p.textContent = text; msgEl.appendChild(p); }
  if (acts.length) { const d = document.createElement('div'); d.className = 'acts'; for (const a of acts) { const b = document.createElement('button'); b.className = 'btn ' + (a.c || ''); b.textContent = a.label; b.onclick = a.fn; d.appendChild(b); } msgEl.appendChild(d); }
  coach(title, text, acts.find(a => a.c === 'p') || acts[0], ok);
}
// On phones the panel sits below the board, so a fixed-height line above the board repeats the latest message
function coach(title, text, act, ok) {
  const c = $('#coach'); if (!c) return;
  c.className = 'coach' + (ok ? ' ok' : ''); $('#coach-h').textContent = title; $('#coach-p').textContent = text || '';
  const ca = $('#coach-a'); ca.innerHTML = '';
  if (act) { const b = document.createElement('button'); b.textContent = act.label; b.onclick = act.fn; ca.appendChild(b); }
}
function swapAnim() { boardEl.classList.remove('swap'); void boardEl.offsetWidth; boardEl.classList.add('swap'); }
function setA(a) { if (A && A.leave) A.leave(); A = a; noteMode = false; draw(); renderPane(); }
function markBlock(b) { if (!b || S.done[b]) return; S.done[b] = Date.now(); _cd = null; save(); sync('meta'); renderPane(); awardSoon(); }
function stepVisual(step, stage, cls, cand, opts = {}) {
  const links = [];
  if (stage >= 1) for (const u of step.units || []) for (const i of E.UNITS[u]) cls[i] = (cls[i] || '') + ' unit';
  if (stage >= 2) {
    for (const i of step.cells || []) cls[i] = (cls[i] || '') + ' pat';
    for (const [i, d, c] of step.keys || []) cand.set(i * 10 + d, c === 'b' ? 'k2' : 'k1');
    for (const [i, d] of step.hot || []) cand.set(i * 10 + d, 'k2');
    for (const l of step.links || []) links.push(l);
  }
  if (stage >= 3) { for (const [i, d] of step.elim || []) cand.set(i * 10 + d, 'el'); for (const [i, d] of step.place || []) { cand.set(i * 10 + d, 'pl'); } }
  return links;
}

/* ---------------- scan routes: the cross-hatch drawing from the walkthrough ---------------- */
const SCN = window.SCAN;
const vstr = v => Array.from(v).map(x => x || '.').join('');
const vfrom = s => [...s].map(ch => ch === '.' ? 0 : +ch);
const RTN = { box: 'Box scan', line: 'Line scan', full: 'Full house', naked: 'Naked single' };
// Draws one scan step on the board: hatch lines from the ruling digits, rings on them, crosses on the cells they rule out
function scanVis(st, reveal) {
  const v = Array.from(st.before.v), cls = new Array(81).fill(''), cand = new Map(), d = st.digit; let svg = '', notes = null, links = [];
  const cx = i => E.COL[i] * 100 + 50, cy = i => E.ROW[i] * 100 + 50;
  const add = (list, c) => { for (const i of list) cls[i] += ' ' + c; };
  const cross = (i, c) => { const x = cx(i), y = cy(i), r = 19; return `<path class="${c}" d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}"/>`; };
  if (st.type === 'hidden') {
    if (reveal) for (const l of st.lines) if (l.kind === 'box') add(E.UNITS[l.unit].filter(i => !v[i]), 'pat');
    add(E.UNITS[st.unit].filter(i => !v[i]), 'unit');
    if (reveal) for (const l of st.lines) {
      if (l.kind === 'box') continue; const pts = [l.from, ...l.cells];
      if (l.kind === 'row') { const xs = pts.map(cx), y = cy(l.from); svg += `<line class="hatch" x1="${Math.min(...xs)}" y1="${y}" x2="${Math.max(...xs)}" y2="${y}"/>`; }
      else { const ys = pts.map(cy), x = cx(l.from); svg += `<line class="hatch" x1="${x}" y1="${Math.min(...ys)}" x2="${x}" y2="${Math.max(...ys)}"/>`; }
    }
    const ruling = new Set(st.lines.map(l => l.from));
    for (let i = 0; i < 81; i++) if (v[i] === d) svg += `<circle class="${reveal && ruling.has(i) ? 'ring' : 'ring-f'}" cx="${cx(i)}" cy="${cy(i)}" r="40"/>`;
    if (reveal) { for (const l of st.lines) for (const x of l.cells) svg += cross(x, 'xx'); for (const x of st.pencil || []) svg += cross(x, 'xp'); }
  } else if (st.type === 'full') add(E.UNITS[st.unit], 'unit');
  else if (st.type === 'naked') { if (reveal) { add(FX.unitsOf(st.cell).flatMap(u => E.UNITS[u]).filter(i => i !== st.cell), 'pat'); cls[st.cell] += ' unit'; } }
  else if (st.type === 'locked') {
    add(E.UNITS[st.units[0]].filter(i => !v[i]), 'unit');
    for (let i = 0; i < 81; i++) if (v[i] === d) svg += `<circle class="ring-f" cx="${cx(i)}" cy="${cy(i)}" r="40"/>`;
    for (const i of st.cells) cand.set(i * 10 + d, 'k1');
    if (reveal) { add(E.UNITS[st.units[1]].filter(i => !v[i] && !st.cells.includes(i)), 'pat'); for (const [i, dd] of st.elim) cand.set(i * 10 + dd, 'el'); }
  } else if (st.type === 'tech') { notes = Array.from(st.before.c); links = stepVisual(st.step, reveal ? 3 : 1, cls, cand); }
  if (reveal && st.cell != null && st.type !== 'locked' && st.type !== 'tech') { v[st.cell] = d; cls[st.cell] += ' good place'; }
  return { vals: v, cls, cand, svg, notes, links };
}
// One plain sentence that sends the eye to the right place without giving the answer away
function scanAsk(st) {
  if (st.type === 'hidden') return `Find where the ${st.digit} goes in ${E.uname(st.unit)}. The rings are the ${st.digit}s already on the grid.`;
  if (st.type === 'full') return `${E.uname(st.unit)[0].toUpperCase() + E.uname(st.unit).slice(1)} has one empty cell left. Which digit is missing?`;
  if (st.type === 'naked') return 'One empty cell already sees eight different digits in its row, column and box. Find it.';
  if (st.type === 'locked') return `The ${st.digit}s marked here are the only spots for ${st.digit} in ${E.uname(st.units[0])}. What does that rule out?`;
  return `Next move: ${st.tech}. Look for it in the highlighted area.`;
}
/* ---------------- copy a puzzle to the clipboard ---------------- */
function copyPuzzle(vals, what = 'Puzzle') {
  const t = vstr(vals);
  const done = ok => { if (ok) { FX.banner(`${what} copied`); coach(`${what} copied`, 'The 81-character string is on your clipboard. Dots are blanks.', null, true); } else msg('Copy this by hand', t + '  (your browser blocked the clipboard, so select this line and copy it)'); };
  const fallback = () => { let ok = false; try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) {} done(ok); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(() => done(true), fallback); return t; } } catch (e) {}
  fallback(); return t;
}

/* ---------------- play ---------------- */
function bankPick(tier) {
  const list = D.bank[tier]; const used = S.used[tier] || (S.used[tier] = []);
  const avail = list.map((_, i) => i).filter(i => !used.includes(i)); const idx = pick(avail.length ? avail : list.map((_, i) => i));
  used.push(idx); if (used.length > list.length * 0.85) used.splice(0, used.length - (list.length >> 1));
  return list[idx];
}
function startGame(tier, o = {}) {
  let p, meta;
  if (o.puzzle) { p = o.puzzle; const g = E.grade(p); meta = { tier: g.solved ? g.tier : 6, score: g.score, hardest: g.solved ? g.hardest : null }; }
  else { const [ps, score, hardest] = bankPick(tier); p = E.transformVals(E.fromStr(ps), E.randomTransform()); meta = { tier, score, hardest }; }
  const sol = E.solution(p);
  const G = Object.assign({ id: uid(), puzzle: p, sol, vals: p.slice(), notes: new Array(81).fill(0), ms: 0, mist: 0, hints: 0, block: o.block || null, done: false }, meta);
  S.game = G; save(); setA(playA(G));
  msg(`${TIERN[G.tier]} puzzle ready`, 'The clock starts on your first move. H gives a hint one step at a time; hinted solves don\'t count toward personal bests.');
}
function playA(G) {
  let sel = null, hist = [], fut = [], hint = null, t0 = 0, run = false, wasRun = false, R = null, chk = null;
  const given = G.puzzle.map(x => x !== 0);
  const now = () => G.ms + (run ? performance.now() - t0 : 0);
  const go = () => { if (!run && !G.done && !brkOpen()) { run = true; t0 = performance.now(); } };
  const stop = () => { if (run) { G.ms = now(); run = false; } };
  const persist = () => { if (G.done) return; S.game = Object.assign({}, G, { ms: now() }); save(); };
  const push = () => { hist.push([G.vals.slice(), G.notes.slice()]); if (hist.length > 400) hist.shift(); fut = []; hint = null; chk = null; };
  const clean = (i, d) => { for (const p of E.PEERS[i]) G.notes[p] &= ~bit(d); };
  const stall = (tech, src) => rec('k', { tech, src, g: G.tier, at: Math.round(now()) });
  let combo = 0, lastOk = 0;
  function cheer(i, d) {
    if (!S.set.mist) return;
    const tn = performance.now(); combo = tn - lastOk < 12000 ? combo + 1 : 1; lastOk = tn; G.best = Math.max(G.best || 0, combo);
    const full = FX.unitsOf(i).filter(u => E.UNITS[u].every(j => G.vals[j] && G.vals[j] === G.sol[j]));
    flash(i, 'pop');
    if (full.length) { FX.sweep([...new Set(full.flatMap(u => E.UNITS[u]))]); FX.sfx.unit(); FX.banner(full.length > 1 ? `${full.length} units complete` : `${E.uname(full[0])} complete`, 'clear'); }
    else { FX.sfx.good(combo); if (G.vals.filter((v, j) => v === d && G.sol[j] === d).length === 9) FX.banner(`All ${d}s placed`, 'digit'); }
    if (combo >= 3) FX.float(i, `streak \u00d7${combo}`, combo >= 8 ? 'combo hot' : 'combo');
  }
  function place(i, d) {
    if (given[i] || G.done) return; go();
    if (G.vals[i] === d) return;
    const r = R; push();
    G.vals[i] = d; G.notes[i] = 0; clean(i, d);
    if (d !== G.sol[i]) { G.mist++; flash(i, 'flash'); combo = 0; if (S.set.mist) { FX.sfx.bad(); FX.shake(); } }
    else cheer(i, d);
    if (d === G.sol[i] && r) { R = null; const tech = routineTech(r, i, d); stall(tech, 'routine'); after(); if (!G.done) msg('Unstuck by the routine', `That was a ${tech}. It goes in your stall log as one you broke yourself, with no hint.`, [], true); return; }
    after();
  }
  function note(i, d) { if (G.vals[i] || G.done) return; go(); push(); G.notes[i] ^= bit(d); after(); }
  function after() { persist(); if (G.vals.every((v, i) => v === G.sol[i])) finish(); else draw(); }
  function finish() {
    stop(); G.done = true; hint = null; R = null; chk = null;
    const pb = pbOf(G.tier), t = TGT[G.tier];
    rec('s', { g: G.tier, ms: Math.round(G.ms), mist: G.mist, hints: G.hints, score: G.score, hardest: G.hardest });
    S.game = null; save(); markBlock(G.block); draw();
    const isPb = !G.hints && G.tier <= 5 && (pb == null || G.ms < pb);
    let txt = `${isPb ? 'New personal best. ' : ''}`;
    if (t) txt += G.ms <= t[1] * 1000 ? 'Elite pace. ' : G.ms <= t[0] * 1000 ? `Under the ${fmt(t[0] * 1000)} target. ` : `Target is ${fmt(t[0] * 1000)}. `;
    if (G.hardest) txt += `Hardest step: ${G.hardest}. `;
    txt += `${G.mist} mistakes, ${G.hints} hints.`;
    const acts = [{ label: `Another ${TIERN[G.tier] || ''}`.trim(), c: 'p', fn: () => startGame(G.tier <= 5 ? G.tier : 3) }];
    if (G.block) acts.push({ label: 'Back to today', fn: () => setTab('today') });
    msg(`Solved in ${fmt(G.ms)}`, txt, acts, true);
    confetti(); FX.sfx.win();
    const stars = 1 + (t && G.ms <= t[0] * 1000 ? 1 : 0) + (t && G.ms <= t[1] * 1000 ? 1 : 0);
    const nextT = G.tier <= 5 ? G.tier : 3, blk = G.block;
    setTimeout(() => {
      if (brkOpen() || !ovl.hidden) return;
      overlay(`<div class="omark">${MARK('w')}</div><p class="kick">${esc(TIERN[G.tier] || 'Puzzle')} cleared</p><div class="stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}" style="--d:${k * 0.18}s"></i>`).join('')}</div><h2 class="bigt">${fmt(G.ms)}</h2>${isPb ? '<p class="pbtag">New personal best</p>' : ''}<div class="ostat"><div><b>${G.mist}</b><span>mistakes</span></div><div><b>${G.hints}</b><span>hints</span></div><div><b>\u00d7${G.best || 0}</b><span>best streak</span></div></div><p class="tip">${t ? (stars === 3 ? 'Elite pace. All three marks.' : stars === 2 ? `Under target. Elite is ${fmt(t[1] * 1000)}.` : `Target is ${fmt(t[0] * 1000)}. Beat it for the second mark.`) : 'Solved.'}</p><div class="acts"><button class="btn gold" id="ov-x">Next puzzle</button>${blk ? '<button class="btn" id="ov-t">Back to today</button>' : ''}</div>`, 'win');
      $('#ov-x').onclick = () => { closeOverlay(); startGame(nextT); };
      const ot = $('#ov-t'); if (ot) ot.onclick = () => { closeOverlay(); setTab('today'); };
    }, 450);
  }
  function hintState() {
    const v = G.vals.map((x, i) => x === G.sol[i] ? x : 0); const s = E.makeState(v);
    for (let i = 0; i < 81; i++) if (!v[i] && G.notes[i] && (G.notes[i] & bit(G.sol[i]))) s.c[i] &= G.notes[i];
    return s;
  }
  /* --- the stuck routine: a pass per digit, then the nearly full lines --- */
  function routineTech(r, i, d) {
    for (const t of SINGLES) if (E.allSteps(E.cloneState(r.s), t, 81).some(st => (st.place || []).some(([a, b]) => a === i && b === d))) return t;
    return r.ns ? r.ns.tech : 'Hidden single';
  }
  function startRoutine() {
    if (G.done) return; go(); hint = null; chk = null;
    const s = E.makeState(G.vals.map((x, i) => x === G.sol[i] ? x : 0));
    const lines = []; for (let u = 0; u < 18; u++) { const e = E.UNITS[u].filter(i => !G.vals[i]).length; if (e >= 1 && e <= 3) lines.push(u); }
    R = { phase: 'd', d: 0, lines, li: -1, s, ns: E.nextStep(E.cloneState(hintState())) };
    nextRoutine();
  }
  const placedCount = d => G.vals.filter(v => v === d).length;
  function nextRoutine() {
    if (!R) return;
    if (R.phase === 'd') {
      do R.d++; while (R.d <= 9 && placedCount(R.d) >= 9);
      if (R.d <= 9) {
        const need = [18, 19, 20, 21, 22, 23, 24, 25, 26].filter(b => !E.UNITS[b].some(i => G.vals[i] === R.d)).length;
        draw();
        return msg(`Stuck routine: digit ${R.d}`, `${need} shaded box${need === 1 ? '' : 'es'} still need a ${R.d}. For each one, cross out the rows and columns that already hold ${R.d}. One spot left means place it.`, [{ label: R.d < 9 ? 'Next digit' : 'Now the lines', c: 'p', fn: nextRoutine }, { label: 'Stop', fn: stopRoutine }]);
      }
      R.phase = 'l';
    }
    R.li++;
    if (R.li < R.lines.length) {
      const u = R.lines[R.li]; const miss = []; for (let d = 1; d <= 9; d++) if (!E.UNITS[u].some(i => G.vals[i] === d)) miss.push(d);
      draw();
      return msg(`Stuck routine: ${E.uname(u)}`, `It's missing ${miss.join(', ')}. Check where each one can go; a digit with one spot is your move.`, [{ label: R.li + 1 < R.lines.length ? 'Next line' : 'Finish', c: 'p', fn: nextRoutine }, { label: 'Stop', fn: stopRoutine }]);
    }
    R = null; draw();
    msg('Routine done, no move yet', S.set.notes === 'smart' ? 'Next: add pair marks, then check your notes. Full notes and a hint come last.' : 'Next: check your notes for stale marks. A hint comes last.', [{ label: S.set.notes === 'smart' ? 'Pair marks' : 'Check notes', c: 'p', fn: S.set.notes === 'smart' ? pairMarks : checkNotes }, { label: 'Full notes', fn: autoNotes }, { label: 'Hint', fn: doHint }]);
  }
  function stopRoutine() { R = null; draw(); msg('Routine stopped', 'Tap Stuck any time to run it again.'); }
  /* --- notes help --- */
  function pairMarks() {
    if (G.done) return; go(); push(); const s = E.makeState(G.vals.map((x, i) => x === G.sol[i] ? x : 0)); let added = 0;
    for (let b = 18; b < 27; b++) for (let d = 1; d <= 9; d++) {
      const U = E.UNITS[b]; if (U.some(i => G.vals[i] === d)) continue;
      const sp = U.filter(i => !G.vals[i] && (s.c[i] & bit(d))); if (sp.length !== 2) continue;
      for (const i of sp) if (!(G.notes[i] & bit(d))) { G.notes[i] |= bit(d); added++; }
    }
    after(); msg('Pair marks', added ? `Added ${added} marks where a digit has exactly two spots in a box. Look for pairs that line up or share a cell.` : 'No new two-spot pairs in any box right now.');
  }
  function autoNotes() { if (G.done) return; go(); push(); const s = E.makeState(G.vals); for (let i = 0; i < 81; i++) if (!G.vals[i]) G.notes[i] = G.notes[i] ? G.notes[i] & s.c[i] || s.c[i] : s.c[i]; after(); msg('Full notes filled', 'Every empty cell shows its candidates. Marks you had removed stay removed. Save this for when you are properly stuck.'); }
  function checkNotes() {
    if (G.done) return; hint = null; R = null;
    const s = E.makeState(G.vals.map((x, i) => x === G.sol[i] ? x : 0)); const stale = [], wrong = [], miss = [];
    const any = G.notes.some(m => m);
    for (let i = 0; i < 81; i++) {
      if (G.vals[i] || !G.notes[i]) continue;
      for (let d = 1; d <= 9; d++) if ((G.notes[i] & bit(d)) && E.PEERS[i].some(p => G.vals[p] === d)) stale.push([i, d]);
      if (!(G.notes[i] & bit(G.sol[i]))) wrong.push(i);
    }
    if (any) for (let b = 18; b < 27; b++) for (let d = 1; d <= 9; d++) {
      const U = E.UNITS[b]; if (U.some(i => G.vals[i] === d)) continue;
      const sp = U.filter(i => !G.vals[i] && (s.c[i] & bit(d))); if (sp.length !== 2) continue;
      if (!sp.every(i => G.notes[i] & bit(d))) for (const i of sp) if (!(G.notes[i] & bit(d))) miss.push([i, d]);
    }
    chk = { stale, wrong, miss }; draw();
    if (!stale.length && !wrong.length && !miss.length) return msg('Notes are clean', any ? 'No stale marks, and every two-spot pair is marked.' : 'You have no notes yet. Pair marks are the place to start.', [], true);
    const parts = []; if (stale.length) parts.push(`${stale.length} stale mark${stale.length > 1 ? 's' : ''} (struck)`); if (wrong.length) parts.push(`${wrong.length} cell${wrong.length > 1 ? 's' : ''} missing the right digit (outlined)`); if (miss.length) parts.push(`${miss.length} pair mark${miss.length > 1 ? 's' : ''} missed (dashed)`);
    msg('Note check', parts.join(', ') + '.', [{ label: 'Fix them', c: 'p', fn: () => {
      push(); for (const [i, d] of stale) G.notes[i] &= ~bit(d); for (const i of wrong) G.notes[i] = s.c[i]; for (const [i, d] of miss) G.notes[i] |= bit(d);
      if (wrong.length) stall('Stale notes', 'check'); after(); msg('Notes fixed', wrong.length ? 'Logged as a stale-notes stall. Keep going.' : 'Keep going.');
    } }]);
  }
  /* --- staged hints --- */
  function doHint() {
    if (G.done) return; go(); R = null; chk = null;
    if (!hint) {
      const wrong = []; for (let i = 0; i < 81; i++) if (G.vals[i] && G.vals[i] !== G.sol[i]) wrong.push(i);
      if (wrong.length) { hint = { kind: 'wrong', cells: wrong, stage: 1 }; stall('Wrong digit', 'hint'); draw(); msg('Fix this first', `${wrong.map(E.rc).join(', ')} ${wrong.length > 1 ? 'are' : 'is'} wrong.`, [{ label: 'Clear them', c: 'p', fn: () => { push(); for (const i of wrong) G.vals[i] = 0; G.hints++; after(); msg('Cleared', 'Tap Hint again for the next step.'); } }]); return; }
      const miss = []; for (let i = 0; i < 81; i++) if (!G.vals[i] && G.notes[i] && !(G.notes[i] & bit(G.sol[i]))) miss.push(i);
      if (miss.length) { hint = { kind: 'miss', cells: miss, stage: 1 }; stall('Stale notes', 'hint'); draw(); msg('Some pencil marks are off', `The notes in ${miss.slice(0, 6).map(E.rc).join(', ')} rule out the correct digit.`, [{ label: 'Rebuild those notes', c: 'p', fn: () => { push(); const s = E.makeState(G.vals.map((x, i) => x === G.sol[i] ? x : 0)); for (const i of miss) G.notes[i] = s.c[i]; G.hints++; after(); msg('Notes rebuilt', 'Tap Hint again for the next step.'); } }]); return; }
      const s = hintState(), step = E.nextStep(s);
      if (!step) { const i = G.vals.findIndex(x => !x); hint = { kind: 'step', step: { tech: 'Beyond', place: [[i, G.sol[i]]], cells: [i], text: `This position needs logic beyond the trainer's techniques. ${E.rc(i)} is ${G.sol[i]}.` }, s, stage: 0 }; }
      else hint = { kind: 'step', step, s, stage: 0 };
      stall(hint.step.tech, 'hint');
    }
    if (hint.kind !== 'step') return;
    const h = hint, stp = h.step;
    if (h.stage >= 3) { apply(); return; }
    h.stage++;
    if (h.stage === 2) {
      G.hints++;
      if ((stp.elim || []).length || !SINGLES.includes(stp.tech)) { const need = [...(stp.cells || []), ...(stp.elim || []).map(x => x[0])].some(i => !G.vals[i] && !G.notes[i]); if (need) { const keep = hint; hist.push([G.vals.slice(), G.notes.slice()]); fut = []; for (let i = 0; i < 81; i++) if (!G.vals[i] && !G.notes[i]) G.notes[i] = h.s.c[i]; hint = keep; persist(); } }
    }
    draw();
    const more = [{ label: h.stage < 3 ? 'Show more' : 'Apply', c: 'p', fn: doHint }];
    if (h.stage === 1) msg(`Hint: look for a ${stp.tech === 'AIC' ? 'chain (AIC)' : stp.tech}`, stp.units && stp.units.length ? `It's in ${stp.units.map(E.uname).join(' and ')}. Logged in your stall log.` : 'Tap again to see where. Logged in your stall log.', more);
    else if (h.stage === 2) msg(`${stp.tech}: here's the pattern`, 'Find what it removes or places before you look.', more);
    else msg(stp.tech, stp.text, more);
  }
  function apply() {
    const stp = hint.step, s = hint.s; push();
    for (const [i, d] of stp.place || []) { G.vals[i] = d; G.notes[i] = 0; clean(i, d); }
    for (const [i, d] of stp.elim || []) { if (G.notes[i]) G.notes[i] &= ~bit(d); else G.notes[i] = s.c[i] & ~bit(d); }
    after(); if (!G.done) msg('Applied', 'Next time this pattern stalls you, try Stuck first.');
  }
  return {
    type: 'play',
    title: () => `${TIERN[G.tier] || 'Custom'} puzzle`,
    tag: () => G.done ? 'Solved' : R ? 'Routine' : G.block ? 'Plan' : '',
    meta: () => `${G.mist} mistake${G.mist === 1 ? '' : 's'} · ${G.hints} hint${G.hints === 1 ? '' : 's'}`,
    time: now,
    spec() {
      const cls = new Array(81).fill(''), cand = new Map(); let links = [], hl = null;
      for (let i = 0; i < 81; i++) if (G.vals[i] && !given[i]) {
        if (S.set.mist && G.vals[i] !== G.sol[i]) cls[i] += ' err';
        else if (E.PEERS[i].some(p => G.vals[p] === G.vals[i])) cls[i] += ' err';
      }
      if (hint && hint.kind !== 'step') for (const i of hint.cells) cls[i] += ' bad';
      if (hint && hint.kind === 'step') links = stepVisual(hint.step, hint.stage, cls, cand);
      if (R && R.phase === 'd' && R.d <= 9) { hl = R.d; for (let b = 18; b < 27; b++) if (!E.UNITS[b].some(i => G.vals[i] === R.d)) for (const i of E.UNITS[b]) if (!G.vals[i]) cls[i] += ' unit'; }
      if (R && R.phase === 'l' && R.lines[R.li] != null) for (const i of E.UNITS[R.lines[R.li]]) cls[i] += ' unit';
      if (chk) { for (const [i, d] of chk.stale) cand.set(i * 10 + d, 'mk'); for (const i of chk.wrong) cls[i] += ' bad'; for (const [i, d] of chk.miss) cand.set(i * 10 + d, 'miss'); }
      return { vals: G.vals, given, notes: G.notes, sel, cls, cand, links, counts: true, ld: hint && hint.step && hint.step.digit, hl };
    },
    cell(i, d) { if (d && noteMode && sel === i) { note(i, d); return; } sel = i; go(); draw(); },
    digit(d, nm) { if (sel == null) { coach('Pick a cell first', 'Tap an empty cell, then a number.'); return; } if (nm || noteMode) note(sel, d); else place(sel, d); },
    erase() { if (sel == null || given[sel] || G.done) return; push(); if (G.vals[sel]) G.vals[sel] = 0; else G.notes[sel] = 0; after(); },
    undo() { if (!hist.length || G.done) return; fut.push([G.vals.slice(), G.notes.slice()]); const [v, n] = hist.pop(); G.vals = v; G.notes = n; hint = null; chk = null; persist(); draw(); },
    redo() { if (!fut.length || G.done) return; hist.push([G.vals.slice(), G.notes.slice()]); const [v, n] = fut.pop(); G.vals = v; G.notes = n; hint = null; chk = null; after(); },
    hint: doHint, auto: autoNotes, pairs: pairMarks, check: checkNotes,
    stuck() { if (R) nextRoutine(); else startRoutine(); },
    tools: () => G.done ? [{ id: 'new', label: 'New puzzle', main: true }] : [{ id: 'notes', label: 'Notes', on: noteMode }, { id: 'erase', label: 'Erase' }, { id: 'undo', label: 'Undo' }, S.set.notes === 'smart' ? { id: 'pairs', label: 'Pairs' } : { id: 'auto', label: 'Full notes' }, { id: 'check', label: 'Check' }, { id: 'stuck', label: R ? 'Next' : 'Stuck', on: !!R }, { id: 'copy', label: 'Copy' }, { id: 'hint', label: 'Hint', main: true }],
    tool(id) { if (id === 'new') startGame(G.tier <= 5 ? G.tier : 3); else if (id === 'copy') copyPuzzle(G.puzzle); else if (this[id]) this[id](); },
    exportVals: () => G.puzzle,
    enter() { if (G.done) startGame(G.tier <= 5 ? G.tier : 3); else if (R) nextRoutine(); },
    move(i) { sel = i; draw(); },
    getSel: () => sel,
    watch() {
      if (G.done || !run || focusOn() || !S.set.breaks || G.brk) return;
      if (now() >= 15 * 60000) { G.brk = 1; stop(); persist(); openBreak(2, 'Fifteen minutes on this board', 'Step away for two minutes. Look at something far away. Fresh eyes usually spot the move in the first minute back.', () => go()); }
    },
    pause() { wasRun = run; stop(); persist(); }, resume() { if (wasRun) go(); },
    leave() { stop(); persist(); }
  };
}

/* ---------------- drills ---------------- */
function drillState(tech) {
  const s = E.decodeState(pick(D.drills[tech])); const t = E.randomTransform();
  return { v: Int8Array.from(E.transformVals(Array.from(s.v), t)), c: E.transformCands(s.c, t) };
}
function startDrill(techs, n, o = {}) {
  techs = techs.filter(t => DRILLABLE.includes(t)); if (!techs.length) return;
  if (o.path) pathCtx(techs[0], o);
  setA(drillA({ techs, n, block: o.block || null, label: o.label, path: o.path || (techs.length === 1 ? techs[0] : null) }));
}
function drillA(o) {
  let k = 0, res = [], cur = null, sel = null, t0 = 0, endAt = null, over = false, endActs = null;
  const given = new Array(81).fill(true);
  function load() {
    const tech = pick(o.techs); const state = drillState(tech); const inst = E.allSteps(E.cloneState(state), tech, 40);
    if (!inst.length) return load();
    const place = !!(inst[0].place && inst[0].place.length);
    const valid = new Set(); for (const s of inst) for (const [i, d] of place ? s.place : s.elim) valid.add(i * 10 + d);
    const first = !cur;
    cur = { tech, state, inst, place, valid, marks: new Set(), ans: null, hint: 0 }; sel = null; t0 = performance.now(); endAt = null;
    if (!first) swapAnim(); draw(); prompt();
  }
  function prompt() {
    const t = cur.tech;
    msg(`Find the ${t}`, cur.place ? 'Select the cell and enter the digit it forces.' : 'Tap every candidate it removes (or select a cell and press digits), then press Enter.', [{ label: cur.place ? 'Show answer' : 'Submit', c: 'p', fn: () => answer(null) }]);
  }
  function answer(pk) {
    if (!cur || cur.ans) return; endAt = performance.now(); const ms = endAt - t0;
    let ok = false, best = cur.inst[0], perfect = false;
    if (cur.place) { ok = pk != null && cur.valid.has(pk); if (pk != null) { best = cur.inst.find(s => s.place.some(([i, d]) => i * 10 + d === pk)) || best; cur.marks = new Set([pk]); } }
    else {
      const m = [...cur.marks]; ok = m.length > 0 && m.every(x => cur.valid.has(x)); let bo = -1;
      for (const s of cur.inst) { const e = new Set(s.elim.map(([i, d]) => i * 10 + d)); const ov = m.filter(x => e.has(x)).length; if (ov > bo) { bo = ov; best = s; } }
      perfect = ok && best.elim.every(([i, d]) => cur.marks.has(i * 10 + d));
    }
    if (cur.hint) ok = false;
    cur.ans = { ok, best, ms, perfect }; res.push({ tech: cur.tech, ok, ms });
    if (ok) { FX.sfx.unit(); FX.banner(perfect || cur.place ? `Correct \u00b7 ${FX.cheerWord(ms)}` : 'Correct', 'clear'); } else if (cur.marks.size || pk != null) { FX.sfx.bad(); FX.shake(); }
    rec('d', { tech: cur.tech, ok: ok ? 1 : 0, ms: Math.round(ms), p: perfect ? 1 : 0, h: cur.hint ? 1 : 0 });
    draw();
    const last = k + 1 >= o.n;
    const head = ok ? (perfect || cur.place ? `Correct in ${fmtS(ms)}` : `Correct in ${fmtS(ms)}, more to find`) : cur.marks.size || cur.place && pk != null ? 'Not quite' : 'Here it is';
    msg(head, best.text, [{ label: last ? 'Finish' : 'Next', c: 'p', fn: next }], ok);
  }
  function next() {
    if (!cur || !cur.ans) return;
    k++;
    if (k >= o.n) return finish();
    load();
  }
  function finish() {
    over = true; cur = null; draw();
    const okN = res.filter(r => r.ok).length, md = med(res.filter(r => r.ok).map(r => r.ms));
    markBlock(o.block);
    const per = {}; for (const r of res) { (per[r.tech] ||= [0, 0]); per[r.tech][1]++; if (r.ok) per[r.tech][0]++; }
    const worst = Object.entries(per).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    const again = { label: 'Drill again', fn: () => startDrill(o.techs, o.n, { label: o.label, path: o.path, block: o.block }) };
    let note = '';
    if (o.path) {
      const pass = res.length >= Math.min(10, o.n) && okN / res.length >= 0.8;
      if (pass) { markPath(o.path, 'd'); endActs = pathActs(o.path, o, again); note = ' Drill step passed.'; }
      else { endActs = [Object.assign({}, again, { c: 'p' }), { label: 'Review the lesson', fn: () => study(o.path) }, { label: 'Your path', fn: () => { pathSel = o.path; setTab('path'); } }]; note = ` Score 80% over ${Math.min(10, o.n)} or more to pass this step.`; }
    } else endActs = [Object.assign({}, again, { c: 'p', label: 'Run it again' })].concat(o.block ? [{ label: 'Back to today', fn: () => setTab('today') }] : []);
    draw(); renderPane();
    msg(`${okN} of ${res.length} correct`, `Median time on correct answers: ${fmtS(md)}.${Object.keys(per).length > 1 && worst ? ` Weakest here: ${worst[0]} (${worst[1][0]}/${worst[1][1]}).` : ''}${note}`, endActs, okN / res.length >= 0.9);
  }
  function toggle(i, d) { if (!cur || cur.ans || cur.place) return; if (!(cur.state.c[i] & bit(d))) return; const key = i * 10 + d; cur.marks.has(key) ? cur.marks.delete(key) : cur.marks.add(key); draw(); }
  const A = {
    type: 'drill',
    title: () => over ? 'Drill finished' : cur ? cur.tech : 'Drill',
    tag: () => o.block ? 'Plan' : 'Drill',
    meta: () => `${Math.min(k + 1, o.n)} of ${o.n} · ${res.filter(r => r.ok).length} correct`,
    time: () => cur ? (endAt || performance.now()) - t0 : 0,
    spec() {
      const cls = new Array(81).fill(''), cand = new Map(); let links = [];
      if (!cur) return { vals: new Array(81).fill(0), given, notes: null, sel: null, cls, cand };
      for (const key of cur.marks) cand.set(key, 'mk');
      if (cur.hint && !cur.ans) links = stepVisual(cur.inst[0], cur.hint, cls, cand);
      if (cur.ans) {
        links = stepVisual(cur.ans.best, 3, cls, cand);
        for (const key of cur.marks) if (!cur.valid.has(key)) cand.set(key, 'mk miss');
        if (cur.place && cur.marks.size) { const key = [...cur.marks][0]; const i = (key / 10) | 0; cls[i] += cur.ans.ok ? ' good' : ' bad'; }
      }
      return { vals: cur.state.v, given, notes: cur.state.c, sel, cls, cand, links, ld: cur.ans ? cur.ans.best.digit : cur.hint ? cur.inst[0].digit : null, hl: cur.ans ? cur.ans.best.digit || 0 : cur.hint ? cur.inst[0].digit || 0 : null };
    },
    cell(i, d) { sel = i; if (cur && !cur.place && d && !cur.ans) toggle(i, d); else draw(); },
    digit(d) { if (!cur || sel == null) return; if (cur.ans) return; if (cur.place) { if (!cur.state.v[sel]) answer(sel * 10 + d); } else toggle(sel, d); },
    erase() { if (cur && !cur.ans && sel != null) { for (let d = 1; d <= 9; d++) cur.marks.delete(sel * 10 + d); draw(); } },
    hint() { if (!cur || cur.ans) return; cur.hint = Math.min(2, cur.hint + 1); draw(); msg(cur.hint === 1 ? 'Look here' : 'The pattern', cur.hint === 1 ? 'The highlighted units hold the pattern. Hinted answers count as misses.' : 'Now find what it removes.', [{ label: 'Submit', c: 'p', fn: () => answer(null) }]); },
    tools: () => over ? (endActs && endActs[0] && !/again/i.test(endActs[0].label) ? [{ id: 'again', label: 'Again' }].concat(o.path ? [{ id: 'path', label: 'Path' }] : []).concat([{ id: 'go', label: endActs[0].label.replace(/^Next lesson: .*/, 'Next lesson').replace(/^Next: /, '').replace(/^./, c => c.toUpperCase()), main: true }]) : [{ id: 'again', label: 'Again', main: true }].concat(o.path ? [{ id: 'path', label: 'Path' }] : [])) : [{ id: 'erase', label: 'Clear cell' }, { id: 'clear', label: 'Clear all' }, { id: 'hint', label: 'Hint' }, { id: 'show', label: 'Show' }, { id: 'submit', label: cur && cur.ans ? 'Next' : 'Submit', main: true }],
    tool(id) {
      if (id === 'again') startDrill(o.techs, o.n, { label: o.label, path: o.path, block: o.block });
      else if (id === 'go') { if (endActs && endActs[0]) endActs[0].fn(); }
      else if (id === 'path') { pathSel = o.path; setTab('path'); }
      else if (id === 'clear') { if (cur && !cur.ans) { cur.marks.clear(); draw(); } }
      else if (id === 'show') { if (cur && !cur.ans) { cur.marks.clear(); cur.hint = 1; answer(null); } }
      else if (id === 'submit') this.enter();
      else if (this[id]) this[id]();
    },
    enter() { if (over) return endActs && endActs[0] ? endActs[0].fn() : startDrill(o.techs, o.n, { label: o.label }); if (!cur) return; if (cur.ans) next(); else if (!cur.place) answer(null); },
    move(i) { sel = i; draw(); }, getSel: () => sel
  };
  setTimeout(load, 0);
  return A;
}

/* ---------------- sprints ---------------- */
function singlePos() {
  for (let tries = 0; tries < 30; tries++) {
    const tier = pick([1, 2, 2, 3, 4]); const [ps] = pick(D.bank[tier]);
    const p = E.transformVals(E.fromStr(ps), E.randomTransform()); const sol = E.solution(p); const s = E.makeState(p);
    const empt = p.filter(x => !x).length; const k = Math.floor(Math.random() * Math.max(1, empt - 12));
    for (let j = 0; j < k; j++) { const stp = E.nextStep(s, { only: SINGLES }); if (!stp) break; E.applyStep(s, stp); }
    if (E.nextStep(s, { only: SINGLES })) return { v: Array.from(s.v), sol };
  }
  return null;
}
function singleA(o) {
  let k = 0, errs = 0, skips = 0, run1 = 0, times = [], cur = null, it = null, lastIt = null, sel = null, t0 = performance.now(), tItem = t0, over = false, endT = 0, hold = null, holdT = 0;
  const items = [], given = new Array(81).fill(true);
  const newItem = () => { cur = singlePos(); it = { v: vstr(cur.v), sol: Array.from(cur.sol).join(''), wrong: [], ans: null, ms: 0, skip: false, guess: false, lucky: false }; items.push(it); };
  newItem();
  const nextBoard = () => { clearTimeout(holdT); hold = null; newItem(); sel = null; tItem = performance.now(); swapAnim(); draw(); };
  const guessN = () => items.filter(x => x.guess || x.lucky).length;
  const A = {
    type: 'single', title: () => over ? 'Sprint finished' : 'Singles sprint', tag: () => o.block ? 'Plan' : 'Sprint',
    meta: () => `${k} of ${o.n} found · ${errs} wrong${skips ? ` · ${skips} skipped` : ''}`, time: () => (over ? endT : performance.now()) - t0,
    spec: () => { const cls = new Array(81).fill(''); if (hold != null) cls[hold] = ' good place'; return { vals: cur.v, given, notes: null, sel, cls, counts: false }; },
    cell(i) { if (hold != null) return; sel = i; draw(); },
    digit(d) {
      if (over || hold != null) return;
      if (sel == null) { coach('Pick a cell first', 'Tap an empty cell, then the digit that must go there.'); return; }
      if (cur.v[sel]) return;
      if (d === cur.sol[sel]) {
        const ms = performance.now() - tItem; times.push(ms); k++; const i = sel; run1++;
        it.ans = [i, d]; it.ms = Math.round(ms); it.lucky = !SCN.route(cur.v, i, d); lastIt = it;
        FX.sfx.good(Math.min(run1, 10)); FX.float(i, run1 >= 3 ? `${FX.cheerWord(ms)} · ×${run1}` : FX.cheerWord(ms), run1 >= 5 ? 'combo' : '');
        cur.v = cur.v.slice(); cur.v[i] = d; sel = null;
        if (k >= o.n) { hold = i; draw(); return finish(); }
        hold = i; draw();
        msg(`Correct: ${k} of ${o.n} in ${fmtS(ms)}`, it.lucky ? 'Right digit, but no single forced it on that board. It goes in your review.' : 'A new board comes up next. If you guessed that one, tap Guessed.', [], !it.lucky);
        holdT = setTimeout(nextBoard, 550);
      } else {
        errs++; run1 = 0; if (it.wrong.length < 12) it.wrong.push([sel, d]);
        FX.sfx.bad(); FX.shake(); flash(sel, 'bad'); msg(`Not ${d}`, `${E.rc(sel)} isn't ${d}. Keep scanning, or tap Skip and review it at the end.`);
      }
    },
    erase() {}, hint() {},
    skip() {
      if (over) return; if (hold != null) { nextBoard(); return; }
      it.skip = true; it.ms = Math.round(performance.now() - tItem); skips++; run1 = 0; lastIt = it; nextBoard();
      msg('Skipped', `Board ${items.length - 1} is saved for your review at the end. Find the single on this one.`);
    },
    guess() {
      if (over) return;
      const tgt = hold != null ? it : (!it.wrong.length && lastIt && lastIt.ans && performance.now() - tItem < 6000) ? lastIt : it;
      tgt.guess = !tgt.guess; const n = items.indexOf(tgt) + 1;
      FX.banner(tgt.guess ? `Board ${n} marked guessed` : `Board ${n} unmarked`); draw();
    },
    tools: () => over ? [{ id: 'review', label: 'Review' }, { id: 'again', label: 'Again', main: true }] : [{ id: 'skip', label: 'Skip' }, { id: 'guess', label: 'Guessed', on: hold != null ? it.guess : !!(lastIt && lastIt.guess && !it.wrong.length && performance.now() - tItem < 6000) || it.guess }, { id: 'end', label: 'End sprint' }],
    tool(id) { if (id === 'again') startSingle(o.n); else if (id === 'review') startReview(false); else if (id === 'skip') this.skip(); else if (id === 'guess') this.guess(); else if (id === 'end') finish(); },
    enter() { if (over) startSingle(o.n); }, move(i) { if (hold == null) { sel = i; draw(); } }, getSel: () => sel,
    leave() { clearTimeout(holdT); }, exportVals: () => cur.v
  };
  function finish() {
    if (over) return;
    over = true; endT = performance.now(); const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
    if (!it.ans && !it.skip) { if (it.wrong.length) { it.skip = true; it.ms = Math.round(performance.now() - tItem); } else items.pop(); }
    if (items.length) { S.review = { at: Date.now(), kind: 'single', items: items.slice(-60) }; save(); }
    if (times.length) rec('p', { kind: 'single', n: times.length, ms: Math.round(endT - t0), avg: Math.round(avg), err: errs, skip: skips });
    if (k >= o.n) markBlock(o.block); draw();
    const flagged = items.filter(revFlag).length;
    const acts = (flagged ? [{ label: `Review ${flagged} board${flagged > 1 ? 's' : ''}`, c: 'p', fn: () => startReview(false) }, { label: 'Run it again', fn: () => startSingle(o.n) }] : [{ label: 'Run it again', c: 'p', fn: () => startSingle(o.n) }, { label: 'Review all', fn: () => startReview(true) }]).concat(o.block ? [{ label: 'Back to today', fn: () => setTab('today') }] : []);
    msg(`${times.length} singles, ${fmtS(avg)} each`, `${errs} wrong, ${skips} skipped, ${guessN()} guessed or not forced. ${flagged ? 'Walk back through the ones that went wrong: each shows the scan route that finds it.' : 'Clean run.'} Target is under 4s a find; elite solvers average about 2s.`, acts, avg != null && avg < 4000 && !flagged);
  }
  return A;
}
const revFlag = x => x.skip || x.guess || x.lucky || (x.wrong && x.wrong.length) || (x.off && x.off.length);
function startSingle(n, block) { setA(singleA({ n, block })); msg('Singles sprint', 'Each board has at least one full house, hidden single or naked single. Tap the cell, then its digit. No pencil marks: scan. Stuck? Skip it. Guessed one? Tap Guessed. Both come back in your review.'); }
function startReview(all) {
  const R = S.review; if (!R || !R.items || !R.items.length) { msg('Nothing to review yet', 'Run a sprint first. Boards you skip, miss or guess come back here.'); return; }
  let list = all ? R.items : R.items.filter(revFlag); if (!list.length) list = R.items;
  setA(reviewA(list, R.kind, all || list === R.items));
}
// Walk back through sprint boards: try again, then see the scan route that finds the single
function reviewA(list, kind, isAll) {
  let k = 0, sel = null, v = null, sol = null, st = null, shown = false, solved = false;
  const given = new Array(81).fill(true);
  const why = x => {
    const a = [];
    if (x.skip) a.push('you skipped it');
    if (x.wrong && x.wrong.length) a.push('you tried ' + x.wrong.slice(0, 4).map(([i, d]) => `${d} in ${E.rc(i)}`).join(', ') + (x.wrong.length > 4 ? ` and ${x.wrong.length - 4} more` : ''));
    if (x.guess) a.push('you marked it as a guess');
    if (x.lucky && x.ans) a.push(`your ${x.ans[1]} in ${E.rc(x.ans[0])} was right, but nothing forced it yet`);
    if (x.off && x.off.length) a.push(`${x.off.length} cell${x.off.length > 1 ? 's' : ''} had wrong marks`);
    if (!a.length) a.push(x.ans ? `you found it in ${fmtS(x.ms)}` : 'clean');
    const s = a.join('; '); return s[0].toUpperCase() + s.slice(1) + '.';
  };
  function pickRoute() {
    const x = list[k];
    if (x.ans && !x.lucky) return SCN.route(v, x.ans[0], x.ans[1]);
    for (const [i] of x.wrong || []) { const r = SCN.route(v, i, sol[i]); if (r) return r; }
    return SCN.first(v);
  }
  function prep() { const x = list[k]; v = vfrom(x.v); sol = vfrom(x.sol || ''); sel = null; shown = false; solved = false; st = kind === 'single' ? pickRoute() : null; }
  function load() { prep(); draw(); say(); }
  prep();
  function say() {
    const x = list[k], head = `${kind === 'single' ? 'Board' : 'Unit'} ${k + 1} of ${list.length}`;
    if (kind !== 'single') { msg(head + (shown ? ` · ${E.uname(x.u)}` : ''), shown ? 'Green marks are the candidates you missed, red ones shouldn\'t be there. A cell keeps every digit its row, column and box don\'t already hold.' : `${why(x)} Tap Answer to see every candidate in ${E.uname(x.u)}.`); return; }
    if (!st) { msg(head, why(x) + ' No single on this board: it needs pencil marks.'); return; }
    if (!shown) { msg(head, `${why(x)} Try it again without guessing: ${scanAsk(st)}`, [{ label: 'Show route', c: 'p', fn: () => { shown = true; draw(); say(); } }]); return; }
    msg(`${head} · ${RTN[st.how] || SCN.scanLabel(st)}`, SCN.say(st), [{ label: k + 1 < list.length ? 'Next board' : 'Finish', c: 'p', fn: () => go(1) }], true);
  }
  function go(n) { const j = k + n; if (j < 0 || j >= list.length) { if (j >= list.length) { msg('Review done', `You walked back through ${list.length} board${list.length > 1 ? 's' : ''}. Run another sprint while the routes are fresh.`, [{ label: 'Run a sprint', c: 'p', fn: () => startSingle(20) }, { label: 'Review again', fn: () => { k = 0; load(); } }], true); } return; } k = j; swapAnim(); load(); }
  const A = {
    type: 'review', title: () => kind === 'single' ? 'Sprint review' : 'Notes sprint review', tag: () => 'Review',
    meta: () => `${k + 1} of ${list.length}${isAll ? '' : ' to review'}`,
    spec() {
      const x = list[k];
      if (kind !== 'single') {
        const cls = new Array(81).fill(''), cand = new Map(), truth = E.makeState(v).c, cellsU = E.UNITS[x.u].filter(i => !v[i]);
        for (const i of cellsU) { cls[i] += ' unit'; const have = (x.notes && x.notes[i]) || 0; for (let d = 1; d <= 9; d++) { const w = truth[i] & bit(d), h = have & bit(d); if (shown) { if (w && !h) cand.set(i * 10 + d, 'pl'); else if (!w && h) cand.set(i * 10 + d, 'mk'); } } }
        const notes = new Array(81).fill(0); for (const i of cellsU) notes[i] = shown ? truth[i] : ((x.notes && x.notes[i]) || 0);
        return { vals: v, given, notes, sel, cls, cand, counts: false };
      }
      if (!st) return { vals: v, given, notes: null, sel, cls: new Array(81).fill(''), counts: false };
      const V = scanVis(st, shown);
      if (!shown) for (const [i] of x.wrong || []) V.cls[i] += ' bad';
      if (solved && !shown) { V.vals[solved[0]] = solved[1]; V.cls[solved[0]] += ' good place'; }
      return { vals: V.vals, given, notes: V.notes, sel, cls: V.cls, cand: V.cand, links: V.links, svg: V.svg, counts: false };
    },
    cell(i) { sel = i; draw(); },
    digit(d) {
      if (kind !== 'single' || shown || solved) return;
      if (sel == null) { coach('Pick a cell first', 'Tap the cell you think is forced, then its digit.'); return; }
      if (v[sel]) return;
      if (d !== sol[sel]) { FX.sfx.bad(); FX.shake(); flash(sel, 'bad'); msg(`Not ${d}`, `${E.rc(sel)} isn't ${d}. ${scanAsk(st)}`, [{ label: 'Show route', c: 'p', fn: () => { shown = true; draw(); say(); } }]); return; }
      const r = SCN.route(v, sel, d); FX.sfx.good(3);
      if (r) { st = r; shown = true; draw(); msg(`Yes: ${d} in ${E.rc(sel)} · ${RTN[r.how] || SCN.scanLabel(r)}`, 'That one is forced. ' + SCN.say(r), [k + 1 < list.length ? { label: 'Next board', c: 'p', fn: () => go(1) } : { label: 'Finish', c: 'p', fn: () => go(1) }], true); }
      else { solved = [sel, d]; draw(); msg(`Right digit, but it's a guess here`, `${d} is correct in ${E.rc(sel)}, yet nothing on this board forces it yet. That's the double-guessing to train out. The forced move is elsewhere: ${scanAsk(st)}`, [{ label: 'Show route', c: 'p', fn: () => { solved = false; shown = true; draw(); say(); } }]); }
    },
    erase() {}, hint() { shown = true; draw(); say(); },
    tools: () => [{ id: 'prev', label: 'Prev' }, { id: 'show', label: shown ? 'Hide route' : kind === 'single' ? 'Show route' : 'Answer', on: shown }, { id: 'copy', label: 'Copy' }, { id: 'next', label: k + 1 < list.length ? 'Next' : 'Finish', main: true }],
    tool(id) { if (id === 'prev') go(-1); else if (id === 'next') go(1); else if (id === 'show') { shown = !shown; solved = false; draw(); say(); } else if (id === 'copy') copyPuzzle(v, 'Board'); },
    enter() { if (shown) go(1); else { shown = true; draw(); say(); } }, move(i) { sel = i; draw(); }, getSel: () => sel,
    exportVals: () => v
  };
  setTimeout(say, 0);
  return A;
}
/* ---------------- scan guide: any puzzle, stepped through in scan order ---------------- */
let GUIDE = null; // { p, R } of the last puzzle loaded into the guide
function parsePuzzle(txt) { return E.fromStr(String(txt || '').replace(/[_xX*?]/g, '.').replace(/[^0-9.]/g, '')); }
function startGuide(p) {
  const n = E.solveCount(p, 2);
  if (n !== 1) return n ? 'That puzzle has more than one solution, so there is no single route through it.' : 'That puzzle has no solution. Check for a typo.';
  const R = SCN.solve(p); if (!R.steps.length) return 'I couldn\'t find a first move on that puzzle.';
  GUIDE = { p: p.slice(), R }; S.guideP = vstr(p); save();
  tab = 'scan'; setA(guideA(p, R)); return '';
}
function guideA(p, R) {
  const steps = R.steps, given = p.map(x => x !== 0);
  let k = 0, practice = false, reveal = false, sel = null, miss = 0;
  const cur = () => steps[k];
  const counts = () => { const c = {}; for (const s of steps) { const n = s.type === 'hidden' ? (s.unit >= 18 ? 'Box scan' : 'Line scan') : s.type === 'full' ? 'Full house' : s.type === 'naked' ? 'Naked single' : s.type === 'locked' ? (s.kind === 'pointing' ? 'Pointing' : 'Claiming') : s.tech; c[n] = (c[n] || 0) + 1; } const o = {}; for (const [n, x] of Object.entries(c)) o[x > 1 && !/ing$/.test(n) ? n + 's' : n] = x; return o; };
  function say() {
    const st = cur(), head = `Step ${k + 1} of ${steps.length} · ${RTN[st.how] || SCN.scanLabel(st)}`;
    if (practice && !reveal) msg(`Step ${k + 1} of ${steps.length}`, scanAsk(st) + (st.cell != null && st.type !== 'locked' && st.type !== 'tech' ? ' Tap the cell.' : ' Tap Reveal when you have it.'), [{ label: 'Reveal', c: 'p', fn: () => { reveal = true; draw(); say(); } }]);
    else msg(head, SCN.say(st), [{ label: k + 1 < steps.length ? 'Next step' : 'Finish', c: 'p', fn: () => go(1) }], true);
  }
  function go(n) {
    const j = k + n;
    if (j >= steps.length) { msg(R.ok ? 'Solved' : 'The guide stops here', R.ok ? `${steps.length} steps. ${Object.entries(counts()).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${c} ${t.toLowerCase()}`).join(', ')}.` : R.reason, [{ label: 'Play this puzzle', c: 'p', fn: () => startGame(0, { puzzle: p.slice() }) }, { label: 'From the start', fn: () => { k = 0; reveal = false; draw(); say(); renderPane(); } }], R.ok); k = steps.length - 1; reveal = true; draw(); return; }
    if (j < 0) return; k = j; reveal = false; sel = null; miss = 0; draw(); say(); syncList();
  }
  function syncList() { const ol = document.getElementById('glist'); if (!ol) return; for (const b of ol.querySelectorAll('button')) b.classList.toggle('on', +b.dataset.k === k); const on = ol.querySelector('button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); }
  const A = {
    type: 'guide', title: () => 'Scan guide', tag: () => practice ? 'Practice' : 'Guide',
    meta: () => `step ${k + 1} of ${steps.length}`,
    spec() {
      const st = cur(), V = scanVis(st, reveal || !practice);
      return { vals: V.vals, given, notes: V.notes, sel, cls: V.cls, cand: V.cand, links: V.links, svg: V.svg, counts: true };
    },
    cell(i) {
      sel = i; const st = cur();
      if (practice && !reveal && st.cell != null && st.type !== 'locked' && st.type !== 'tech') {
        if (i === st.cell) { reveal = true; FX.sfx.good(3); FX.float(i, miss ? 'found' : 'first try', 'combo'); draw(); say(); return; }
        if (!st.before.v[i]) { miss++; FX.sfx.bad(); flash(i, 'bad'); coach('Not that cell', scanAsk(st)); }
      }
      draw();
    },
    digit() {}, erase() {}, hint() { reveal = true; draw(); say(); },
    tools: () => [{ id: 'prev', label: 'Prev' }, { id: 'practice', label: 'Practice', on: practice }, practice && !reveal ? { id: 'reveal', label: 'Reveal' } : { id: 'copy', label: 'Copy' }, { id: 'next', label: k + 1 < steps.length ? 'Next' : 'Finish', main: true }],
    tool(id) { if (id === 'prev') go(-1); else if (id === 'next') go(1); else if (id === 'practice') { practice = !practice; reveal = false; draw(); say(); } else if (id === 'reveal') { reveal = true; draw(); say(); } else if (id === 'copy') copyPuzzle(p); },
    enter() { if (practice && !reveal) { reveal = true; draw(); say(); } else go(1); }, move(i) { sel = i; draw(); }, getSel: () => sel,
    jump(j) { k = Math.max(0, Math.min(steps.length - 1, j)); reveal = false; sel = null; draw(); say(); syncList(); },
    exportVals: () => p, counts, steps
  };
  setTimeout(() => { say(); syncList(); }, 0);
  return A;
}
function candPos() {
  for (let tries = 0; tries < 40; tries++) {
    const tier = pick([3, 4, 4, 5]); const [ps] = pick(D.bank[tier]);
    const p = E.transformVals(E.fromStr(ps), E.randomTransform()); const s = E.makeState(p);
    const k = Math.floor(Math.random() * 10);
    for (let j = 0; j < k; j++) { const stp = E.nextStep(s, { only: SINGLES }); if (!stp) break; E.applyStep(s, stp); }
    const us = []; for (let u = 0; u < 27; u++) { const e = E.UNITS[u].filter(i => !s.v[i]).length; if (e >= 4 && e <= 7) us.push(u); }
    if (!us.length) continue;
    const boxes = us.filter(u => u >= 18); const u = boxes.length && Math.random() < 0.6 ? pick(boxes) : pick(us);
    return { v: Array.from(s.v), u, cellsU: E.UNITS[u].filter(i => !s.v[i]), truth: s.c };
  }
  return null;
}
function candA(o) {
  let k = 0, cur = candPos(), notes = new Array(81).fill(0), sel = null, t0 = performance.now(), tU = t0, done = null, errs = 0, times = [], over = false, endT = 0, skips = 0;
  const items = [];
  const item = (o2) => items.push(Object.assign({ v: vstr(cur.v), u: cur.u, notes: Array.from(notes) }, o2));
  const given = new Array(81).fill(true);
  function check() {
    if (over) return;
    if (done) { k++; if (k >= o.n) return finish(); cur = candPos(); notes = new Array(81).fill(0); done = null; sel = null; tU = performance.now(); draw(); msg('Next unit', `Fill every candidate in ${E.uname(cur.u)}.`, [{ label: 'Check', c: 'p', fn: check }]); return; }
    const bad = cur.cellsU.filter(i => notes[i] !== cur.truth[i]); const ms = performance.now() - tU;
    done = { bad, ms }; times.push(ms); errs += bad.length; item({ off: bad, ms: Math.round(ms) }); draw();
    msg(bad.length ? `${bad.length} cell${bad.length > 1 ? 's' : ''} off` : `Clean in ${fmtS(ms)}`, bad.length ? 'Dashed digits were missing, struck ones shouldn\'t be there.' : 'Every candidate is exactly right.', [{ label: k + 1 >= o.n ? 'Finish' : 'Next unit', c: 'p', fn: check }], !bad.length);
  }
  function finish() {
    over = true; endT = performance.now(); const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
    if (times.length) rec('p', { kind: 'cand', n: times.length, ms: Math.round(endT - t0), avg: Math.round(avg), err: errs, skip: skips });
    if (items.length) { S.review = { at: Date.now(), kind: 'cand', items: items.slice(-30) }; save(); }
    if (k + 1 >= o.n) markBlock(o.block); draw();
    const fl = items.filter(revFlag).length;
    msg(times.length ? `${times.length} units, ${fmtS(avg)} each` : 'Sprint ended', `${errs} cells with wrong marks${skips ? `, ${skips} skipped` : ''}. Aim for under 25s a unit with zero errors; elite is about 12s.`, (fl ? [{ label: `Review ${fl} unit${fl > 1 ? 's' : ''}`, c: 'p', fn: () => startReview(false) }, { label: 'Run it again', fn: () => startCand(o.n) }] : [{ label: 'Run it again', c: 'p', fn: () => startCand(o.n) }]).concat(o.block ? [{ label: 'Back to today', fn: () => setTab('today') }] : []), errs === 0 && !skips && avg < 25000);
  }
  const A = {
    type: 'cand', title: () => over ? 'Sprint finished' : 'Candidate sprint', tag: () => o.block ? 'Plan' : 'Sprint',
    meta: () => `${Math.min(k + 1, o.n)} of ${o.n} · ${errs} cells off`, time: () => (over ? endT : performance.now()) - t0,
    spec() {
      const cls = new Array(81).fill(''), cand = new Map();
      if (!over) for (const i of cur.cellsU) cls[i] += ' unit';
      if (done && !over) for (const i of cur.cellsU) {
        const ok = !done.bad.includes(i); cls[i] += ok ? ' good' : ' bad';
        if (!ok) for (let d = 1; d <= 9; d++) { const want = cur.truth[i] & bit(d), have = notes[i] & bit(d); if (want && !have) cand.set(i * 10 + d, 'miss'); if (!want && have) cand.set(i * 10 + d, 'mk'); }
      }
      return { vals: cur.v, given, notes, sel, cls, cand, counts: false };
    },
    cell(i, d) { sel = i; if (d && !done && cur.cellsU.includes(i)) { notes[i] ^= bit(d); } draw(); },
    digit(d) { if (sel == null || done || !cur.cellsU.includes(sel)) return; notes[sel] ^= bit(d); draw(); },
    erase() { if (sel != null && !done) { notes[sel] = 0; draw(); } }, hint() {},
    tools: () => over ? [{ id: 'review', label: 'Review' }, { id: 'again', label: 'Again', main: true }] : [{ id: 'erase', label: 'Erase' }, { id: 'clear', label: 'Clear unit' }, { id: 'skip', label: 'Skip' }, { id: 'end', label: 'End' }, { id: 'check', label: done ? 'Next' : 'Check', main: true }],
    exportVals: () => cur.v,
    tool(id) { if (id === 'again') startCand(o.n); else if (id === 'review') startReview(false); else if (id === 'skip') { if (over) return; if (!done) { item({ skip: true }); skips++; } k++; if (k >= o.n) return finish(); cur = candPos(); notes = new Array(81).fill(0); done = null; sel = null; tU = performance.now(); swapAnim(); draw(); msg('Skipped', `Saved for your review. Fill every candidate in ${E.uname(cur.u)}.`, [{ label: 'Check', c: 'p', fn: check }]); } else if (id === 'check') check(); else if (id === 'clear') { if (!done) { for (const i of cur.cellsU) notes[i] = 0; draw(); } } else if (id === 'end') { if (times.length || items.length) finish(); else setTab('drills'); } else if (this[id]) this[id](); },
    enter() { if (over) startCand(o.n); else check(); }, move(i) { sel = i; draw(); }, getSel: () => sel
  };
  setTimeout(() => msg('Candidate sprint', `Pencil-mark every candidate in the highlighted ${E.uname(cur.u)}. Tap a digit position inside a cell, or select the cell and press digits. Enter checks.`, [{ label: 'Check', c: 'p', fn: check }]), 0);
  return A;
}
function startCand(n, block) { setA(candA({ n, block })); noteMode = true; draw(); }

/* ---------------- hunts: one pattern only, on a full puzzle ---------------- */
const HUNTABLE = ['Full house', 'Hidden single', ...DRILLABLE];
/* ---------------- the path: every technique as lesson -> hunt -> drill, saved as you go ---------------- */
const PATH = E.TECHS.map(t => t[0]);
const PSTEP = { l: 'Lesson', h: 'Hunt', d: 'Drill' };
const PN = { h: 6, d: 12 };
const stepsOf = t => ['l', ...(HUNTABLE.includes(t) ? ['h'] : []), ...(DRILLABLE.includes(t) ? ['d'] : [])];
const pdone = (t, s) => !!(S.path[t] && S.path[t][s]);
const techDone = t => stepsOf(t).every(s => pdone(t, s));
const techPct = t => stepsOf(t).filter(s => pdone(t, s)).length / stepsOf(t).length;
let pathSel = null;
// The first step not yet done, starting with technique `from` and wrapping round
function pathNext(from) {
  const i0 = from ? Math.max(0, PATH.indexOf(from)) : 0;
  for (let j = 0; j < PATH.length; j++) { const t = PATH[(i0 + j) % PATH.length]; for (const s of stepsOf(t)) if (!pdone(t, s)) return { t, s }; }
  return null;
}
const nextTech = t => { const i = PATH.indexOf(t); for (let j = 1; j < PATH.length; j++) { const x = PATH[(i + j) % PATH.length]; if (!techDone(x)) return x; } return PATH[(i + 1) % PATH.length]; };
const stepLabel = (x, short) => x.s === 'l' ? (short ? 'Lesson' : `Lesson: ${x.t}`) : x.s === 'h' ? (short ? `Hunt ${PN.h}` : `Hunt ${PN.h} × ${x.t}`) : (short ? `Drill ${PN.d}` : `Drill: ${x.t}`);
function pathGo(x, o = {}) {
  if (!x) return; pathSel = x.t;
  if (x.s === 'l') study(x.t, o); else if (x.s === 'h') startHunt(x.t, PN.h, o); else startDrill([x.t], PN.d, Object.assign({ path: x.t }, o));
}
// Saves a finished step. Returns 'tech' when it completes the technique, 'new' for a first finish, 'again' otherwise
function markPath(t, s, extra) {
  const P = S.path[t] || (S.path[t] = {}); const was = techDone(t), first = !P[s];
  if (first) P[s] = Date.now(); if (extra) Object.assign(P, extra);
  save(); sync('meta');
  const n = curDay(), p = dayPlan(n);
  p.B.forEach((b, k) => { if (!isDone(n, k) && b.tech === t && ((s === 'l' && b.k === 'lesson') || (s === 'h' && b.k === 'hunt'))) markBlock(bkey(n, k)); });
  if (!was && techDone(t)) { setTimeout(() => { FX.sfx.win(); FX.banner(`${t} complete`, 'digit'); confetti(); }, 300); return 'tech'; }
  if (first) setTimeout(() => FX.banner(`${PSTEP[s]} complete`, 'clear'), 200);
  return first ? 'new' : 'again';
}
// The buttons at the end of a lesson, hunt or drill: the next step first, then the next lesson, then the repeat
function pathActs(t, o, again) {
  const acts = [], nx = pathNext(t);
  if (nx) acts.push({ label: nx.t === t ? ({ l: 'Next: the lesson', h: 'Next: hunt it', d: 'Next: drill it' })[nx.s] : nx.s === 'l' ? `Next lesson: ${nx.t}` : `Next: ${stepLabel(nx)}`, c: 'p', fn: () => pathGo(nx) });
  const nt = nextTech(t);
  if (!nx || nx.t === t) { if (nt !== t) acts.push({ label: `Skip to ${nt}`, fn: () => pathGo({ t: nt, s: stepsOf(nt).find(s => !pdone(nt, s)) || 'l' }) }); }
  if (again) acts.push(Object.assign({}, again, acts.length ? {} : { c: 'p' }));
  if (o && o.block) acts.push({ label: 'Back to today', fn: () => setTab('today') });
  else acts.push({ label: 'Your path', fn: () => { pathSel = t; setTab('path'); } });
  return acts;
}
function pathCtx(t, o) { pathSel = t; if (!o || !o.block) tab = 'path'; }
const dshort = ts => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function pathPane() {
  const ts = techStats(), doneN = PATH.filter(techDone).length, nx = pathNext(), pct = Math.round(doneN / PATH.length * 100);
  const sel = pathSel && PATH.includes(pathSel) ? pathSel : nx ? nx.t : PATH[0], si = PATH.indexOf(sel), P = S.path[sel] || {}, st = ts[sel];
  const firstOpen = stepsOf(sel).find(s => !pdone(sel, s));
  const sub = s => s === 'l' ? (P.l ? `Done ${dshort(P.l)}. Open it again any time to refresh` : 'A worked example: the idea, where to look, your turn, the result')
    : s === 'h' ? (P.h ? `Done ${dshort(P.h)}${P.hb ? ` · best ${P.hb}` : ''}` : `Find ${PN.h} on real puzzles and ignore every other move`)
    : (P.d ? `Passed ${dshort(P.d)}${st && st.n ? ` · ${Math.round(st.acc * 100)}% lately` : ''}` : `${PN.d} positions. Score 80% to pass`);
  const steps = stepsOf(sel).map((s, j) => { const dn = pdone(sel, s); return `<li class="${dn ? 'dn' : ''}"><span class="ck">${dn ? '✓' : j + 1}</span><span class="tx"><b>${PSTEP[s]}</b><span>${esc(sub(s))}</span></span><button class="btn ${!dn && s === firstOpen ? 'p' : ''}" data-act="pgo" data-t="${esc(sel)}" data-s="${s}" id="pgo-${s}">${dn ? (s === 'l' ? 'Review' : 'Again') : 'Start'}</button></li>`; }).join('');
  const stl = stalls(7).list.map(x => x[0]).filter(t => PATH.includes(t)).slice(0, 3);
  const groups = [1, 2, 3, 4, 5].map(g => `<p class="kick" style="margin:14px 0 8px">${TIERN[g]}</p><div class="techs">${PATH.filter(t => tierOf(t) === g).map(t => { const p = techPct(t), dn = techDone(t); return `<button data-act="psel" data-t="${esc(t)}" class="${t === sel ? 'pick' : ''}${dn ? ' dn' : ''}"><b>${dn ? '✓ ' : ''}${esc(t)}</b><span>${dn ? (ts[t] && ts[t].mastered ? 'Mastered' : 'Complete') : p ? `${stepsOf(t).filter(s => pdone(t, s)).map(s => PSTEP[s]).join(', ')} done` : stl.includes(t) ? 'A stall of yours' : 'Not started'}</span><span class="m"><i style="width:${Math.round(p * 100)}%"></i></span></button>`; }).join('')}</div>`).join('');
  return `<div class="card mission"><div class="mh"><div><p class="kick">Your path · ${doneN} of ${PATH.length} techniques complete</p><h2>${nx ? (nx.s === 'l' ? 'Next lesson: ' : 'Up next: ') + esc(nx.t) : 'Path complete'}</h2></div><div class="pring" style="--p:${pct}"><b>${doneN}/${PATH.length}</b></div></div>
    <p class="sub" style="margin:0 0 12px">${nx ? esc(INFO[nx.t][0]) : 'Every technique learned, hunted and drilled. Keep them sharp with mixed drills and timed solves.'}</p>
    ${nx ? `<div class="row"><button class="btn p" data-act="pgo" data-t="${esc(nx.t)}" data-s="${nx.s}" id="path-next">${esc(stepLabel(nx))}</button></div>` : ''}</div>
  <div class="card"><div class="mh"><div><p class="kick">${TIERN[tierOf(sel)]} · technique ${si + 1} of ${PATH.length}</p><h2>${esc(sel)}${techDone(sel) ? ' <span class="pbadge">✓ Complete</span>' : ''}${st && st.mastered ? ' <span class="pbadge m">Mastered</span>' : ''}</h2></div></div>
    <p class="sub">${esc(INFO[sel][0])} <span class="spot">${esc(INFO[sel][1])}</span></p>
    <ol class="blocks">${steps}</ol>
    <div class="row" style="margin-top:12px;justify-content:space-between"><button class="btn" data-act="pmove" data-d="-1" ${si ? '' : 'disabled'}>← ${si ? esc(PATH[si - 1]) : 'Start'}</button><button class="btn" data-act="pmove" data-d="1" ${si + 1 < PATH.length ? '' : 'disabled'}>${si + 1 < PATH.length ? esc(PATH[si + 1]) : 'End'} →</button></div></div>
  <div class="card"><h2>Every technique</h2><p class="sub">Go in order or jump anywhere: it's your call. Finished steps stay saved, and you can repeat any of them.</p>${groups}</div>`;
}
function huntStart(tech) {
  if (D.drills[tech] && D.drills[tech].length) return drillState(tech);
  const [ps] = pick(D.bank[pick([1, 2])]); return E.makeState(E.transformVals(E.fromStr(ps), E.randomTransform()));
}
function startHunt(tech, n, o = {}) { if (!HUNTABLE.includes(tech)) return; pathCtx(tech, o); setA(huntA({ tech, n, block: o.block || null })); }
function huntA(o) {
  const tech = o.tech, placeMode = SINGLES.includes(tech) || tech === 'BUG+1', showNotes = !SINGLES.includes(tech) || tech === 'Naked single';
  let endActs = null, s = null, inst = [], valid = new Set(), marks = new Set(), ans = null, sel = null, found = 0, tries = 0, auto = 0, boards = 0, t0 = 0, endAt = null, over = false, tAll = performance.now(), times = [];
  const given = new Array(81).fill(true);
  function seek(first) {
    let moved = 0;
    for (let guard = 0; guard < 400; guard++) {
      if (!s || s.v.every(x => x)) { s = huntStart(tech); boards++; moved = 0; first = true; }
      inst = E.allSteps(E.cloneState(s), tech, 40);
      if (inst.length) break;
      const st = E.nextStep(s); if (!st) { s = null; continue; }
      E.applyStep(s, st); moved++; auto++;
    }
    valid = new Set(); for (const x of inst) for (const [i, d] of placeMode ? (x.place || []) : (x.elim || [])) valid.add(i * 10 + d);
    marks = new Set(); ans = null; sel = null; t0 = performance.now(); endAt = null;
    swapAnim(); draw();
    const cnt = inst.length > 1 ? `There are ${inst.length} on the board; one is enough.` : 'There is exactly one on the board.';
    msg(first ? `Hunt: ${tech}` : moved ? `Autopilot played ${moved} other move${moved > 1 ? 's' : ''}` : 'Another one is waiting', `${cnt} ${placeMode ? 'Tap the cell, then its digit.' : 'Tap every candidate it removes, then Submit.'} Ignore every other move.`, placeMode ? [] : [{ label: 'Submit', c: 'p', fn: () => answer(null) }]);
  }
  function answer(pk) {
    if (ans || over) return; endAt = performance.now(); const ms = endAt - t0;
    let ok = false, best = inst[0], perfect = false;
    if (placeMode) { ok = pk != null && valid.has(pk); if (pk != null) { best = inst.find(x => (x.place || []).some(([i, d]) => i * 10 + d === pk)) || best; marks = new Set([pk]); } }
    else {
      const m = [...marks]; ok = m.length > 0 && m.every(x => valid.has(x)); let bo = -1;
      for (const x of inst) { const e = new Set(x.elim.map(([i, d]) => i * 10 + d)); const ov = m.filter(y => e.has(y)).length; if (ov > bo) { bo = ov; best = x; } }
      perfect = ok && best.elim.every(([i, d]) => marks.has(i * 10 + d));
    }
    tries++; if (ok) { found++; times.push(ms); FX.sfx.unit(); FX.banner(`Found ${found} / ${o.n}`, 'clear'); } else if (marks.size) { FX.sfx.bad(); FX.shake(); }
    ans = { ok, best, ms, perfect };
    rec('h', { tech, ok: ok ? 1 : 0, ms: Math.round(ms), p: perfect ? 1 : 0 });
    draw();
    const last = found >= o.n || tries >= o.n * 2;
    msg(ok ? `Found it in ${fmtS(ms)}${perfect || placeMode ? '' : ', with more to remove'}` : marks.size ? 'Not quite' : 'Here it is', best.text, [{ label: last ? 'Finish' : 'Next', c: 'p', fn: next }], ok);
  }
  function next() {
    if (!ans) return;
    E.applyStep(s, ans.best);
    if (found >= o.n || tries >= o.n * 2) return finish();
    seek(false);
  }
  function finish() {
    over = true; markBlock(o.block);
    const md = med(times), cleared = found >= Math.min(o.n, PN.h), P = S.path[tech] || {};
    if (cleared) markPath(tech, 'h', md != null && (!P.hbm || md < P.hbm) ? { hbm: Math.round(md), hb: fmtS(md) } : null);
    endActs = cleared ? pathActs(tech, o, { label: 'Hunt again', fn: () => startHunt(tech, o.n, o) }) : [{ label: 'Hunt again', c: 'p', fn: () => startHunt(tech, o.n, o) }, { label: 'Your path', fn: () => { pathSel = tech; setTab('path'); } }].concat(o.block ? [{ label: 'Back to today', fn: () => setTab('today') }] : []);
    draw(); renderPane();
    msg(`${found} found in ${tries} tries`, `Median find ${fmtS(md)}. Autopilot played ${auto} other moves across ${boards} board${boards > 1 ? 's' : ''}. ${cleared ? (tries > found ? 'Hunt step complete. Misses show where the pattern still hides from you.' : 'Clean hunt. Step complete.') : `Find all ${o.n} to clear this step on your path.`}`, endActs, tries === found);
    if (tries === found && found >= 6) confetti();
  }
  function toggle(i, d) { if (ans || over || placeMode) return; if (!(s.c[i] & bit(d))) return; const k = i * 10 + d; marks.has(k) ? marks.delete(k) : marks.add(k); draw(); }
  const A = {
    type: 'drill',
    title: () => over ? 'Hunt finished' : 'Hunt: ' + tech, tag: () => o.block ? 'Plan' : 'Hunt',
    meta: () => `${found} of ${o.n} found · autopilot ${auto} moves`,
    time: () => over ? 0 : (endAt || performance.now()) - t0,
    spec() {
      const cls = new Array(81).fill(''), cand = new Map(); let links = [];
      if (!s) return { vals: new Array(81).fill(0), given, notes: null, sel: null, cls, cand };
      for (const k of marks) cand.set(k, 'mk');
      if (ans) { links = stepVisual(ans.best, 3, cls, cand); for (const k of marks) if (!valid.has(k)) cand.set(k, 'mk miss'); if (placeMode && marks.size) { const i = ([...marks][0] / 10) | 0; cls[i] += ans.ok ? ' good' : ' bad'; } }
      return { vals: s.v, given, notes: showNotes ? s.c : null, sel, cls, cand, links, ld: ans ? ans.best.digit : null, hl: ans ? ans.best.digit || 0 : null };
    },
    cell(i, d) { sel = i; if (!placeMode && d && !ans) toggle(i, d); else draw(); },
    digit(d) { if (sel == null || ans || over) return; if (placeMode) { if (!s.v[sel]) answer(sel * 10 + d); } else toggle(sel, d); },
    erase() { if (sel != null && !ans) { for (let d = 1; d <= 9; d++) marks.delete(sel * 10 + d); draw(); } },
    hint() { if (!ans && !over) answer(null); },
    tools: () => over ? [{ id: 'again', label: 'Hunt again' }, { id: 'path', label: 'Path' }].concat(endActs && endActs[0] && endActs[0].c === 'p' && !/^Hunt again/.test(endActs[0].label) ? [{ id: 'go', label: endActs[0].label.replace(/^Next lesson: .*/, 'Next lesson').replace(/^Next: /, '').replace(/^./, c => c.toUpperCase()), main: true }] : []) : [{ id: 'erase', label: 'Clear cell' }, { id: 'clear', label: 'Clear all' }, { id: 'show', label: 'Show me' }, { id: 'submit', label: ans ? 'Next' : 'Submit', main: true }],
    tool(id) { if (id === 'again') startHunt(tech, o.n, o); else if (id === 'path') { pathSel = tech; setTab('path'); } else if (id === 'go') { if (endActs && endActs[0]) endActs[0].fn(); } else if (id === 'clear') { if (!ans) { marks.clear(); draw(); } } else if (id === 'show') { if (!ans) { marks.clear(); answer(null); } } else if (id === 'submit') this.enter(); else if (this[id]) this[id](); },
    enter() { if (over) return endActs && endActs[0] ? endActs[0].fn() : startHunt(tech, o.n, o); if (ans) next(); else if (!placeMode) answer(null); },
    move(i) { sel = i; draw(); }, getSel: () => sel
  };
  setTimeout(() => seek(true), 0);
  return A;
}

/* ---------------- lessons: the idea, where to look, your turn, the result ---------------- */
function study(tech, o = {}) {
  let state = null, step = null;
  if (D.drills[tech] && D.drills[tech].length) { state = drillState(tech); step = E.allSteps(E.cloneState(state), tech, 1)[0]; }
  else for (let tries = 0; tries < 60 && !step; tries++) {
    const [ps] = pick(D.bank[1]); const s = E.makeState(E.transformVals(E.fromStr(ps), E.randomTransform())); const target = Math.floor(Math.random() * 25);
    for (let j = 0; j < 70; j++) { const stp = E.nextStep(s); if (!stp) break; if (stp.tech === tech && j >= target) { state = E.cloneState(s); step = stp; break; } E.applyStep(s, stp); }
  }
  if (!step) return;
  const given = new Array(81).fill(true), place = !!(step.place && step.place.length);
  const valid = new Set((place ? step.place : step.elim || []).map(([i, d]) => i * 10 + d));
  let stage = 0, sel = null, marks = new Set(), got = null, saved = false, acts = null, tries = 0;
  pathCtx(tech, o); location.hash = '#dojo';
  const done = () => {
    if (saved) return; saved = true;
    const r = markPath(tech, 'l');
    if (o.block) markBlock(o.block);
    if (r !== 'again' || o.block) rec('p', { kind: 'lesson', tech });
  };
  const turnText = () => place ? 'Your turn. Tap the cell this pattern fills, then its digit.' : 'Your turn. Tap every candidate this pattern removes (tap the small digit, or pick the cell and press digits), then Check.';
  const show = () => {
    if (stage === 3) { done(); acts = pathActs(tech, o, { label: 'Another example', fn: () => study(tech, o) }); }
    draw(); renderPane();
    const nav = stage < 2 ? [{ label: 'Next', c: 'p', fn: () => { stage++; show(); } }] : stage === 2 ? (place ? [{ label: 'Show me', fn: reveal }] : [{ label: 'Check', c: 'p', fn: check }, { label: 'Show me', fn: reveal }]) : acts;
    if (stage > 0 && stage < 3) nav.push({ label: 'Back', fn: () => { stage--; show(); } });
    const T = [
      [`Lesson: ${tech}`, `${INFO[tech][0]} Tap Next to see one on a real board.`],
      ['Where to look', `${INFO[tech][1]}${step.units && step.units.length ? ' Here the shaded area is ' + step.units.map(E.uname).join(' and ') + '.' : ''}`],
      ['Your turn', `${turnText()}${step.links && step.links.length ? ' Lines are links between candidates.' : ''}`],
      [got === 'ok' ? 'You found it. Lesson complete' : 'Lesson complete', (got === 'ok' ? '' : 'Here it is. ') + step.text]
    ][stage];
    msg(T[0], T[1], nav, stage === 3);
  };
  function reveal() { got = 'shown'; stage = 3; show(); }
  function win() { got = 'ok'; FX.sfx.unit(); FX.banner(tries ? 'Correct' : 'First try', 'clear'); stage = 3; show(); }
  function answer(pk) { if (valid.has(pk)) return win(); tries++; FX.sfx.bad(); FX.shake(); flash(sel, 'bad'); coach('Not that one', place ? 'Check the shaded area again: which cell has only one option?' : 'Look at what the coloured candidates rule out.'); }
  function check() {
    const m = [...marks];
    if (!m.length) { coach('Mark something first', 'Tap the candidates this pattern removes.'); return; }
    if (m.every(x => valid.has(x))) { if (m.length < valid.size) FX.float(step.elim[0][0], 'there\'s more', ''); return win(); }
    tries++; FX.sfx.bad(); FX.shake(); const bad = m.filter(x => !valid.has(x)).length;
    msg('Not quite', `${bad} of your marks ${bad > 1 ? 'aren\'t' : 'isn\'t'} removed by this pattern. A removed candidate sees every coloured candidate of the same digit.`, [{ label: 'Check', c: 'p', fn: check }, { label: 'Show me', fn: reveal }, { label: 'Back', fn: () => { stage--; show(); } }]);
  }
  const toggle = (i, d) => { if (!(state.c[i] & bit(d))) return; const k = i * 10 + d; marks.has(k) ? marks.delete(k) : marks.add(k); draw(); };
  setA({
    type: 'study', title: () => tech, tag: () => 'Lesson', meta: () => `${TIERN[tierOf(tech)]} · step ${stage + 1} of 4`, time: null,
    spec() {
      const cls = new Array(81).fill(''), cand = new Map();
      const links = stage ? stepVisual(step, stage === 3 ? 3 : stage === 2 && place ? 1 : Math.min(stage, 2), cls, cand) : [];
      if (stage === 2) for (const k of marks) cand.set(k, 'mk');
      if (stage === 3 && place) for (const [i] of step.place) cls[i] += ' good';
      return { vals: state.v, given, notes: tech === 'Naked single' || !SINGLES.includes(tech) ? state.c : null, sel: stage === 2 ? sel : null, cls, cand, links, ld: step.digit, hl: stage === 3 || (stage === 2 && !place) ? step.digit || 0 : 0 };
    },
    cell(i, d) { if (stage !== 2) return; sel = i; if (!place && d) toggle(i, d); else draw(); },
    digit(d) { if (stage !== 2 || sel == null) return; if (place) { if (!state.v[sel]) answer(sel * 10 + d); } else toggle(sel, d); },
    erase() { if (stage === 2 && sel != null) { for (let d = 1; d <= 9; d++) marks.delete(sel * 10 + d); draw(); } },
    hint() { if (stage < 2) { stage++; show(); } else if (stage === 2) reveal(); },
    tools: () => stage < 2 ? [{ id: 'back', label: 'Back' }, { id: 'another', label: 'New example' }, { id: 'next', label: 'Next', main: true }]
      : stage === 2 ? [{ id: 'back', label: 'Back' }, { id: 'show', label: 'Show me' }].concat(place ? [] : [{ id: 'check', label: 'Check', main: true }])
      : [{ id: 'another', label: 'Another' }, { id: 'path', label: 'Path' }, { id: 'go', label: acts && acts[0] && acts[0].c === 'p' ? acts[0].label.replace(/^Next lesson: .*/, 'Next lesson').replace(/^Next: /, '').replace(/^./, c => c.toUpperCase()) : 'Again', main: true }],
    tool(id) {
      if (id === 'next' && stage < 2) { stage++; show(); } else if (id === 'back' && stage > 0) { stage--; show(); } else if (id === 'another') study(tech, o);
      else if (id === 'show') reveal(); else if (id === 'check') check(); else if (id === 'path') { pathSel = tech; setTab('path'); } else if (id === 'go' && acts && acts[0]) acts[0].fn();
    },
    enter() { if (stage < 2) { stage++; show(); } else if (stage === 2 && !place) check(); else if (stage === 3 && acts && acts[0]) acts[0].fn(); }, move(i) { if (stage === 2) { sel = i; draw(); } }, getSel: () => stage === 2 ? sel : null
  });
  $('#timer').textContent = '';
  show();
}

/* ---------------- overlays, confetti ---------------- */
const MARK = id => `<svg aria-hidden="true" focusable="false" viewBox="0 0 64 64"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1c20"/><stop offset="1" stop-color="#0c0c0e"/></linearGradient><filter id="${id}f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.5"/></filter></defs><rect width="64" height="64" rx="15" fill="url(#${id}g)"/><rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".1"/><rect x="41.5" y="41.5" width="12" height="12" rx="3" fill="#ff6b3d" opacity=".55" filter="url(#${id}f)"/><rect x="10.5" y="10.5" width="12" height="12" rx="3" fill="#2c2c33"/><rect x="26" y="10.5" width="12" height="12" rx="3" fill="#2c2c33"/><rect x="10.5" y="26" width="12" height="12" rx="3" fill="#2c2c33"/><rect x="26" y="26" width="12" height="12" rx="3" fill="#2c2c33"/><rect x="10.5" y="45.5" width="12" height="4" rx="2" fill="#633428"/><rect x="26" y="43.5" width="12" height="8" rx="3" fill="#a34b31"/><rect x="45.5" y="10.5" width="4" height="12" rx="2" fill="#633428"/><rect x="43.5" y="26" width="8" height="12" rx="3" fill="#a34b31"/><rect x="41.5" y="41.5" width="12" height="12" rx="3" fill="#ff6b3d"/></svg>`;
const ovl = $('#ovl');
let brk = null;
const brkOpen = () => !!brk;
function overlay(html, cls = '') { ovl.className = 'ovl show ' + cls; ovl.innerHTML = `<div class="ocard">${html}</div>`; ovl.hidden = false; }
function closeOverlay() { ovl.hidden = true; ovl.className = 'ovl'; ovl.innerHTML = ''; }
const TIPS = ['Look at something far away for a while.', 'Roll your shoulders and unclench your jaw.', 'Get a glass of water.', 'Breathe out slowly, twice as long as you breathe in.', 'Stand up and stretch your back.'];
function openBreak(min, title, text, onDone) {
  if (A && A.pause) A.pause();
  const end = Date.now() + min * 60000;
  brk = { end, onDone };
  overlay(`<div class="ring" id="brk-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="rt"/><circle cx="60" cy="60" r="52" class="rf" id="brk-arc"/></svg><b id="brk-t">${min}:00</b></div><h2>${esc(title)}</h2><p>${esc(text)}</p><p class="tip">${esc(pick(TIPS))}</p><div class="acts"><button class="btn" id="brk-skip">Skip the break</button></div>`, 'brk');
  $('#brk-skip').onclick = () => endBreak(true);
  brk.total = min * 60000; brkTick();
}
function brkTick() {
  if (!brk) return; const left = Math.max(0, brk.end - Date.now());
  const t = $('#brk-t'); if (t) t.textContent = fmt(left);
  const a = $('#brk-arc'); if (a) a.style.strokeDashoffset = String(326.7 * (1 - left / brk.total));
  if (!left && !brk.ready) { brk.ready = true; const b = $('#brk-skip'); if (b) { b.textContent = "I'm back"; b.className = 'btn gold'; } const h = ovl.querySelector('h2'); if (h) h.textContent = 'Break over'; }
}
function endBreak(skipped) {
  const b = brk; brk = null; closeOverlay(); if (!b) return;
  if (b.onDone) b.onDone(skipped);
  if (A && A.resume) A.resume();
}
setInterval(brkTick, 500);
function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'); if (!x) { c.remove(); return; }
  const cols = ['#ff6b3d', '#ff9470', '#e3c48a', '#ececee'];
  const P = Array.from({ length: 60 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.2, y: H * 0.38, vx: (Math.random() - 0.5) * 10, vy: -Math.random() * 10 - 3, r: Math.random() * 2.5 + 1.2, c: pick(cols), a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }));
  let f = 0; const step = () => { x.clearRect(0, 0, W, H); for (const p of P) { p.vy += 0.22; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); } if (++f < 140) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}

/* ---------------- focus sessions (pomodoro) ---------------- */
const FOCUS = { short: [15, 3, 'Quick'], classic: [25, 5, 'Classic'], deep: [45, 10, 'Deep'] };
const focusOn = () => !!(S.focus && S.focus.end);
function startFocus(kind, rounds) {
  const [w, b] = FOCUS[kind]; S.focus = { kind, w, b, rounds, round: 1, phase: 'work', end: Date.now() + w * 60000, startedAt: Date.now() }; save();
  renderFocusChip(); renderPane(); coach(`Focus round 1 of ${rounds}`, `${w} minutes on. Phone face down, one task at a time.`);
}
function stopFocus(done) {
  const F = S.focus; if (!F) return; S.focus = null; save();
  const mins = Math.round((Date.now() - F.startedAt) / 60000);
  if (done || mins >= 5) rec('p', { kind: 'focus', rounds: done ? F.rounds : F.round - (F.phase === 'work' ? 1 : 0), w: F.w, min: mins });
  renderFocusChip(); renderPane();
}
function focusTick() {
  const F = S.focus; if (!F || !F.end) return renderFocusChip();
  const left = F.end - Date.now();
  if (left <= 0) {
    if (F.phase === 'work') {
      if (F.round >= F.rounds) { stopFocus(true); if (A && A.pause) A.pause(); overlay(`<div class="emb big">${rankBadge(rankOf(xpNow()).i)}</div><h2>Focus session complete</h2><p>${F.rounds} round${F.rounds > 1 ? 's' : ''} of ${F.w} minutes. That is the work that compounds.</p><div class="acts"><button class="btn gold" id="ov-x">Keep going</button></div>`); $('#ov-x').onclick = () => { closeOverlay(); if (A && A.resume) A.resume(); }; confetti(); return; }
      F.phase = 'break'; F.end = Date.now() + F.b * 60000; save();
      openBreak(F.b, `Round ${F.round} done`, `${F.b} minutes off. Round ${F.round + 1} of ${F.rounds} starts when the ring runs out.`, () => { if (S.focus) { S.focus.phase = 'work'; S.focus.round++; S.focus.end = Date.now() + S.focus.w * 60000; save(); coach(`Focus round ${S.focus.round} of ${S.focus.rounds}`, 'Back on. One board, full attention.'); } });
    } else if (!brk) { F.phase = 'work'; F.round++; F.end = Date.now() + F.w * 60000; save(); }
  }
  renderFocusChip();
}
function renderFocusChip() {
  const c = $('#focus-chip'); if (!c) return; const F = S.focus;
  if (!F || !F.end) { c.hidden = true; return; }
  c.hidden = false; const left = Math.max(0, F.end - Date.now());
  c.innerHTML = `<span class="dot ${F.phase}"></span>${F.phase === 'work' ? 'Focus' : 'Break'} <b>${fmt(left)}</b><span class="rd">${F.round}/${F.rounds}</span>`;
}

/* ---------------- ranks, crests, xp ---------------- */
const RANKS = [['Rookie', 0], ['Challenger', 400], ['Contender', 1200], ['Ace', 2600], ['Vanguard', 4800], ['Elite', 8000], ['Champion', 12500], ['Grandmaster', 18500], ['Legend', 26000], ['Apex', 36000]];
function xpNow() {
  let x = 0;
  for (const r of all('s')) { const t = TGT[r.g]; let v = 40 * (r.g || 3); if (t && r.ms <= t[0] * 1000) v += 20 * r.g; if (t && r.ms <= t[1] * 1000) v += 20 * r.g; if (r.hints) v = Math.round(v / 2); x += v; }
  for (const r of all('d')) if (r.ok) x += 4 * (tierOf(r.tech) || 2);
  for (const r of all('h')) if (r.ok) x += 7 * (tierOf(r.tech) || 2);
  for (const r of all('k')) if (r.src === 'routine') x += 25;
  for (const r of all('p')) x += r.kind === 'single' ? r.n : r.kind === 'cand' ? r.n * 4 : r.kind === 'focus' ? 15 * (r.rounds || 0) : r.kind === 'lesson' ? 20 : 0;
  x += Object.keys(S.done).filter(k => k[0] === 'j').length * 10;
  return x;
}
function rankOf(x) { let i = 0; while (i + 1 < RANKS.length && x >= RANKS[i + 1][1]) i++; const nx = RANKS[i + 1]; return { i, name: RANKS[i][0], at: RANKS[i][1], next: nx ? nx[1] : null, nextName: nx ? nx[0] : null, pct: nx ? (x - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1 }; }
const allMast = ts => (...t) => t.every(x => !DRILLABLE.includes(x) || (ts[x] && ts[x].mastered));
const CRESTS = [
  ['swift', 'Swift Eye', 'Average under 4s a find in a 20-find singles sprint', (ts, st) => all('p').some(r => r.kind === 'single' && r.n >= 20 && r.avg < 4000)],
  ['lock', 'Lockstep', 'Master Pointing and Claiming', ts => allMast(ts)('Pointing', 'Claiming')],
  ['twin', 'Twin Blade', 'Master naked and hidden pairs and the naked triple', ts => allMast(ts)('Naked pair', 'Hidden pair', 'Naked triple')],
  ['cross', 'Crossfire', 'Master the X-Wing and the Swordfish', ts => allMast(ts)('X-Wing', 'Swordfish')],
  ['sky', 'Skyline', 'Master the Skyscraper, the Kite and the Empty rectangle', ts => allMast(ts)('Skyscraper', '2-String Kite', 'Empty rectangle')],
  ['wing', 'Wingspan', 'Master the XY-Wing, XYZ-Wing and W-Wing', ts => allMast(ts)('XY-Wing', 'XYZ-Wing', 'W-Wing')],
  ['self', 'Unshakable', 'Break 10 stalls with the stuck routine, no hint', () => all('k').filter(r => r.src === 'routine').length >= 10],
  ['chain', 'Chainbreaker', 'Master X-Chains, XY-Chains and AICs', ts => allMast(ts)('X-Chain', 'XY-Chain', 'AIC')],
  ['summit', 'Summit', 'Solve a Master puzzle under 25:00 with no hints', () => all('s').some(r => r.g === 5 && !r.hints && r.ms <= TGT[5][0] * 1000)]
];
function crestsNow() { const ts = techStats(); return CRESTS.filter(c => c[3](ts)).map(c => c[0]); }
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const RCOL = [['#6b6b74', '#3a3a41'], ['#a3a8b3', '#5b616c'], ['#d6a77a', '#8a5a34'], ['#e8b48f', '#a4593a'], ['#e6e8ec', '#8e939c'], ['#f0d9a6', '#b8913f'], ['#f4f1ea', '#b9b2a2'], ['#9fb4d4', '#3d5578'], ['#ffd2bf', '#ff6b3d'], ['#ffb08c', '#ff4d1f']];
function rankBadge(i) {
  const g = 'g' + i + Math.random().toString(36).slice(2, 6);
  return `<svg viewBox="0 0 64 72" class="rb" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${RCOL[i][0]}"/><stop offset="1" stop-color="${RCOL[i][1]}"/></linearGradient></defs><path d="M32 3 59 15v22c0 16-12 27-27 32C17 64 5 53 5 37V15Z" fill="url(#${g})"/><path d="M32 9 53 18.5V37c0 12.5-9 21.5-21 26C20 58.5 11 49.5 11 37V18.5Z" fill="#0d0d10"/>${i >= 3 ? '<path d="M18 22h28" stroke="url(#' + g + ')" stroke-width="2"/>' : ''}<text x="32" y="45" text-anchor="middle" font-size="${ROMAN[i].length > 2 ? 14 : 18}" font-weight="600" fill="url(#${g})" font-family="Geist Mono,ui-monospace,monospace">${ROMAN[i]}</text></svg>`;
}
const CREST_ICON = {
  swift: '<circle cx="32" cy="32" r="9"/><path d="M8 32c8-12 40-12 48 0-8 12-40 12-48 0Z" fill="none" stroke-width="4"/>',
  lock: '<rect x="16" y="28" width="32" height="24" rx="4"/><path d="M22 28v-6a10 10 0 0 1 20 0v6" fill="none" stroke-width="5"/>',
  twin: '<path d="M18 50 40 14M30 50 52 14" stroke-width="6"/>',
  cross: '<path d="M16 16 48 48M48 16 16 48" stroke-width="7"/>',
  sky: '<path d="M10 52V30h10V18h10v34M34 52V12h10v18h10v22" fill="none" stroke-width="5"/>',
  wing: '<path d="M32 44 8 22c10 0 18 6 24 14 6-8 14-14 24-14Z"/>',
  self: '<path d="M32 10 52 20v14c0 11-9 18-20 22-11-4-20-11-20-22V20Z" fill="none" stroke-width="5"/><path d="m24 33 6 6 11-12" fill="none" stroke-width="5"/>',
  chain: '<rect x="8" y="24" width="24" height="16" rx="8" fill="none" stroke-width="5"/><rect x="32" y="24" width="24" height="16" rx="8" fill="none" stroke-width="5"/>',
  summit: '<path d="M6 52 26 18l10 16 6-8 16 26Z"/><path d="M26 18v-8l8 3-8 3" stroke-width="2"/>'
};
const crestSvg = (id, on) => `<svg viewBox="0 0 64 64" class="cr ${on ? 'on' : ''}" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${CREST_ICON[id]}</g></svg>`;
let awT = 0;
function awardSoon() { clearTimeout(awT); awT = setTimeout(checkAwards, 400); }
function checkAwards() {
  renderRankChip();
  if (!ovl.hidden && !brk) { awT = setTimeout(checkAwards, 1500); return; }
  const r = rankOf(xpNow()), cr = crestsNow();
  const newC = cr.filter(c => !S.seen.crests.includes(c));
  const up = r.i > S.seen.rank;
  if (!up && !newC.length) return;
  S.seen.rank = Math.max(S.seen.rank, r.i); for (const c of newC) S.seen.crests.push(c); save(); sync('meta');
  if (brk) return;
  if (A && A.pause) A.pause();
  const cs = newC.map(id => CRESTS.find(c => c[0] === id));
  overlay(up ? `<div class="emb big">${rankBadge(r.i)}</div><p class="kick">Rank up</p><h2>${esc(r.name)}</h2><p>${r.nextName ? `Next: ${esc(r.nextName)} at ${RANKS[r.i + 1][1].toLocaleString()} XP.` : 'The top of the ladder. Now defend it.'}</p>${cs.length ? `<p>Crest earned: ${cs.map(c => esc(c[1])).join(', ')}</p>` : ''}<div class="acts"><button class="btn gold" id="ov-x">Keep climbing</button></div>`
    : `<div class="emb big crest">${crestSvg(cs[0][0], true)}</div><p class="kick">Crest earned</p><h2>${esc(cs[0][1])}</h2><p>${esc(cs[0][2])}.</p><div class="acts"><button class="btn gold" id="ov-x">Onward</button></div>`, 'win');
  $('#ov-x').onclick = () => { closeOverlay(); if (A && A.resume) A.resume(); };
  confetti();
}
function renderRankChip() {
  const c = $('#rank-chip'); if (!c) return; const x = xpNow(), r = rankOf(x);
  c.innerHTML = `<span class="emb">${rankBadge(r.i)}</span><span class="rt"><b>${esc(r.name)}</b><span class="xb"><i style="width:${Math.round(r.pct * 100)}%"></i></span><small>${x.toLocaleString()} XP${r.next ? ' · ' + (r.next - x).toLocaleString() + ' to ' + esc(r.nextName) : ''}</small></span>`;
}

/* ---------------- stall report ---------------- */
function stalls(days = 7) {
  const since = new Date(); since.setDate(since.getDate() - (days - 1)); const sk = dkey(since);
  const recs = Object.keys(S.log).filter(k => k >= sk).flatMap(k => S.log[k].k || []);
  const by = {}; for (const r of recs) (by[r.tech] ||= { n: 0, self: 0 }), by[r.tech].n++, r.src === 'routine' && by[r.tech].self++;
  const list = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
  const self = recs.filter(r => r.src === 'routine').length;
  return { recs, list, self, total: recs.length };
}
function stallTechs(k = 3) { const st = stalls(7).list.map(x => x[0]).filter(t => DRILLABLE.includes(t)).slice(0, k); return st.length ? st : weakest(unlocked(Math.max(curDay(), 8)), k); }
function stallHtml(compact) {
  const st = stalls(7);
  if (!st.total) return `<p class="sub">No stalls logged this week. Every hint you take, and every stall you break with the Stuck routine, lands here. After a few solves it shows the two or three patterns that stop you most.</p>`;
  const top = st.list.slice(0, compact ? 3 : 8), mx = top[0][1].n;
  const share = Math.round(top.slice(0, 3).reduce((a, x) => a + x[1].n, 0) / st.total * 100);
  return `<p class="sub">${st.total} stall${st.total > 1 ? 's' : ''} in 7 days. ${top.length >= 2 ? `The top ${Math.min(3, top.length)} patterns caused ${share}% of them.` : ''} You broke ${st.self} yourself with the routine.</p>
  <div class="stl">${top.map(([t, v], j) => `<div class="sr${j < 3 ? ' top' : ''}"><span class="sn">${esc(t)}</span><span class="sb"><i style="width:${Math.round(v.n / mx * 100)}%"></i></span><span class="sc">${v.n}</span>${HUNTABLE.includes(t) ? `<button class="mini" data-act="huntt" data-t="${esc(t)}">Hunt</button>` : t === 'Stale notes' ? `<span class="mini ghost">Use Check</span>` : '<span></span>'}</div>`).join('')}</div>`;
}

/* ---------------- panes ---------------- */
let tab = 'today';
const TABS = ['today', 'path', 'play', 'drills', 'scan', 'focus'];
function setTab(t) { tab = t; if (location.hash !== '#dojo' && location.hash) location.hash = '#dojo'; renderPane(); }
function launch(b, key) {
  const n = +key.slice(1).split('.')[0];
  if (b.k === 'single') startSingle(b.n, key);
  else if (b.k === 'cand') startCand(b.n, key);
  else if (b.k === 'lesson') study(b.tech, { block: key });
  else if (b.k === 'hunt') startHunt(b.tech, b.n, { block: key });
  else if (b.k === 'drill') startDrill(b.techs, b.n, { block: key, label: b.label });
  else if (b.k === 'stall' || b.k === 'weak') startDrill(stallTechs(3), b.n, { block: key, label: 'Stall fix' });
  else if (b.k === 'solve') startGame(b.tier, { block: key });
  else if (b.k === 'review') { markBlock(key); location.hash = '#progress'; setTimeout(() => { const e = $('#stalls'); if (e) e.scrollIntoView(); }, 50); return; }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
const paneEl = $('#pane');
let dsel = new Set(), hsel = 'Pointing';
const BK_ICON = { single: '⚡', lesson: '◆', hunt: '◎', drill: '▲', stall: '✚', cand: '▦', solve: '★', review: '☰' };
function reviewCard() {
  const R = S.review; if (!R || !R.items || !R.items.length) return '';
  const n = R.items.length, f = R.items.filter(revFlag).length, what = R.kind === 'single' ? 'board' : 'unit';
  return `<div class="card"><h2>Last sprint review</h2><p class="sub">${f ? `${f} of ${n} ${what}s to walk back through: skipped, missed or guessed.` : `All ${n} ${what}s were clean.`} ${R.kind === 'single' ? 'Each one shows the scan route that finds the single.' : 'Each one shows the candidates you missed.'}</p><div class="row">${f ? `<button class="btn p" data-act="rv" id="rv-go">Review ${f}</button>` : ''}<button class="btn${f ? '' : ' p'}" data-act="rvall" id="rv-all">All ${n}</button></div></div>`;
}
function renderPane() {
  for (const t of TABS) $('#seg-' + t).setAttribute('aria-pressed', String(tab === t));
  if (tab === 'today') {
    const cd = curDay(), n = planDay || cd, p = dayPlan(n);
    const doneN = p.B.filter((_, k) => isDone(n, k)).length, pct = Math.round(doneN / p.B.length * 100);
    const items = p.B.map((b, k) => { const dn = isDone(n, k); return `<li class="${dn ? 'dn' : ''}"><span class="ck">${dn ? '✓' : BK_ICON[b.k] || '•'}</span><span class="tx"><b>${esc(b.label)}</b><span>${esc(b.sub)}</span></span><button class="btn ${dn ? '' : 'p'}" data-act="block" data-k="${k}" id="blk-${k}">${dn ? 'Again' : 'Start'}</button></li>`; }).join('');
    paneEl.innerHTML = `<div class="card mission"><div class="mh"><div><p class="kick">Day ${n} of 60 · ${esc(p.ph.name)}${p.bench ? ' · benchmark' : ''}</p><h2>${doneN === p.B.length ? 'Day complete' : n === cd ? "Today's mission" : 'Day ' + n}</h2></div><div class="pring" style="--p:${pct}"><b>${doneN}/${p.B.length}</b></div></div>
    <div class="habit"><b>Habit: ${esc(p.habit[0])}.</b> ${esc(p.habit[1])}</div>
    <ol class="blocks">${items}</ol>
    <div class="row" style="margin-top:12px">${focusOn() ? `<button class="btn" data-act="fstop">End focus session</button>` : `<button class="btn gold" data-act="fgo" data-f="classic" data-r="2">Run today as 2 focus rounds</button>`}${n !== cd ? `<button class="btn" data-act="day" data-n="${cd}">Back to day ${cd}</button>` : ''}</div></div>
    <div class="card"><h2>Your stalls this week</h2>${stallHtml(true)}</div>`;
  } else if (tab === 'play') {
    const g = [1, 2, 3, 4, 5].map(t => { const pb = pbOf(t); return `<button data-act="new" data-t="${t}" id="new-${t}"><b>${TIERN[t]}</b><span>${pb ? 'Best ' + fmt(pb) : 'No solve yet'} · target ${fmt(TGT[t][0] * 1000)}</span></button>`; }).join('');
    paneEl.innerHTML = `<div class="card"><h2>New puzzle</h2><p class="sub">Graded by the hardest technique needed. When you stall, tap Stuck before Hint: the routine walks every digit, then the nearly full lines.</p><div class="grades">${g}</div></div>
    <div class="card"><h2>Your own puzzle</h2><p class="sub">Paste 81 digits, with 0 or . for blanks. It's graded before you play.</p><textarea id="paste" spellcheck="false" placeholder="4.....8.5.3..........7......2.....6.....8.4......1.......6.3.7.5..2.....1.4......"></textarea><div class="row" style="margin-top:8px"><button class="btn p" data-act="paste" id="paste-go">Grade and play</button><span class="small" id="paste-msg"></span></div></div>
    <div class="card"><h2>Settings</h2>
    <label class="row"><input type="radio" name="nst" value="smart" ${S.set.notes === 'smart' ? 'checked' : ''}> Pair marks (recommended): the helper button adds only two-spot pairs</label>
    <label class="row"><input type="radio" name="nst" value="full" ${S.set.notes === 'full' ? 'checked' : ''}> Full notes: the helper button fills every candidate</label>
    <label class="row"><input type="checkbox" id="set-brk" ${S.set.breaks ? 'checked' : ''}> Two-minute break prompt at 15 minutes on one board</label>
    <label class="row"><input type="checkbox" id="set-snd" ${S.set.sound ? 'checked' : ''}> Sound effects</label>
    <label class="row"><input type="checkbox" id="set-mist" ${S.set.mist ? 'checked' : ''}> Show wrong digits in red</label>
    <label class="row"><input type="checkbox" id="set-peers" ${S.set.peers ? 'checked' : ''}> Shade the row, column and box of the selected cell</label></div>`;
  } else if (tab === 'path') {
    paneEl.innerHTML = pathPane();
  } else if (tab === 'drills') {
    const ts = techStats(); const cd = curDay(); const unl = unlocked(Math.max(cd, 8));
    const grid = DRILLABLE.map(t => { const s = ts[t]; return `<button data-act="tech" data-t="${esc(t)}" class="${dsel.has(t) ? 'pick' : ''}"><b>${esc(t)}</b><span>${s.n ? Math.round(s.acc * 100) + '% · ' + fmtS(s.md) : TIERN[tierOf(t)]}${s.mastered ? ' · mastered' : ''}</span><span class="m"><i style="width:${s.acc == null ? 0 : Math.round(s.acc * 100)}%"></i></span></button>`; }).join('');
    paneEl.innerHTML = `<div class="card"><h2>Speed sprints</h2><p class="sub">Raw scanning speed. One before every session.</p><div class="row"><button class="btn p" data-act="sp1" id="sp-single">Singles sprint, 20</button><button class="btn" data-act="sp2" id="sp-cand">Full-notes sprint, 6</button></div><p class="sub" style="margin:10px 0 0">Skip a board you can't crack, and tap Guessed when you weren't sure. Both come back in the review with the scan route.</p></div>
    ${reviewCard()}
    <div class="card"><h2>Technique drills</h2><p class="sub">Each item is a real position where that technique is the next move.</p><div class="row" style="margin-bottom:10px"><button class="btn gold" data-act="dstall">Drill my stall patterns</button></div><div class="techs" id="techgrid">${grid}</div>
    <div class="row" style="margin-top:12px"><label for="dlen">Items</label><select id="dlen"><option>10</option><option selected>20</option><option>30</option></select><button class="btn p" data-act="dgo" id="drill-go">${dsel.size ? `Drill ${dsel.size} selected` : 'Select techniques'}</button><button class="btn" data-act="dweak" id="drill-weak">Weakest 3</button><button class="btn" data-act="dmix" id="drill-mix">Everything unlocked (${unl.length})</button></div></div>`;
  } else if (tab === 'scan') {
    const g = A && A.type === 'guide' ? A : null;
    const lab = s => s.type === 'hidden' ? `${s.digit} · ${E.uname(s.unit)}` : s.type === 'full' ? E.uname(s.unit) : s.type === 'naked' ? `${s.digit} · one cell` : s.type === 'locked' ? `${s.digit} · ${E.uname(s.units[0])}` : '';
    const list = g ? g.steps.map((s, j) => `<li><button data-act="gstep" data-k="${j}"><span>${j + 1}</span><b>${esc(RTN[s.how] || SCN.scanLabel(s))}</b><em>${esc(lab(s))}</em></button></li>`).join('') : '';
    const sum = g ? Object.entries(g.counts()).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${c} ${esc(t.toLowerCase())}`).join(' · ') : '';
    paneEl.innerHTML = `<div class="card"><h2>Scan guide</h2><p class="sub">Paste any puzzle: 81 digits with 0 or . for blanks, or the grid copied as text. The guide steps through it in the order a fast solver scans, with the lines drawn on the board. Turn on Practice to find each move yourself first.</p>
    <textarea id="gin" spellcheck="false" placeholder="4.....8.5.3..........7......2.....6.....8.4......1.......6.3.7.5..2.....1.4......">${esc(g ? vstr(GUIDE.p) : S.guideP || '')}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn p" data-act="gload" id="g-load">Load</button><button class="btn" data-act="gclip" id="g-clip">Paste from clipboard</button><button class="btn" data-act="gcur" id="g-cur">Use the board on screen</button></div><p class="small" id="gmsg" style="margin:8px 0 0"></p></div>
    ${g ? `<div class="card"><h2>Route</h2><p class="sub">${g.steps.length} steps: ${sum}</p><ol class="glist" id="glist">${list}</ol><div class="row" style="margin-top:10px"><button class="btn" data-act="gplay">Play it</button><button class="btn" data-act="gcopy">Copy puzzle</button></div></div>` : ''}`;
  } else {
    const F = S.focus; const ses = all('p').filter(r => r.kind === 'focus'); const today = (S.log[dkey()] && S.log[dkey()].p || []).filter(r => r.kind === 'focus');
    const opt = Object.entries(FOCUS).map(([k, [w, b, nm]]) => `<button data-act="fgo" data-f="${k}" data-r="${k === 'deep' ? 2 : 4}"><b>${nm}</b><span>${w} on, ${b} off · ${k === 'deep' ? 2 : 4} rounds</span></button>`).join('');
    paneEl.innerHTML = `<div class="card"><h2>Focus sessions</h2><p class="sub">Timed rounds of work with real breaks. The timer runs in the top bar while you train, and the break screen takes over when a round ends.</p>
    ${F ? `<div class="habit"><b>${F.phase === 'work' ? 'Round' : 'Break after round'} ${F.round} of ${F.rounds} running.</b> ${F.w} on, ${F.b} off.</div><div class="row"><button class="btn" data-act="fstop">End session</button></div>` : `<div class="grades">${opt}</div>`}</div>
    <div class="card"><h2>Record</h2><p class="sub">${today.length ? `${today.reduce((a, r) => a + (r.rounds || 0), 0)} rounds today. ` : ''}${ses.length} session${ses.length === 1 ? '' : 's'} in total, ${ses.reduce((a, r) => a + (r.min || 0), 0)} minutes of focused training.</p></div>`;
  }
}
paneEl.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'block') { const n = planDay || curDay(); const p = dayPlan(n); launch(p.B[+b.dataset.k], bkey(n, b.dataset.k)); }
  else if (a === 'day') { planDay = +b.dataset.n === curDay() ? null : +b.dataset.n; renderPane(); }
  else if (a === 'new') startGame(+b.dataset.t);
  else if (a === 'paste') {
    const p = E.fromStr($('#paste').value || ''); const m = $('#paste-msg');
    if (!p) { m.textContent = 'That isn\'t 81 cells.'; return; }
    const n = E.solveCount(p, 2); if (n !== 1) { m.textContent = n ? 'That puzzle has more than one solution.' : 'That puzzle has no solution.'; return; }
    startGame(0, { puzzle: p });
  }
  else if (a === 'tech') { const t = b.dataset.t; dsel.has(t) ? dsel.delete(t) : dsel.add(t); renderPane(); }
  else if (a === 'dgo') { if (dsel.size) startDrill([...dsel], +$('#dlen').value); }
  else if (a === 'dweak') { const w = weakest(unlocked(Math.max(curDay(), 18))); startDrill(w, +$('#dlen').value, { label: 'Weakest' }); }
  else if (a === 'dstall') { startDrill(stallTechs(3), +$('#dlen').value, { label: 'Stall fix' }); }
  else if (a === 'dmix') startDrill(unlocked(Math.max(curDay(), 8)), +$('#dlen').value);
  else if (a === 'sp1') startSingle(20);
  else if (a === 'sp2') startCand(6);
  else if (a === 'rv') startReview(false);
  else if (a === 'rvall') startReview(true);
  else if (a === 'gload' || a === 'gcur' || a === 'gclip') {
    const m = $('#gmsg'); const run = p => { if (!p) { m.textContent = 'That isn\'t 81 cells. Use 0 or . for blanks.'; return; } const e = startGuide(p); if (e) m.textContent = e; else window.scrollTo({ top: 0, behavior: 'smooth' }); };
    if (a === 'gload') run(parsePuzzle($('#gin').value));
    else if (a === 'gcur') { const v = A && A.exportVals && A.exportVals(); if (!v) { m.textContent = 'There\'s no board on screen to use.'; return; } run(Array.from(v)); }
    else { try { navigator.clipboard.readText().then(t => { $('#gin').value = t; run(parsePuzzle(t)); }, () => { m.textContent = 'Your browser blocked reading the clipboard. Long-press the box above and paste instead.'; }); } catch (e) { m.textContent = 'Your browser blocked reading the clipboard. Long-press the box above and paste instead.'; } }
  }
  else if (a === 'gstep') { if (A && A.jump) A.jump(+b.dataset.k); }
  else if (a === 'gplay') { if (GUIDE) startGame(0, { puzzle: GUIDE.p.slice() }); }
  else if (a === 'gcopy') { if (GUIDE) copyPuzzle(GUIDE.p); }
  else if (a === 'pgo') pathGo({ t: b.dataset.t, s: b.dataset.s });
  else if (a === 'psel') { pathSel = b.dataset.t; renderPane(); }
  else if (a === 'pmove') { const i = PATH.indexOf(pathSel && PATH.includes(pathSel) ? pathSel : (pathNext() || { t: PATH[0] }).t) + +b.dataset.d; if (PATH[i]) { pathSel = PATH[i]; renderPane(); } }
  else if (a === 'hpick') { hsel = b.dataset.t; renderPane(); }
  else if (a === 'hgo') startHunt(hsel, +b.dataset.n);
  else if (a === 'huntt') { hsel = b.dataset.t; startHunt(hsel, 6); }
  else if (a === 'fgo') startFocus(b.dataset.f, +b.dataset.r);
  else if (a === 'fstop') stopFocus(false);
});
paneEl.addEventListener('change', e => {
  if (e.target.id === 'set-snd') { S.set.sound = e.target.checked; save(); if (S.set.sound) FX.sfx.good(3); }
  if (e.target.id === 'set-mist') { S.set.mist = e.target.checked; save(); draw(); }
  if (e.target.id === 'set-peers') { S.set.peers = e.target.checked; save(); draw(); }
  if (e.target.id === 'set-brk') { S.set.breaks = e.target.checked; save(); }
  if (e.target.name === 'nst') { S.set.notes = e.target.value; save(); draw(); }
});
for (const t of TABS) $('#seg-' + t).onclick = () => { tab = t; planDay = null; renderPane(); };

/* ---------------- progress view ---------------- */
function renderProgress() {
  const sol = all('s'), dr = all('d'), sp = all('p'), ts = techStats();
  const mast = DRILLABLE.filter(t => ts[t].mastered).length, acc = dr.length ? Math.round(dr.filter(r => r.ok).length / dr.length * 100) : 0;
  const rows = [1, 2, 3, 4, 5].map(t => {
    const a = sol.filter(r => r.g === t), clean = a.filter(r => !r.hints), pb = clean.length ? Math.min(...clean.map(r => r.ms)) : null;
    const lastN = a.slice(-24), mx = Math.max(TGT[t][0] * 1000 * 1.4, ...lastN.map(r => r.ms));
    const bars = lastN.map(r => `<i class="${r.ms === pb && !r.hints ? 'pb' : ''}" style="height:${Math.max(3, r.ms / mx * 100)}%" title="${fmt(r.ms)}"></i>`).join('');
    const tl = `<div class="tl" style="bottom:${TGT[t][0] * 1000 / mx * 100}%"><span>target ${fmt(TGT[t][0] * 1000)}</span></div>`;
    return `<div class="gr"><div class="nm"><b>${TIERN[t]}</b><span>${a.length} solved</span></div><div class="spark">${lastN.length ? bars + tl : '<span class="small">No solves yet</span>'}</div><div class="nums">Best <b>${fmt(pb)}</b> · last 10 median <b>${fmt(med(a.slice(-10).map(r => r.ms)))}</b><br>Target ${fmt(TGT[t][0] * 1000)} · elite ${fmt(TGT[t][1] * 1000)}</div></div>`;
  }).join('');
  const weak = DRILLABLE.filter(t => ts[t].n >= 3).sort((a, b) => ts[a].score - ts[b].score).slice(0, 3);
  const trs = DRILLABLE.map(t => { const s = ts[t]; const status = s.mastered ? '<span class="st m">Mastered</span>' : weak.includes(t) ? '<span class="st w">Weak spot</span>' : s.n ? '<span class="st">Learning</span>' : '<span class="st">Not started</span>'; return `<tr><td><b>${esc(t)}</b></td><td>${TIERN[tierOf(t)]}</td><td>${s.n}</td><td><div class="acc"><div class="b"><i style="width:${s.acc == null ? 0 : Math.round(s.acc * 100)}%"></i></div>${s.acc == null ? '–' : Math.round(s.acc * 100) + '%'}</div></td><td>${fmtS(s.md)} <span class="small">/ ${s.tg / 1000}s</span></td><td>${status}</td></tr>`; }).join('');
  const sprintRow = (kind, name, tg) => { const a = sp.filter(r => r.kind === kind).slice(-24); if (!a.length) return `<div class="gr"><div class="nm"><b>${name}</b><span>0 runs</span></div><div class="spark"><span class="small">No runs yet</span></div><div class="nums">Target ${tg}s</div></div>`; const mx = Math.max(tg * 1400, ...a.map(r => r.avg)); const best = Math.min(...a.map(r => r.avg)); return `<div class="gr"><div class="nm"><b>${name}</b><span>${sp.filter(r => r.kind === kind).length} runs</span></div><div class="spark">${a.map(r => `<i class="${r.avg === best ? 'pb' : ''}" style="height:${Math.max(3, r.avg / mx * 100)}%"></i>`).join('')}<div class="tl" style="bottom:${tg * 1000 / mx * 100}%"><span>target ${tg}s</span></div></div><div class="nums">Best average <b>${fmtS(best)}</b> · last <b>${fmtS(a[a.length - 1].avg)}</b><br>${kind === 'single' ? 'per placement' : 'per unit'}</div></div>`; };
  const heat = []; const d = new Date(); d.setDate(d.getDate() - 83);
  for (let j = 0; j < 84; j++) { const L = S.log[dkey(d)]; const c = L ? (L.s || []).length * 3 + (L.d || []).length + (L.h || []).length + (L.p || []).length * 2 + (L.k || []).length : 0; heat.push(`<i class="${c >= 30 ? 'l3' : c >= 12 ? 'l2' : c ? 'l1' : ''}" title="${dkey(d)}"></i>`); d.setDate(d.getDate() + 1); }
  $('#v-progress').innerHTML = `<p class="kick">Record</p><h1 class="vh">${mast ? `${mast} of ${DRILLABLE.length} techniques mastered` : 'Your training record'}</h1>
  <p class="sub" style="margin-top:8px">${weak.length ? `Weakest right now: ${weak.join(', ')}. ` : ''}Mastered means at least 10 recent reps, 90% accuracy and a median under the target time. ${DB ? 'Progress is saved to your account, so it follows you to any device.' : 'Progress is saved in this browser.'}</p>
  <div class="big"><div><b>${streak()}</b><span>day streak</span></div><div><b>${sol.length}</b><span>puzzles solved</span></div><div><b>${dr.length}</b><span>drill reps, ${acc}% right</span></div><div><b>${all('h').filter(r => r.ok).length}</b><span>hunt finds</span></div></div>
  <div class="row"><button class="btn r" id="go-weak">Drill my weakest 3</button><a class="btn" href="#dojo">Back to training</a></div>
  <div class="sec" id="stalls"><h2>Stall report, last 7 days</h2>${stallHtml(false)}<div class="row"><button class="btn gold" id="go-stall">Drill my stall patterns</button></div></div>
  <div class="sec"><h2>Solve times</h2><p class="sub">Last 24 solves per grade; the red bar is your clean personal best.</p>${rows}</div>
  <div class="sec"><h2>Speed sprints</h2>${sprintRow('single', 'Singles', 4)}${sprintRow('cand', 'Candidates', 25)}</div>
  <div class="sec"><h2>Techniques</h2><p class="sub">Accuracy and median time over your last 20 reps, against the target time.</p><div class="scroll"><table class="tt stack"><thead><tr><th>Technique</th><th>Grade</th><th>Reps</th><th>Accuracy</th><th>Median</th><th>Status</th></tr></thead><tbody>${trs}</tbody></table></div></div>
  <div class="sec"><h2>Last 12 weeks</h2><div class="heat">${heat.join('')}</div></div>
  <div class="sec"><h2>Backup</h2><p class="sub">Copy your whole record as text, or paste one back in to merge it.</p><div class="row"><button class="btn" id="bk-copy">Copy progress</button><span class="small" id="bk-msg"></span></div><textarea id="bk-in" style="margin-top:8px" placeholder="Paste a copied record here"></textarea><div class="row" style="margin-top:8px"><button class="btn" id="bk-merge">Merge pasted record</button></div></div>`;
  $('#go-stall').onclick = () => { location.hash = '#dojo'; startDrill(stallTechs(3), 12, { label: 'Stall fix' }); };
  $('#v-progress').onclick = e => { const b = e.target.closest('[data-act=huntt]'); if (b) { location.hash = '#dojo'; startHunt(b.dataset.t, 6); } };
  $('#go-weak').onclick = () => { location.hash = '#dojo'; startDrill(weakest(unlocked(Math.max(curDay(), 18))), 20); };
  $('#bk-copy').onclick = () => { const t = JSON.stringify({ start: S.start, log: S.log, done: S.done, path: S.path }); navigator.clipboard.writeText(t).then(() => { $('#bk-msg').textContent = 'Copied.'; }, () => { $('#bk-in').value = t; $('#bk-msg').textContent = 'Copy was blocked, so the record is in the box below to copy by hand.'; }); };
  $('#bk-merge').onclick = () => { try { const x = JSON.parse($('#bk-in').value); for (const [k, v] of Object.entries(x.log || {})) mergeDoc(Object.assign({ key: 'd-' + k }, v)); mergeDoc({ key: 'meta', start: x.start, done: x.done, path: x.path }); save(); for (const k of Object.keys(S.log)) sync('d-' + k); sync('meta'); renderProgress(); } catch (e) { $('#bk-msg').textContent = 'That text isn\'t a copied record.'; } };
}

/* ---------------- journey view ---------------- */
function renderJourney() {
  const x = xpNow(), r = rankOf(x), have = crestsNow(), cd = curDay();
  const ladder = RANKS.map(([nm, at], i) => `<div class="rk ${i < r.i ? 'past' : i === r.i ? 'now' : ''}"><span class="emb">${rankBadge(i)}</span><b>${esc(nm)}</b><small>${at.toLocaleString()} XP</small></div>`).join('');
  const crests = CRESTS.map(([id, nm, how]) => `<div class="crest ${have.includes(id) ? 'on' : ''}">${crestSvg(id, have.includes(id))}<b>${esc(nm)}</b><small>${esc(how)}</small></div>`).join('');
  const phases = PH.map((p, j) => { const days = Array.from({ length: p.b - p.a + 1 }, (_, k) => { const d = p.a + k, s = dayState(d); return `<button class="${s === 2 ? 'dn' : s ? 'pt' : ''}${d === cd ? ' cur' : ''}${d % 7 === 0 ? ' bm' : ''}" data-day="${d}" aria-label="Day ${d}">${d}</button>`; }).join(''); return `<div class="ph ${cd >= p.a && cd <= p.b ? 'act' : cd > p.b ? 'past' : ''}"><div class="pht"><span class="pn">${j + 1}</span><div><b>${esc(p.name)}</b><small>Days ${p.a}–${p.b} · ${esc(p.focus)}</small></div></div><div class="cal">${days}</div></div>`; }).join('');
  $('#v-journey').innerHTML = `<div class="hero"><div class="emb huge">${rankBadge(r.i)}</div><div class="ht"><p class="kick">Your rank</p><h1>${esc(r.name)}</h1><div class="xb big"><i style="width:${Math.round(r.pct * 100)}%"></i></div><p>${x.toLocaleString()} XP${r.next ? ` · ${(r.next - x).toLocaleString()} to ${esc(r.nextName)}` : ' · top rank'} · ${have.length} of ${CRESTS.length} crests · day ${cd} of 60 · ${streak()} day streak</p></div></div>
  <div class="sec"><h2>Crests</h2><p class="sub">Each one marks a skill you have proven, not just practised.</p><div class="crests">${crests}</div></div>
  <div class="sec"><h2>The 60-day climb</h2><p class="sub">Every day: a sprint, a hunt, a drill, a stall fix and real solves. Each seventh day is a benchmark with a stall review. Tap a day to open it.</p><div class="phases">${phases}</div></div>
  <div class="sec"><h2>Ranks</h2><p class="sub">XP comes from solves (more for beating the target), correct drills and hunt finds, stalls you break yourself, sprints, focus rounds and finished plan blocks. Hinted solves earn half.</p><div class="ladder">${ladder}</div></div>`;
}
$('#v-journey').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; planDay = +b.dataset.day === curDay() ? null : +b.dataset.day; tab = 'today'; location.hash = '#dojo'; renderPane(); });

/* ---------------- learn view ---------------- */
const HABIT_CARDS = [
  ['The stuck routine', 'Staring is not a method. When nothing moves, run a fixed pass: each digit 1 to 9, asking where it can go in every box, then the rows and columns that are nearly full. You always know your next step, so the stall breaks faster.', 'Start a Medium puzzle', 'new2'],
  ['Log what unsticks you', 'Every hint you take is logged with the technique behind it. Within a week two or three patterns account for most stalls. Those are what you drill, not everything.', 'See your stalls', 'stalls'],
  ['One pattern at a time', 'Hunting a single pattern, even when an easier move is there, trains your eye to see its shape. Start with pointing.', 'Hunt pointing', 'hpoint'],
  ['Pencil less, but better', 'Mark a digit only when it has two spots in a box. Full notes are slow, hide patterns and breed errors; save them for when you are properly stuck.', 'Practise in play', 'new3'],
  ['A stall is often a stale note', 'When a solve stops, check your notes before anything else. An old mark that should be gone, or a missing one, hides the next move.', 'Read how Check works', 'none'],
  ['The 15-minute reset', 'After 15 minutes on one board, step away for two. Long stares are where solves stall; fresh eyes find the move fast. Focus rounds build this in.', 'Start a focus session', 'focus']
];
function renderLearn() {
  const habits = HABIT_CARDS.map(([h, p, b, a], j) => `<div class="tcard habitc"><span class="hn">${j + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p>${a !== 'none' ? `<div class="row"><button class="btn" data-hab="${a}">${esc(b)}</button></div>` : ''}</div>`).join('');
  const pip = n => `<span class="ppips">${stepsOf(n).map(s => `<i class="${pdone(n, s) ? 'on' : ''}" title="${PSTEP[s]}"></i>`).join('')}</span>`;
  const groups = [1, 2, 3, 4, 5].map(t => `<div class="sec"><h2>${TIERN[t]}</h2><div class="tlist">${E.TECHS.filter(x => x[1] === t).map(([n]) => `<div class="tcard${techDone(n) ? ' tdone' : ''}"><h3>${esc(n)}${techDone(n) ? ' <span class="pbadge">✓ Complete</span>' : ''}</h3>${pip(n)}<p>${esc(INFO[n][0])}</p><p class="spot">How to spot it: ${esc(INFO[n][1])}</p><div class="row"><button class="btn ${pdone(n, 'l') ? '' : 'p'}" data-ex="${esc(n)}">${pdone(n, 'l') ? 'Review lesson' : 'Start lesson'}</button>${HUNTABLE.includes(n) ? `<button class="btn" data-hu="${esc(n)}">${pdone(n, 'h') ? '✓ ' : ''}Hunt</button>` : ''}${DRILLABLE.includes(n) ? `<button class="btn" data-dr="${esc(n)}">${pdone(n, 'd') ? '✓ ' : ''}Drill</button>` : ''}</div></div>`).join('')}</div></div>`).join('');
  const nx = pathNext(), doneN = PATH.filter(techDone).length;
  $('#v-learn').innerHTML = `<p class="kick">The method</p><h1 class="vh">Train the habits, not just the hours</h1><p class="sub" style="max-width:70ch">Solving more puzzles stops paying off on its own. These six habits are how fast solvers get faster. Each one is built into the trainer.</p>
  <div class="tlist">${habits}</div>
  <div class="sec"><h2 style="font-size:clamp(26px,3vw,34px)">26 techniques, easiest first</h2><p class="sub">Each technique is three steps: a lesson where you find the move yourself, a hunt on real puzzles, then a drill you pass at 80%. Finished steps are saved, and you can repeat any of them.</p>
  <div class="card mission" style="margin:14px 0"><div class="mh" style="margin:0"><div><p class="kick">Your path · ${doneN} of ${PATH.length} complete</p><h2>${nx ? (nx.s === 'l' ? 'Next lesson: ' : 'Up next: ') + esc(nx.t) : 'Path complete'}</h2></div>${nx ? `<button class="btn p" id="learn-next">${esc(stepLabel(nx, true))}</button>` : ''}</div></div>
  <div class="legend"><span><i style="background:var(--k1)"></i>pattern candidates</span><span><i style="background:var(--k2)"></i>second colour or target digit</span><span><i style="background:var(--red)"></i>removed</span><span><i style="background:var(--ok)"></i>placed</span><span>solid line: strong link, dashed: weak link</span></div></div>${groups}`;
}
$('#v-learn').addEventListener('click', e => {
  const x = e.target.closest('[data-ex]'), y = e.target.closest('[data-dr]'), z = e.target.closest('[data-hu]'), h = e.target.closest('[data-hab]');
  if (x) study(x.dataset.ex);
  if (e.target.closest('#learn-next')) { pathGo(pathNext()); return; }
  if (y) { location.hash = '#dojo'; startDrill([y.dataset.dr], PN.d, { path: y.dataset.dr }); }
  if (z) { location.hash = '#dojo'; startHunt(z.dataset.hu, 6); }
  if (h) { const a = h.dataset.hab; if (a === 'stalls') { location.hash = '#progress'; setTimeout(() => { const s = $('#stalls'); if (s) s.scrollIntoView(); }, 50); return; } location.hash = '#dojo'; if (a === 'new2') startGame(2); else if (a === 'new3') startGame(3); else if (a === 'hpoint') startHunt('Pointing', 6); else if (a === 'focus') setTab('focus'); }
});

/* ---------------- input ---------------- */
boardEl.addEventListener('pointerdown', e => {
  const c = e.target.closest('.cell'); if (!c || !A) return; e.preventDefault();
  const i = +c.dataset.i; const r = c.getBoundingClientRect();
  const sx = Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3)), sy = Math.min(2, Math.floor((e.clientY - r.top) / r.height * 3));
  const wantsSub = A.type === 'drill' || A.type === 'cand' || A.type === 'study' || (A.type === 'play' && noteMode && A.getSel() === i);
  A.cell(i, wantsSub ? sy * 3 + sx + 1 : 0);
});
padEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b && A) A.digit(+b.dataset.d, e.shiftKey); });
toolsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !A) return; if (b.dataset.t === 'notes') { noteMode = !noteMode; draw(); } else A.tool(b.dataset.t); });
document.addEventListener('keydown', e => {
  if (!A || brk || (location.hash && location.hash !== '#dojo')) return;
  if (e.target.closest && e.target.closest('textarea,input,select')) return;
  if (e.metaKey || (e.ctrlKey && !/^[zy]$/i.test(e.key))) return;
  const k = e.key; const sel = A.getSel();
  const dm = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (dm) { e.preventDefault(); A.digit(+dm[1], e.shiftKey || e.altKey); return; }
  if (/^[1-9]$/.test(k)) { e.preventDefault(); A.digit(+k, e.shiftKey || e.altKey); return; }
  const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[k];
  if (mv) { e.preventDefault(); let i = sel == null ? 40 : sel; if (mv === -1 && i % 9 === 0) i += 8; else if (mv === 1 && i % 9 === 8) i -= 8; else i = (i + mv + 81) % 81; A.move(i); return; }
  const kl = k.toLowerCase();
  if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); A.erase(); }
  else if (kl === 'n' || k === ' ') { e.preventDefault(); if (A.type === 'play') { noteMode = !noteMode; draw(); } }
  else if (kl === 'z' && !e.shiftKey) { e.preventDefault(); A.undo && A.undo(); }
  else if (kl === 'y' || (kl === 'z' && e.shiftKey)) { e.preventDefault(); A.redo && A.redo(); }
  else if (kl === 'h') { e.preventDefault(); A.hint(); }
  else if (kl === 'a') { e.preventDefault(); A.auto && A.auto(); }
  else if (kl === 'p') { e.preventDefault(); A.pairs && A.pairs(); }
  else if (kl === 'c') { e.preventDefault(); A.check && A.check(); }
  else if (kl === 's') { e.preventDefault(); A.stuck ? A.stuck() : A.skip && A.skip(); }
  else if (kl === 'g') { e.preventDefault(); A.guess && A.guess(); }
  else if (k === 'Enter') { e.preventDefault(); A.enter && A.enter(); }
  else if (k === 'Escape') { A.move && A.move(null); }
});
document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.pause && A.pause(); else A.resume && A.resume(); });

/* ---------------- router ---------------- */
const VIEWS = ['dojo', 'journey', 'learn', 'progress'];
function route() {
  let h = (location.hash || '#dojo').slice(1); if (h === 'techniques') h = 'learn'; const v = VIEWS.includes(h) ? h : 'dojo';
  for (const x of VIEWS) { $('#v-' + x).hidden = x !== v; const a = $('#nav-' + x); if (x === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (v === 'progress') renderProgress(); if (v === 'learn') renderLearn(); if (v === 'journey') renderJourney();
  if (v !== 'dojo' && A && A.pause) A.pause();
  if (v === 'dojo' && A && A.resume && !brk) A.resume();
}
function refresh() { $('#streak').innerHTML = `<b>${streak()}</b>`; renderPane(); renderRankChip(); if (location.hash === '#progress') renderProgress(); if (location.hash === '#journey') renderJourney(); }
window.addEventListener('hashchange', route);
// keep streak fresh after every record
setInterval(() => { $('#streak').innerHTML = `<b>${streak()}</b>`; }, 5000);

/* ---------------- boot ---------------- */
{ const sp = $('#splash'); let seen = false; try { seen = sessionStorage.getItem('sdojo.splash') === '1'; sessionStorage.setItem('sdojo.splash', '1'); } catch (e) {} if (sp && seen) sp.remove(); else if (sp) { let rm = false; try { rm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {} setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 500); }, rm ? 120 : 850); } }
for (const k of Object.keys(S.log)) dayLog(k);
if (S.focus && S.focus.end && Date.now() - S.focus.end > 30 * 60000) S.focus = null;
route(); refresh(); S.seen.rank = Math.max(S.seen.rank, rankOf(xpNow()).i); for (const c of crestsNow()) if (!S.seen.crests.includes(c)) S.seen.crests.push(c);
$('#focus-chip').onclick = () => setTab('focus');
if (S.game && S.game.puzzle && !S.game.done) {
  setA(playA(S.game)); msg('Welcome back', 'Your puzzle is where you left it. The clock resumes on your next move.');
} else {
  const n = curDay(), p = dayPlan(n);
  const k = p.B.findIndex((b, j) => !isDone(n, j) && b.k === 'solve');
  startGame(k >= 0 ? p.B[k].tier : 2, k >= 0 ? { block: bkey(n, k) } : {});
  const fresh = !Object.keys(S.path).length && !Object.values(S.log).some(L => LOGF.some(f => (L[f] || []).length));
  const nx = pathNext();
  if (fresh) msg('Welcome to Sudoku dojo', `Two ways in. Your path teaches all ${PATH.length} techniques one at a time, starting with Full house, and saves every step you finish. Or solve this ${TIERN[(k >= 0 ? p.B[k].tier : 2)]} board now: the clock starts on your first move.`, [{ label: 'Start your path', c: 'p', fn: () => pathGo(nx) }, { label: 'See the 60-day plan', fn: () => { location.hash = '#journey'; } }]);
  else msg(`Day ${n}: ${p.ph.name}`, `This board is today's ${TIERN[(k >= 0 ? p.B[k].tier : 2)]} solve. The full session is in the Today list: warm up with the sprints first if you like. The clock starts on your first move.`, nx ? [{ label: nx.s === 'l' ? `Next lesson: ${nx.t}` : `Path: ${stepLabel(nx)}`, fn: () => pathGo(nx) }] : []);
}
}
