/* Human scan-order solver for the walkthrough player.
   Builds steps the way a fast solver scans: one digit at a time, most-placed digits first,
   cross-hatching boxes, chasing a new placement into its band and stack, taking full houses as
   they appear, and only falling back to pencil marks (pointing / claiming) when scanning stalls.
   When scanning and pointing/claiming run out, it falls back to the engine's next technique.
   Needs SE (engine.js). Works in the browser (window.SCAN) and in Node. */
(function (root) {
  'use strict';
  const SE = root.SE || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const { ROW, COL, BOX, UNITS, PEERS, bit, DIGS, PC } = SE;
  const uname = u => u < 9 ? 'row ' + (u + 1) : u < 18 ? 'column ' + (u - 8) : 'box ' + (u - 17);
  const rc = i => 'r' + (ROW[i] + 1) + 'c' + (COL[i] + 1);
  const plural = d => d + 's';

  function placedCount(s, d) { let n = 0; for (let i = 0; i < 81; i++) if (s.v[i] === d) n++; return n; }
  function hasIn(s, u, d) { for (const i of UNITS[u]) if (s.v[i] === d) return i; return -1; }
  function apply(s, i, d) { s.v[i] = d; s.c[i] = 0; for (const p of PEERS[i]) s.c[p] &= ~bit(d); }

  /* Why can't d go in empty cell x? Prefer a placed d on a line (row/col), then a placed d in the box,
     then a pencil-mark elimination. Returns {kind, from} */
  function blocker(s, x, d, avoidUnit) {
    const r = ROW[x], c = COL[x], b = BOX[x];
    const opts = [];
    if (avoidUnit !== r) { const y = hasIn(s, r, d); if (y >= 0) opts.push({ kind: 'row', from: y, unit: r }); }
    if (avoidUnit !== 9 + c) { const y = hasIn(s, 9 + c, d); if (y >= 0) opts.push({ kind: 'col', from: y, unit: 9 + c }); }
    if (avoidUnit !== 18 + b) { const y = hasIn(s, 18 + b, d); if (y >= 0) opts.push({ kind: 'box', from: y, unit: 18 + b }); }
    return opts;
  }

  /* Hidden single of d in unit u using current candidates. Returns the step with its cross-hatch reasons. */
  function hiddenIn(s, u, d) {
    if (hasIn(s, u, d) >= 0) return null;
    const empties = UNITS[u].filter(i => !s.v[i]);
    const can = empties.filter(i => s.c[i] & bit(d));
    if (can.length !== 1) return null;
    const t = can[0];
    // choose a small set of ruling digits that covers every other empty cell (greedy set cover)
    const others = empties.filter(i => i !== t);
    const choices = new Map(); // key -> {kind, from, unit, covers:Set}
    const pencil = [];
    for (const x of others) {
      const ops = blocker(s, x, d, u);
      if (!ops.length) { pencil.push(x); continue; }
      for (const o of ops) { const k = o.kind + o.from; if (!choices.has(k)) choices.set(k, Object.assign({ covers: new Set() }, o)); choices.get(k).covers.add(x); }
    }
    const left = new Set(others.filter(x => !pencil.includes(x))), lines = [];
    while (left.size) {
      let best = null, bn = 0;
      for (const ch of choices.values()) { let n = 0; for (const x of ch.covers) if (left.has(x)) n++; const score = n + (ch.kind === 'box' ? -0.1 : 0); if (score > bn) { bn = score; best = ch; } }
      lines.push({ kind: best.kind, from: best.from, unit: best.unit, cells: [...best.covers].filter(x => left.has(x)) });
      for (const x of best.covers) left.delete(x);
    }
    return { type: 'hidden', unit: u, cell: t, digit: d, lines, pencil, filled: UNITS[u].filter(i => s.v[i]) };
  }

  function fullHouse(s, u) {
    const e = UNITS[u].filter(i => !s.v[i]); if (e.length !== 1) return null;
    let m = 511; for (const j of UNITS[u]) if (s.v[j]) m &= ~bit(s.v[j]);
    if (PC[m] !== 1) return null;
    return { type: 'full', unit: u, cell: e[0], digit: DIGS[m][0] };
  }

  function boxOrder(prefFrom) {
    // boxes in the same band and stack as the last placement first (the chase), then the rest
    const all = [...Array(9).keys()];
    if (prefFrom < 0) return all;
    const b = BOX[prefFrom], br = (b / 3) | 0, bc = b % 3;
    const near = all.filter(x => x !== b && (((x / 3) | 0) === br || x % 3 === bc));
    return near.concat(all.filter(x => !near.includes(x)));
  }

  function solve(puzzle) {
    const sol = SE.solution(puzzle);
    if (!sol) return { ok: false, reason: 'This puzzle does not have exactly one solution.' };
    const s = SE.makeState(puzzle);
    const steps = [];
    let cur = 0, lastCell = -1, lastDigitCell = {}; // lastDigitCell[d] = last placement of d
    const fhQueue = [];
    const emit = (st, extra) => {
      st.before = { v: Array.from(s.v), c: Array.from(s.c) };
      Object.assign(st, extra);
      if (st.type === 'locked') { for (const [i, d] of st.elim) s.c[i] &= ~bit(d); }
      else if (st.type === 'tech') {
        for (const [i, d] of st.step.place || []) if (sol[i] !== d) throw new Error('bad tech step');
        SE.applyStep(s, st.step);
        for (const [i] of st.step.place || []) { lastCell = i; for (const u of [ROW[i], 9 + COL[i], 18 + BOX[i]]) fhQueue.push(u); }
      }
      else {
        if (sol[st.cell] !== st.digit) throw new Error('bad step ' + JSON.stringify(st));
        apply(s, st.cell, st.digit); lastCell = st.cell; lastDigitCell[st.digit] = st.cell;
        for (const u of [ROW[st.cell], 9 + COL[st.cell], 18 + BOX[st.cell]]) fhQueue.push(u);
      }
      st.counts = []; for (let d = 1; d <= 9; d++) st.counts[d] = placedCount(s, d);
      steps.push(st);
    };
    const digitOrder = () => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => placedCount(s, d) < 9).sort((a, b) => placedCount(s, b) - placedCount(s, a) || a - b);
    const findDigit = d => {
      const prev = steps.length && steps[steps.length - 1].type !== 'locked' && steps[steps.length - 1].digit === d ? steps[steps.length - 1].cell : -1;
      for (const b of boxOrder(prev >= 0 ? prev : (lastDigitCell[d] ?? -1))) { const h = hiddenIn(s, 18 + b, d); if (h) { const pb = prev >= 0 ? BOX[prev] : -1; return Object.assign(h, { how: pb >= 0 && b !== pb && (((b / 3) | 0) === ((pb / 3) | 0) || b % 3 === pb % 3) ? 'chase' : 'box', chaseFrom: prev }); } }
      for (let u = 0; u < 18; u++) { const h = hiddenIn(s, u, d); if (h) return Object.assign(h, { how: 'line' }); }
      return null;
    };
    let guard = 0;
    while (s.v.some(x => !x) && guard++ < 400) {
      // 1. full houses created by the last placement
      let st = null;
      while (fhQueue.length && !st) st = fullHouse(s, fhQueue.shift());
      if (st) { emit(st, { how: 'full' }); continue; }
      // 2. keep chasing the current digit
      if (cur) { st = findDigit(cur); if (st) { emit(st, { scan: cur }); continue; } }
      // 3. move to the next digit, most placed first
      const skipped = [];
      for (const d of digitOrder()) { if (d === cur) continue; st = findDigit(d); if (st) break; skipped.push(d); }
      if (st) { const prev = cur; cur = st.digit; emit(st, { scan: cur, switched: true, prevDigit: prev, skipped }); continue; }
      // 4. any full house left on the board
      for (let u = 0; u < 27 && !st; u++) st = fullHouse(s, u);
      if (st) { emit(st, { how: 'full' }); continue; }
      // 5. naked single
      for (let i = 0; i < 81 && !st; i++) if (!s.v[i] && PC[s.c[i]] === 1) { let seen = 0; for (const p of PEERS[i]) if (s.v[p]) seen |= bit(s.v[p]); st = { type: 'naked', cell: i, digit: DIGS[s.c[i]][0], how: 'naked', seen: DIGS[seen], open: DIGS[511 & ~seen] }; }
      if (st) { emit(st, {}); cur = st.digit; continue; }
      // 6. pencil marks: pointing / claiming, preferring one that opens a single
      const locks = SE.allSteps(s, 'Pointing', 200).map(x => Object.assign(x, { kind: 'pointing' })).concat(SE.allSteps(s, 'Claiming', 200).map(x => Object.assign(x, { kind: 'claiming' })));
      if (!locks.length) {
        const t = SE.nextStep(s);
        if (!t) return { ok: false, reason: 'This puzzle needs techniques beyond what the guide knows.', steps, sol, end: Array.from(s.v) };
        emit({ type: 'tech', tech: t.tech, step: t, digit: t.digit || (t.place && t.place[0] ? t.place[0][1] : 0) }, {});
        if (t.place && t.place.length) cur = t.place[0][1];
        continue;
      }
      let pick = locks[0];
      for (const L of locks) {
        const t = SE.cloneState(s); for (const [i, d] of L.elim) t.c[i] &= ~bit(d);
        let opens = false;
        for (let d = 1; d <= 9 && !opens; d++) for (let u = 0; u < 27 && !opens; u++) { if (hasIn(t, u, d) >= 0) continue; const c = UNITS[u].filter(i => t.c[i] & bit(d)); if (c.length === 1) opens = true; }
        for (const [i] of L.elim) if (PC[t.c[i]] === 1) opens = true;
        if (opens) { pick = L; break; }
      }
      cur = pick.digit;
      emit({ type: 'locked', kind: pick.kind, digit: pick.digit, cells: pick.cells, units: pick.units, elim: pick.elim, how: pick.kind, scan: pick.digit }, {});
    }
    return { ok: s.v.every(x => x), steps, sol, end: Array.from(s.v) };
  }

  /* The scan route to one placement on a board with no pencil marks (a sprint board): full house,
     hidden single in its box, row or column, then naked single. null means no single proves it. */
  function route(vals, cell, d) {
    const s = SE.makeState(vals);
    if (s.v[cell] || !(s.c[cell] & bit(d))) return null;
    const mk = st => { st.before = { v: Array.from(s.v), c: Array.from(s.c) }; return st; };
    for (const u of [18 + BOX[cell], ROW[cell], 9 + COL[cell]]) { const f = fullHouse(s, u); if (f && f.cell === cell && f.digit === d) return mk(Object.assign(f, { how: 'full' })); }
    for (const u of [18 + BOX[cell], ROW[cell], 9 + COL[cell]]) { const h = hiddenIn(s, u, d); if (h && h.cell === cell) return mk(Object.assign(h, { how: u >= 18 ? 'box' : 'line' })); }
    if (PC[s.c[cell]] === 1) { let seen = 0; for (const p of PEERS[cell]) if (s.v[p]) seen |= bit(s.v[p]); return mk({ type: 'naked', cell, digit: d, how: 'naked', seen: DIGS[seen], open: DIGS[511 & ~seen] }); }
    return null;
  }
  /* The first single a fast solver would find on this board, in scan order. */
  function first(vals) {
    const s = SE.makeState(vals);
    const cnt = d => placedCount(s, d);
    for (let u = 0; u < 27; u++) { const f = fullHouse(s, u); if (f) return route(vals, f.cell, f.digit); }
    const ds = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => cnt(d) < 9).sort((a, b) => cnt(b) - cnt(a) || a - b);
    for (const d of ds) for (let b = 0; b < 9; b++) { const h = hiddenIn(s, 18 + b, d); if (h) return route(vals, h.cell, d); }
    for (const d of ds) for (let u = 0; u < 18; u++) { const h = hiddenIn(s, u, d); if (h) return route(vals, h.cell, d); }
    for (let i = 0; i < 81; i++) if (!s.v[i] && PC[s.c[i]] === 1) return route(vals, i, DIGS[s.c[i]][0]);
    return null;
  }

  /* one-line explanation for a step */
  function say(st) {
    const d = st.digit;
    if (st.type === 'tech') return st.step.text || st.tech;
    if (st.type === 'full') return `${uname(st.unit)[0].toUpperCase() + uname(st.unit).slice(1)} has one empty cell left, and the only digit missing is ${d}.`;
    if (st.type === 'naked') {
      if (st.open.length === 1) return `${rc(st.cell)} sees every other digit in its row, column and box, so it must be ${d}.`;
      const other = st.open.filter(x => x !== d);
      return `${rc(st.cell)} sees ${st.seen.join(', ')} in its row, column and box, so it can only be ${st.open.join(' or ')}. The pencil marks just ruled out ${other.join(' and ')}, so it is ${d}.`;
    }
    if (st.type === 'locked') {
      const [a, b] = st.units;
      if (st.kind === 'pointing') return `Pencil-mark the ${plural(d)} in ${uname(a)}: they all sit in ${uname(b)}, so no other cell of ${uname(b)} can be ${d}.`;
      return `Pencil-mark the ${plural(d)} in ${uname(a)}: they all sit in ${uname(b)}, so no other cell of ${uname(b)} can be ${d}.`;
    }
    const where = uname(st.unit);
    const parts = st.lines.map(l => l.kind === 'box' ? `the ${d} in ${uname(l.unit)}` : `the ${d} in ${l.kind === 'row' ? 'row ' + (ROW[l.from] + 1) : 'column ' + (COL[l.from] + 1)}`);
    const verb = parts.length + (st.pencil.length ? 1 : 0) > 1 ? 'rule out' : 'rules out';
    let why = parts.length ? parts.slice(0, -1).join(', ') + (parts.length > 1 ? ' and ' : '') + parts[parts.length - 1] : '';
    if (st.pencil.length) why += why ? ' and your pencil marks' : 'your pencil marks';
    return `In ${where}, ${why} ${verb} every other empty cell, so ${d} goes in ${rc(st.cell)}.`;
  }

  function scanLabel(st) {
    if (st.type === 'tech') return st.tech;
    if (st.type === 'full') return 'Full house';
    if (st.type === 'naked') return 'Naked single';
    if (st.type === 'locked') return st.kind === 'pointing' ? 'Pencil marks: pointing' : 'Pencil marks: claiming';
    if (st.how === 'chase') return `Chase the ${st.digit}`;
    if (st.how === 'line') return `Line scan for ${st.digit}`;
    return `Cross-hatch the ${plural(st.digit)}`;
  }

  const API = { solve, say, scanLabel, uname, rc, route, first };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SCAN = API;
})(typeof self !== 'undefined' ? self : this);
