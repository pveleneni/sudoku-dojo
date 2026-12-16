/* Sudoku dojo engine: generator, fast solver, human-style step finder and grader.
   Works in the browser (window.SE), in a Worker, and in Node (module.exports). */
(function (root) {
  'use strict';
  const ROW = [], COL = [], BOX = [];
  for (let i = 0; i < 81; i++) { ROW[i] = (i / 9) | 0; COL[i] = i % 9; BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0); }
  const UNITS = [];
  for (let r = 0; r < 9; r++) UNITS.push([...Array(9)].map((_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) UNITS.push([...Array(9)].map((_, r) => r * 9 + c));
  for (let b = 0; b < 9; b++) { const br = ((b / 3) | 0) * 3, bc = (b % 3) * 3, u = []; for (let k = 0; k < 9; k++) u.push((br + ((k / 3) | 0)) * 9 + bc + (k % 3)); UNITS.push(u); }
  const UOF = []; for (let i = 0; i < 81; i++) UOF[i] = [ROW[i], 9 + COL[i], 18 + BOX[i]];
  const SEE = new Uint8Array(6561), PEERS = [];
  for (let a = 0; a < 81; a++) { PEERS[a] = []; for (let b = 0; b < 81; b++) if (a !== b && (ROW[a] === ROW[b] || COL[a] === COL[b] || BOX[a] === BOX[b])) { SEE[a * 81 + b] = 1; PEERS[a].push(b); } }
  const sees = (a, b) => SEE[a * 81 + b] === 1;
  const PC = new Uint8Array(512), DIGS = [];
  for (let m = 0; m < 512; m++) { let c = 0; const d = []; for (let k = 0; k < 9; k++) if (m >> k & 1) { c++; d.push(k + 1); } PC[m] = c; DIGS[m] = d; }
  const bit = d => 1 << (d - 1);
  const ALL = 511;
  const rc = i => 'r' + (ROW[i] + 1) + 'c' + (COL[i] + 1);
  const uname = u => u < 9 ? 'row ' + (u + 1) : u < 18 ? 'column ' + (u - 8) : 'box ' + (u - 17);

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  let rand = Math.random;
  function shuffle(a, R = rand) { for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- fast backtracking solver ---------- */
  function solveCount(grid, limit = 2, randomize = false, out = null) {
    const g = Int8Array.from(grid);
    const rm = new Int16Array(9), cm = new Int16Array(9), bm = new Int16Array(9);
    for (let i = 0; i < 81; i++) if (g[i]) { const b = bit(g[i]); if ((rm[ROW[i]] | cm[COL[i]] | bm[BOX[i]]) & b) return 0; rm[ROW[i]] |= b; cm[COL[i]] |= b; bm[BOX[i]] |= b; }
    let count = 0;
    const empties = []; for (let i = 0; i < 81; i++) if (!g[i]) empties.push(i);
    function rec(n) {
      if (n === empties.length) { count++; if (out && count === 1) out.set(g); return count >= limit; }
      let best = -1, bestMask = 0, bestC = 10;
      for (let k = n; k < empties.length; k++) {
        const i = empties[k]; const m = ALL & ~(rm[ROW[i]] | cm[COL[i]] | bm[BOX[i]]); const c = PC[m];
        if (c < bestC) { bestC = c; best = k; bestMask = m; if (c <= 1) break; }
      }
      if (bestC === 0) return false;
      [empties[n], empties[best]] = [empties[best], empties[n]];
      const i = empties[n];
      let ds = DIGS[bestMask]; if (randomize) ds = shuffle(ds.slice());
      for (const d of ds) {
        const b = bit(d); g[i] = d; rm[ROW[i]] |= b; cm[COL[i]] |= b; bm[BOX[i]] |= b;
        if (rec(n + 1)) return true;
        rm[ROW[i]] &= ~b; cm[COL[i]] &= ~b; bm[BOX[i]] &= ~b; g[i] = 0;
      }
      [empties[n], empties[best]] = [empties[best], empties[n]];
      return false;
    }
    rec(0);
    return count;
  }
  function solution(grid) { const out = new Int8Array(81); return solveCount(grid, 2, false, out) === 1 ? Array.from(out) : null; }

  function generate(opts = {}) {
    const R = opts.rng || rand, sym = opts.symmetric !== false;
    const full = new Int8Array(81);
    const save = rand; rand = R; solveCount(new Int8Array(81), 1, true, full); rand = save;
    const g = Array.from(full);
    const order = shuffle([...Array(81).keys()], R);
    const seen = new Set();
    for (const i of order) {
      const j = sym ? 80 - i : i;
      if (seen.has(i)) continue; seen.add(i); seen.add(j);
      const a = g[i], b = g[j]; g[i] = 0; g[j] = 0;
      if (solveCount(g, 2) !== 1) { g[i] = a; g[j] = b; }
    }
    return { puzzle: g, solution: Array.from(full) };
  }

  /* ---------- board state ---------- */
  function makeState(vals) {
    const v = Int8Array.from(vals), c = new Uint16Array(81);
    for (let i = 0; i < 81; i++) if (!v[i]) { let m = ALL; for (const p of PEERS[i]) if (v[p]) m &= ~bit(v[p]); c[i] = m; }
    return { v, c };
  }
  function cloneState(s) { return { v: Int8Array.from(s.v), c: Uint16Array.from(s.c) }; }
  function applyStep(s, st) {
    for (const [i, d] of st.place || []) { s.v[i] = d; s.c[i] = 0; for (const p of PEERS[i]) s.c[p] &= ~bit(d); }
    for (const [i, d] of st.elim || []) s.c[i] &= ~bit(d);
  }
  function candsOf(s, u, d) { const b = bit(d), r = []; for (const i of UNITS[u]) if (s.c[i] & b) r.push(i); return r; }
  function placedIn(s, u, d) { for (const i of UNITS[u]) if (s.v[i] === d) return true; return false; }
  function combos(arr, k, start = 0, pre = [], out = []) {
    if (pre.length === k) { out.push(pre.slice()); return out; }
    for (let i = start; i <= arr.length - (k - pre.length); i++) { pre.push(arr[i]); combos(arr, k, i + 1, pre, out); pre.pop(); }
    return out;
  }
  const commonPeers = (s, cells, d) => { const b = bit(d), r = []; for (let i = 0; i < 81; i++) if ((s.c[i] & b) && !cells.includes(i) && cells.every(x => sees(i, x))) r.push(i); return r; };

  /* ---------- techniques: each is a generator yielding steps ---------- */
  const T = {};
  T['Full house'] = function* (s) {
    for (let u = 0; u < 27; u++) { const e = UNITS[u].filter(i => !s.v[i]); if (e.length === 1) { const i = e[0]; let m = ALL; for (const j of UNITS[u]) if (s.v[j]) m &= ~bit(s.v[j]); if (PC[m] === 1 && (s.c[i] & m)) { const d = DIGS[m][0]; yield { place: [[i, d]], cells: [i], units: [u], keys: [[i, d]], text: `${rc(i)} is the last empty cell in ${uname(u)}, so it must be ${d}.` }; } } }
  };
  T['Hidden single'] = function* (s) {
    for (const u of [18, 19, 20, 21, 22, 23, 24, 25, 26, ...Array(18).keys()]) for (let d = 1; d <= 9; d++) {
      if (placedIn(s, u, d)) continue; const p = candsOf(s, u, d);
      if (p.length === 1) yield { place: [[p[0], d]], cells: [p[0]], units: [u], keys: [[p[0], d]], digit: d, text: `In ${uname(u)}, ${d} fits only in ${rc(p[0])}.` };
    }
  };
  T['Naked single'] = function* (s) {
    for (let i = 0; i < 81; i++) if (!s.v[i] && PC[s.c[i]] === 1) { const d = DIGS[s.c[i]][0]; yield { place: [[i, d]], cells: [i], keys: [[i, d]], text: `${rc(i)} sees every digit except ${d}, so it is ${d}.` }; }
  };
  function* locked(s, pointing) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      if (pointing) {
        for (let bx = 0; bx < 9; bx++) {
          const p = candsOf(s, 18 + bx, d); if (p.length < 2) continue;
          for (const [lineOf, base] of [[ROW, 0], [COL, 9]]) {
            const l = lineOf[p[0]]; if (!p.every(i => lineOf[i] === l)) continue;
            const el = UNITS[base + l].filter(i => BOX[i] !== bx && (s.c[i] & b));
            if (el.length) yield { elim: el.map(i => [i, d]), cells: p, units: [18 + bx, base + l], keys: p.map(i => [i, d]), digit: d, text: `In box ${bx + 1}, every ${d} lies in ${uname(base + l)}, so ${d} can go nowhere else in that ${base ? 'column' : 'row'}.` };
          }
        }
      } else {
        for (let u = 0; u < 18; u++) {
          const p = candsOf(s, u, d); if (p.length < 2) continue;
          const bx = BOX[p[0]]; if (!p.every(i => BOX[i] === bx)) continue;
          const el = UNITS[18 + bx].filter(i => !UNITS[u].includes(i) && (s.c[i] & b));
          if (el.length) yield { elim: el.map(i => [i, d]), cells: p, units: [u, 18 + bx], keys: p.map(i => [i, d]), digit: d, text: `In ${uname(u)}, every ${d} lies in box ${bx + 1}, so ${d} can be removed from the rest of that box.` };
        }
      }
    }
  }
  T['Pointing'] = s => locked(s, true);
  T['Claiming'] = s => locked(s, false);
  function* naked(s, n) {
    const names = { 2: 'pair', 3: 'triple', 4: 'quad' };
    for (let u = 0; u < 27; u++) {
      const e = UNITS[u].filter(i => !s.v[i] && PC[s.c[i]] >= 2 && PC[s.c[i]] <= n);
      if (e.length < n) continue;
      for (const cmb of combos(e, n)) {
        let m = 0; for (const i of cmb) m |= s.c[i]; if (PC[m] !== n) continue;
        const el = []; for (const i of UNITS[u]) if (!s.v[i] && !cmb.includes(i)) for (const d of DIGS[s.c[i] & m]) el.push([i, d]);
        if (el.length) yield { elim: el, cells: cmb, units: [u], keys: cmb.flatMap(i => DIGS[s.c[i]].map(d => [i, d])), text: `Naked ${names[n]} {${DIGS[m].join('')}} in ${cmb.map(rc).join(', ')}: these ${n} cells of ${uname(u)} must hold those digits, so they leave the rest of the ${u < 9 ? 'row' : u < 18 ? 'column' : 'box'}.` };
      }
    }
  }
  function* hidden(s, n) {
    const names = { 2: 'pair', 3: 'triple', 4: 'quad' };
    for (let u = 0; u < 27; u++) {
      const ds = []; for (let d = 1; d <= 9; d++) { if (placedIn(s, u, d)) continue; const p = candsOf(s, u, d); if (p.length >= 2 && p.length <= n) ds.push(d); }
      if (ds.length < n) continue;
      for (const cmb of combos(ds, n)) {
        const cells = new Set(); for (const d of cmb) for (const i of candsOf(s, u, d)) cells.add(i);
        if (cells.size !== n) continue;
        let m = 0; for (const d of cmb) m |= bit(d);
        const cl = [...cells], el = []; for (const i of cl) for (const d of DIGS[s.c[i] & ~m]) el.push([i, d]);
        if (el.length) yield { elim: el, cells: cl, units: [u], keys: cl.flatMap(i => DIGS[s.c[i] & m].map(d => [i, d])), text: `Hidden ${names[n]} {${cmb.join('')}} in ${uname(u)}: those digits fit only in ${cl.map(rc).join(', ')}, so every other candidate leaves those cells.` };
      }
    }
  }
  T['Naked pair'] = s => naked(s, 2); T['Naked triple'] = s => naked(s, 3); T['Naked quad'] = s => naked(s, 4);
  T['Hidden pair'] = s => hidden(s, 2); T['Hidden triple'] = s => hidden(s, 3); T['Hidden quad'] = s => hidden(s, 4);
  function* fish(s, n) {
    const names = { 2: 'X-Wing', 3: 'Swordfish', 4: 'Jellyfish' };
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      for (const rowBase of [true, false]) {
        const lines = [];
        for (let l = 0; l < 9; l++) { const u = rowBase ? l : 9 + l; if (placedIn(s, u, d)) continue; const p = candsOf(s, u, d); if (p.length >= 2 && p.length <= n) lines.push([l, p]); }
        if (lines.length < n) continue;
        for (const cmb of combos(lines, n)) {
          const cover = new Set(); for (const [, p] of cmb) for (const i of p) cover.add(rowBase ? COL[i] : ROW[i]);
          if (cover.size !== n) continue;
          const baseSet = new Set(cmb.map(x => x[0])), el = [];
          for (const cv of cover) for (const i of UNITS[rowBase ? 9 + cv : cv]) if ((s.c[i] & b) && !baseSet.has(rowBase ? ROW[i] : COL[i])) el.push([i, d]);
          if (el.length) { const cells = cmb.flatMap(x => x[1]); yield { elim: el, cells, units: cmb.map(x => rowBase ? x[0] : 9 + x[0]), keys: cells.map(i => [i, d]), digit: d, text: `${names[n]} on ${d}: in ${rowBase ? 'rows' : 'columns'} ${cmb.map(x => x[0] + 1).join(', ')} every ${d} sits in ${rowBase ? 'columns' : 'rows'} ${[...cover].sort().map(x => x + 1).join(', ')}, so ${d} leaves the rest of those ${rowBase ? 'columns' : 'rows'}.` }; }
        }
      }
    }
  }
  T['X-Wing'] = s => fish(s, 2); T['Swordfish'] = s => fish(s, 3); T['Jellyfish'] = s => fish(s, 4);

  function strongLinks(s, d) {
    const L = [], key = new Set();
    for (let u = 0; u < 27; u++) { if (placedIn(s, u, d)) continue; const p = candsOf(s, u, d); if (p.length === 2) { const k = p[0] * 81 + p[1]; if (!key.has(k)) { key.add(k); L.push({ a: p[0], b: p[1], u }); } } }
    return L;
  }
  function* turbot(s, kind) {
    for (let d = 1; d <= 9; d++) {
      const L = strongLinks(s, d);
      for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) {
        const A = L[x], B = L[y];
        for (const [a, b] of [[A.a, A.b], [A.b, A.a]]) for (const [c, e] of [[B.a, B.b], [B.b, B.a]]) {
          if (new Set([a, b, c, e]).size < 4) continue;
          if (!sees(b, c)) continue;
          if (sees(a, e)) continue;
          const ua = A.u, ub = B.u;
          let k;
          if (ua < 18 && ub < 18 && ((ua < 9) === (ub < 9))) {
            // both rows or both columns; base b,c in same column (for rows)
            const same = ua < 9 ? COL[b] === COL[c] : ROW[b] === ROW[c];
            if (!same) continue;
            if (ua < 9 ? COL[a] === COL[e] : ROW[a] === ROW[e]) continue;
            k = 'Skyscraper';
          } else if (ua < 18 && ub < 18) { if (BOX[b] !== BOX[c]) continue; k = '2-String Kite'; }
          else continue;
          if (k !== kind) continue;
          const el = commonPeers(s, [a, e], d);
          if (el.length) yield { elim: el.map(i => [i, d]), cells: [a, b, c, e], units: [ua, ub], keys: [[a, d], [b, d], [c, d], [e, d]], links: [[a, b, 1], [b, c, 0], [c, e, 1]], digit: d, text: `${kind} on ${d}: ${rc(a)}–${rc(b)} and ${rc(c)}–${rc(e)} are strong links whose ends ${rc(b)} and ${rc(c)} see each other. One of ${rc(a)} or ${rc(e)} must be ${d}, so ${d} leaves any cell seeing both.` };
        }
      }
    }
  }
  T['Skyscraper'] = s => turbot(s, 'Skyscraper');
  T['2-String Kite'] = s => turbot(s, '2-String Kite');
  T['Empty rectangle'] = function* (s) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      for (let bx = 0; bx < 9; bx++) {
        const p = candsOf(s, 18 + bx, d); if (p.length < 2) continue;
        const rows = new Set(p.map(i => ROW[i])), cols = new Set(p.map(i => COL[i]));
        if (rows.size < 2 || cols.size < 2) continue;
        const br = ((bx / 3) | 0) * 3, bc = (bx % 3) * 3;
        for (let R = br; R < br + 3; R++) for (let C = bc; C < bc + 3; C++) {
          if (!p.every(i => ROW[i] === R || COL[i] === C)) continue;
          if (!p.some(i => ROW[i] === R && COL[i] !== C) || !p.some(i => COL[i] === C && ROW[i] !== R)) continue;
          // conjugate pair in a column X outside the box, one end in row R
          for (let X = 0; X < 9; X++) {
            if (X >= bc && X < bc + 3) continue;
            const q = candsOf(s, 9 + X, d); if (q.length !== 2 || placedIn(s, 9 + X, d)) continue;
            for (const [A, B] of [[q[0], q[1]], [q[1], q[0]]]) {
              if (ROW[A] !== R || (ROW[B] >= br && ROW[B] < br + 3)) continue;
              const t = ROW[B] * 9 + C;
              if (s.c[t] & b) yield { elim: [[t, d]], cells: [...p, A, B], units: [18 + bx, 9 + X], keys: [...p, A, B].map(i => [i, d]), links: [[B, A, 1]], digit: d, text: `Empty rectangle on ${d}: in box ${bx + 1} every ${d} lies on row ${R + 1} or column ${C + 1}. With the strong link ${rc(A)}–${rc(B)} in column ${X + 1}, either ${rc(B)} is ${d} or the box's ${d} is in column ${C + 1}; both rule out ${rc(t)}.` };
            }
          }
          for (let Y = 0; Y < 9; Y++) {
            if (Y >= br && Y < br + 3) continue;
            const q = candsOf(s, Y, d); if (q.length !== 2 || placedIn(s, Y, d)) continue;
            for (const [A, B] of [[q[0], q[1]], [q[1], q[0]]]) {
              if (COL[A] !== C || (COL[B] >= bc && COL[B] < bc + 3)) continue;
              const t = R * 9 + COL[B];
              if (s.c[t] & b) yield { elim: [[t, d]], cells: [...p, A, B], units: [18 + bx, Y], keys: [...p, A, B].map(i => [i, d]), links: [[B, A, 1]], digit: d, text: `Empty rectangle on ${d}: in box ${bx + 1} every ${d} lies on row ${R + 1} or column ${C + 1}. With the strong link ${rc(A)}–${rc(B)} in row ${Y + 1}, either ${rc(B)} is ${d} or the box's ${d} is in row ${R + 1}; both rule out ${rc(t)}.` };
            }
          }
        }
      }
    }
  };
  T['XY-Wing'] = function* (s) {
    for (let p = 0; p < 81; p++) {
      if (PC[s.c[p]] !== 2) continue; const [x, y] = DIGS[s.c[p]];
      const wings = PEERS[p].filter(i => PC[s.c[i]] === 2);
      for (const a of wings) for (const b of wings) {
        if (a >= b) continue;
        for (const [A, B] of [[a, b], [b, a]]) {
          const ma = s.c[A], mb = s.c[B];
          if (!(ma & bit(x)) || (ma & bit(y))) continue; if (!(mb & bit(y)) || (mb & bit(x))) continue;
          const za = ma & ~bit(x), zb = mb & ~bit(y); if (za !== zb) continue; const z = DIGS[za][0];
          const el = commonPeers(s, [A, B], z).filter(i => i !== p);
          if (el.length) yield { elim: el.map(i => [i, z]), cells: [p, A, B], keys: [[p, x], [p, y], [A, x], [A, z], [B, y], [B, z]], hot: [[A, z], [B, z]], links: [[p, A, 0], [p, B, 0]], digit: z, text: `XY-Wing: pivot ${rc(p)} {${x}${y}} with wings ${rc(A)} {${x}${z}} and ${rc(B)} {${y}${z}}. Whatever the pivot is, one wing becomes ${z}, so ${z} leaves cells seeing both wings.` };
        }
      }
    }
  };
  T['XYZ-Wing'] = function* (s) {
    for (let p = 0; p < 81; p++) {
      if (PC[s.c[p]] !== 3) continue; const mp = s.c[p];
      const wings = PEERS[p].filter(i => PC[s.c[i]] === 2 && (s.c[i] & mp) === s.c[i]);
      for (let a = 0; a < wings.length; a++) for (let b = a + 1; b < wings.length; b++) {
        const A = wings[a], B = wings[b]; if (s.c[A] === s.c[B]) continue;
        const zm = s.c[A] & s.c[B]; if (PC[zm] !== 1) continue; const z = DIGS[zm][0];
        const el = commonPeers(s, [p, A, B], z);
        if (el.length) yield { elim: el.map(i => [i, z]), cells: [p, A, B], keys: [...DIGS[mp].map(d => [p, d]), ...DIGS[s.c[A]].map(d => [A, d]), ...DIGS[s.c[B]].map(d => [B, d])], hot: [[p, z], [A, z], [B, z]], digit: z, text: `XYZ-Wing: pivot ${rc(p)} {${DIGS[mp].join('')}} with wings ${rc(A)} and ${rc(B)}. One of the three is always ${z}, so ${z} leaves cells seeing all three.` };
      }
    }
  };
  T['W-Wing'] = function* (s) {
    const bv = []; for (let i = 0; i < 81; i++) if (PC[s.c[i]] === 2) bv.push(i);
    for (let a = 0; a < bv.length; a++) for (let b2 = a + 1; b2 < bv.length; b2++) {
      const A = bv[a], B = bv[b2]; if (s.c[A] !== s.c[B] || sees(A, B)) continue;
      const [p, q] = DIGS[s.c[A]];
      for (const [x, y] of [[p, q], [q, p]]) {
        for (const L of strongLinks(s, x)) for (const [e1, e2] of [[L.a, L.b], [L.b, L.a]]) {
          if ([A, B].includes(e1) || [A, B].includes(e2)) continue;
          if (!sees(e1, A) || !sees(e2, B)) continue;
          const el = commonPeers(s, [A, B], y);
          if (el.length) yield { elim: el.map(i => [i, y]), cells: [A, B, e1, e2], units: [L.u], keys: [[A, x], [A, y], [B, x], [B, y], [e1, x], [e2, x]], hot: [[A, y], [B, y]], links: [[A, e1, 0], [e1, e2, 1], [e2, B, 0]], digit: y, text: `W-Wing: ${rc(A)} and ${rc(B)} are both {${x}${y}}, joined by the strong link on ${x} between ${rc(e1)} and ${rc(e2)}. They can't both be ${x}, so one of them is ${y}, and ${y} leaves cells seeing both.` };
        }
      }
    }
  };
  T['Unique rectangle'] = function* (s) {
    for (let r1 = 0; r1 < 9; r1++) for (let r2 = r1 + 1; r2 < 9; r2++) for (let c1 = 0; c1 < 9; c1++) for (let c2 = c1 + 1; c2 < 9; c2++) {
      const R = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
      if (new Set(R.map(i => BOX[i])).size !== 2) continue;
      if (R.some(i => s.v[i])) continue;
      let common = ALL; for (const i of R) common &= s.c[i];
      for (const pair of combos(DIGS[common], 2)) {
        const pm = bit(pair[0]) | bit(pair[1]);
        const floor = R.filter(i => s.c[i] === pm), roof = R.filter(i => s.c[i] !== pm);
        const ab = pair.join('');
        if (floor.length === 3) {
          const t = roof[0];
          yield { elim: pair.map(d => [t, d]), cells: R, keys: R.flatMap(i => pair.map(d => [i, d])), text: `Unique rectangle type 1 on {${ab}}: three corners are exactly {${ab}}. If ${rc(t)} were ${pair[0]} or ${pair[1]}, the puzzle would have two solutions, so both leave ${rc(t)}.` };
        } else if (floor.length === 2 && sameLine(roof[0], roof[1])) {
          const x0 = s.c[roof[0]] & ~pm, x1 = s.c[roof[1]] & ~pm;
          if (x0 === x1 && PC[x0] === 1) {
            const z = DIGS[x0][0], el = commonPeers(s, roof, z);
            if (el.length) yield { elim: el.map(i => [i, z]), cells: R, keys: R.flatMap(i => pair.map(d => [i, d])), hot: roof.map(i => [i, z]), digit: z, text: `Unique rectangle type 2 on {${ab}}: the two roof cells ${rc(roof[0])} and ${rc(roof[1])} carry the same extra ${z}. One of them must be ${z} to avoid a deadly pattern, so ${z} leaves cells seeing both.` };
          }
          for (const u of sharedUnits(roof[0], roof[1])) for (const [a, b] of [[pair[0], pair[1]], [pair[1], pair[0]]]) {
            const p = candsOf(s, u, a);
            if (p.length === 2 && p.includes(roof[0]) && p.includes(roof[1])) {
              const el = roof.filter(i => s.c[i] & bit(b)).map(i => [i, b]);
              if (el.length) yield { elim: el, cells: R, units: [u], keys: R.flatMap(i => pair.map(d => [i, d])), hot: roof.map(i => [i, a]), digit: b, text: `Unique rectangle type 4 on {${ab}}: in ${uname(u)}, ${a} fits only in the roof cells ${rc(roof[0])} and ${rc(roof[1])}, so one of them is ${a}. If either were ${b} the rectangle would be deadly, so ${b} leaves both.` };
            }
          }
        }
      }
    }
  };
  function sameLine(a, b) { return ROW[a] === ROW[b] || COL[a] === COL[b]; }
  function sharedUnits(a, b) { const r = []; if (ROW[a] === ROW[b]) r.push(ROW[a]); if (COL[a] === COL[b]) r.push(9 + COL[a]); if (BOX[a] === BOX[b]) r.push(18 + BOX[a]); return r; }
  T['Simple coloring'] = function* (s) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d), L = strongLinks(s, d), adj = new Map();
      for (const { a, b: e } of L) { if (!adj.has(a)) adj.set(a, []); if (!adj.has(e)) adj.set(e, []); adj.get(a).push(e); adj.get(e).push(a); }
      const color = new Map();
      for (const start of adj.keys()) {
        if (color.has(start)) continue;
        const comp = [start]; color.set(start, 0);
        for (let k = 0; k < comp.length; k++) for (const n of adj.get(comp[k])) if (!color.has(n)) { color.set(n, 1 - color.get(comp[k])); comp.push(n); }
        if (comp.length < 4) continue;
        const C0 = comp.filter(i => color.get(i) === 0), C1 = comp.filter(i => color.get(i) === 1);
        const keys = [...C0.map(i => [i, d, 'a']), ...C1.map(i => [i, d, 'b'])];
        const links = L.filter(l => color.has(l.a) && comp.includes(l.a)).map(l => [l.a, l.b, 1]);
        for (const [X, Y, nm] of [[C0, C1, 'blue'], [C1, C0, 'orange']]) {
          let clash = null; for (let i = 0; i < X.length && !clash; i++) for (let j = i + 1; j < X.length; j++) if (sees(X[i], X[j])) { clash = [X[i], X[j]]; break; }
          if (clash) { yield { elim: X.map(i => [i, d]), cells: comp, keys, links, colored: true, digit: d, text: `Simple coloring on ${d} (color wrap): two ${nm} cells, ${rc(clash[0])} and ${rc(clash[1])}, see each other, so ${nm} is false everywhere and the other color holds ${d}.` }; }
        }
        const el = []; for (let i = 0; i < 81; i++) if ((s.c[i] & b) && !color.has(i) && C0.some(x => sees(i, x)) && C1.some(x => sees(i, x))) el.push([i, d]);
        if (el.length) yield { elim: el, cells: comp, keys, links, colored: true, digit: d, text: `Simple coloring on ${d} (color trap): in this chain of strong links one color holds every ${d}. Cells that see both a blue and an orange cell can't be ${d}.` };
      }
    }
  };
  T['BUG+1'] = function* (s) {
    let tri = -1;
    for (let i = 0; i < 81; i++) { if (s.v[i]) continue; const n = PC[s.c[i]]; if (n === 2) continue; if (n === 3 && tri < 0) { tri = i; continue; } return; }
    if (tri < 0) return;
    for (const d of DIGS[s.c[tri]]) {
      if (UOF[tri].every(u => candsOf(s, u, d).length === 3)) { yield { place: [[tri, d]], cells: [tri], keys: [[tri, d]], text: `BUG+1: every empty cell has two candidates except ${rc(tri)}. Without ${d} there, the grid would be a deadly pattern with two solutions, so ${rc(tri)} is ${d}.` }; return; }
    }
  };

  /* chains: nodes = cell*9 + (d-1) */
  function chainSearch(s, mode, maxLen = 14) {
    const nodes = []; for (let i = 0; i < 81; i++) for (const d of DIGS[s.c[i]]) nodes.push(i * 9 + d - 1);
    const has = n => (s.c[(n / 9) | 0] >> (n % 9)) & 1;
    const strong = new Map(), weak = new Map();
    const add = (M, a, b) => { if (!M.has(a)) M.set(a, new Set()); M.get(a).add(b); };
    for (const n of nodes) {
      const i = (n / 9) | 0, d = n % 9 + 1;
      if (mode !== 'xy' || true) {
        if (mode !== 'xy') for (const u of UOF[i]) { const p = candsOf(s, u, d); if (p.length === 2) add(strong, n, (p[0] === i ? p[1] : p[0]) * 9 + d - 1); }
      }
      if (mode !== 'x' && PC[s.c[i]] === 2) { const o = DIGS[s.c[i]].find(x => x !== d); add(strong, n, i * 9 + o - 1); }
      for (const p of PEERS[i]) if (s.c[p] & bit(d)) add(weak, n, p * 9 + d - 1);
      if (mode === 'aic') for (const o of DIGS[s.c[i]]) if (o !== d) add(weak, n, i * 9 + o - 1);
    }
    let best = null;
    const evalEnds = (sN, tN) => {
      const c1 = (sN / 9) | 0, d1 = sN % 9 + 1, c2 = (tN / 9) | 0, d2 = tN % 9 + 1, el = [];
      if (d1 === d2 && c1 !== c2) { for (const i of commonPeers(s, [c1, c2], d1)) el.push([i, d1]); }
      else if (c1 === c2 && d1 !== d2) { for (const d of DIGS[s.c[c1]]) if (d !== d1 && d !== d2) el.push([c1, d]); }
      else if (d1 !== d2 && sees(c1, c2)) { if (s.c[c1] & bit(d2)) el.push([c1, d2]); if (s.c[c2] & bit(d1)) el.push([c2, d1]); }
      return el;
    };
    for (const sN of nodes) {
      if (!strong.has(sN)) continue;
      // state: node*2 + parity (1 = node is true after strong link, 0 = false after weak)
      const prev = new Map(); const q = [[sN, 0, 0]]; prev.set(sN * 2, -1);
      for (let h = 0; h < q.length; h++) {
        const [n, par, len] = q[h];
        if (best && len + 1 >= best.len) break;
        if (len >= maxLen) continue;
        const nexts = par === 0 ? strong.get(n) : weak.get(n);
        if (!nexts) continue;
        for (const m of nexts) {
          const np = 1 - par, key = m * 2 + np; if (prev.has(key) || m === sN) continue;
          prev.set(key, n * 2 + par); q.push([m, np, len + 1]);
          if (np === 1 && len + 1 >= 3) {
            const el = evalEnds(sN, m);
            if (el.length && (!best || len + 1 < best.len)) {
              const path = []; let k = key; while (k !== -1) { path.push(k >> 1); k = prev.get(k); }
              path.reverse(); best = { len: len + 1, path, el };
            }
          }
        }
      }
    }
    return best;
  }
  function chainStep(s, mode, name) {
    const r = chainSearch(s, mode); if (!r) return null;
    const p = r.path, cell = n => (n / 9) | 0, dg = n => n % 9 + 1;
    const links = []; for (let k = 0; k + 1 < p.length; k++) links.push([cell(p[k]), cell(p[k + 1]), k % 2 === 0 ? 1 : 0, dg(p[k]), dg(p[k + 1])]);
    const keys = p.map((n, k) => [cell(n), dg(n), k % 2 === 0 ? 'b' : 'a']);
    const txt = p.map((n, k) => (k ? (k % 2 ? ' = ' : ' – ') : '') + dg(n) + rc(cell(n))).join('');
    const s0 = p[0], t0 = p[p.length - 1];
    return { elim: r.el, cells: [...new Set(p.map(cell))], keys, links, chain: true, text: `${name}: ${txt}. Either ${dg(s0)} is in ${rc(cell(s0))} or ${dg(t0)} is in ${rc(cell(t0))} (= strong link, – weak link), and every eliminated candidate clashes with both ends.` };
  }
  T['X-Chain'] = function* (s) { const r = chainStep(s, 'x', 'X-Chain'); if (r) yield r; };
  T['XY-Chain'] = function* (s) { const r = chainStep(s, 'xy', 'XY-Chain'); if (r) yield r; };
  T['AIC'] = function* (s) { const r = chainStep(s, 'aic', 'Alternating inference chain'); if (r) yield r; };

  const TECHS = [
    ['Full house', 1, 1], ['Hidden single', 1, 1.2], ['Naked single', 2, 2], ['Pointing', 2, 2.6], ['Claiming', 2, 2.8],
    ['Naked pair', 3, 3], ['Hidden pair', 3, 3.4], ['Naked triple', 3, 3.6], ['Hidden triple', 3, 4], ['X-Wing', 3, 3.2],
    ['Skyscraper', 4, 4.2], ['2-String Kite', 4, 4.2], ['Empty rectangle', 4, 4.4], ['Naked quad', 4, 5], ['Hidden quad', 4, 5.4], ['Swordfish', 4, 3.8],
    ['XY-Wing', 4, 4.2], ['XYZ-Wing', 4, 4.4], ['W-Wing', 4, 4.4], ['Unique rectangle', 4, 4.6], ['Simple coloring', 4, 4.8],
    ['Jellyfish', 5, 5.2], ['BUG+1', 5, 5.6], ['X-Chain', 5, 6], ['XY-Chain', 5, 6.2], ['AIC', 5, 6.6]
  ];
  const TIER = {}, WEIGHT = {}; for (const [n, t, w] of TECHS) { TIER[n] = t; WEIGHT[n] = w; }
  const GRADES = ['', 'Easy', 'Medium', 'Hard', 'Expert', 'Master'];

  function nextStep(s, opts = {}) {
    for (const [name] of TECHS) { if (opts.only && !opts.only.includes(name)) continue; const it = T[name](s).next(); if (!it.done) return Object.assign({ tech: name }, it.value); }
    return null;
  }
  function allSteps(s, name, cap = 60) { const r = []; for (const st of T[name](s)) { r.push(Object.assign({ tech: name }, st)); if (r.length >= cap) break; } return r; }

  function grade(puzzle, opts = {}) {
    const s = makeState(puzzle); const counts = {}; let maxT = 0, score = 0, steps = 0; const trace = [];
    while (true) {
      if (s.v.every(x => x)) break;
      const st = nextStep(s);
      if (!st) return { solved: false, tier: 6, grade: 'Beyond', counts, score, steps, trace };
      if (opts.trace) trace.push({ tech: st.tech, state: cloneState(s) });
      counts[st.tech] = (counts[st.tech] || 0) + 1; maxT = Math.max(maxT, TIER[st.tech]); score += WEIGHT[st.tech]; steps++;
      applyStep(s, st);
    }
    const hardest = TECHS.filter(([n]) => counts[n]).sort((a, b) => b[2] - a[2])[0];
    return { solved: true, tier: maxT, grade: GRADES[maxT], counts, score: Math.round(score), steps, hardest: hardest && hardest[0], trace };
  }

  /* ---------- validity-preserving transforms ---------- */
  function randomTransform(R = rand) {
    const perm3 = () => shuffle([0, 1, 2], R);
    const bands = perm3(), stacks = perm3(), rows = [], cols = [];
    for (const b of bands) for (const r of perm3()) rows.push(b * 3 + r);
    for (const b of stacks) for (const c of perm3()) cols.push(b * 3 + c);
    const digits = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], R)];
    const tr = R() < 0.5;
    const map = []; for (let i = 0; i < 81; i++) { let r = rows[ROW[i]], c = cols[COL[i]]; if (tr) [r, c] = [c, r]; map[i] = r * 9 + c; }
    return { map, digits };
  }
  function transformVals(vals, t) { const o = new Array(81); for (let i = 0; i < 81; i++) o[i] = t.digits[vals[t.map[i]]]; return o; }
  function transformCands(c, t) { const o = new Uint16Array(81); for (let i = 0; i < 81; i++) { let m = 0; for (const d of DIGS[c[t.map[i]]]) m |= bit(t.digits[d]); o[i] = m; } return o; }

  /* state encoding for drills: 2 chars per cell */
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function encodeState(s) { let o = ''; for (let i = 0; i < 81; i++) { const x = s.v[i] ? 512 + s.v[i] : s.c[i]; o += B64[x >> 6] + B64[x & 63]; } return o; }
  function decodeState(str) { const v = new Int8Array(81), c = new Uint16Array(81); for (let i = 0; i < 81; i++) { const x = B64.indexOf(str[2 * i]) * 64 + B64.indexOf(str[2 * i + 1]); if (x >= 512) v[i] = x - 512; else c[i] = x; } return { v, c }; }
  const toStr = g => Array.from(g).map(x => x || '.').join('');
  const fromStr = str => { const s = str.replace(/[^0-9.]/g, ''); if (s.length !== 81) return null; return [...s].map(ch => ch === '.' ? 0 : +ch); };

  const API = { ROW, COL, BOX, UNITS, UOF, PEERS, sees, PC, DIGS, bit, rc, uname, rng, shuffle, solveCount, solution, generate, makeState, cloneState, applyStep, candsOf, nextStep, allSteps, grade, TECHS, TIER, WEIGHT, GRADES, randomTransform, transformVals, transformCands, encodeState, decodeState, toStr, fromStr, setRandom: f => { rand = f; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SE = API;

  // worker mode: generate a puzzle of a wanted tier
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = e => {
      const { id, tier, budget = 20000 } = e.data; const t0 = Date.now();
      while (Date.now() - t0 < budget) { const { puzzle, solution: sol } = generate(); const g = grade(puzzle); if (g.solved && g.tier === tier) { root.postMessage({ id, puzzle: toStr(puzzle), solution: sol.join(''), grade: g.grade, tier: g.tier, score: g.score, hardest: g.hardest }); return; } }
      root.postMessage({ id, fail: true });
    };
  }
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
