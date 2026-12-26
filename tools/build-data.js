const SE = require(require('path').join(__dirname, '..', 'engine.js'));
const fs = require('fs');
const BUDGET = +process.argv[2] || 150000;
const WANT = { 1: 80, 2: 100, 3: 120, 4: 180, 5: 160 };
const CAP = 60;
const bank = { 1: [], 2: [], 3: [], 4: [], 5: [] }, drills = {};
const names = SE.TECHS.map(t => t[0]);
const idx = Object.fromEntries(names.map((n, i) => [n, i]));
const SKIP = new Set(['Full house', 'Hidden single']);
const t0 = Date.now(); let n = 0;
function add(tech, s) { (drills[tech] ||= []); if (drills[tech].length < CAP) drills[tech].push(SE.encodeState(s)); }
while (Date.now() - t0 < BUDGET) {
  n++;
  const { puzzle } = SE.generate();
  const s = SE.makeState(puzzle);
  let maxT = 0, score = 0; const counts = {}; const usedHere = new Set();
  let ok = true;
  while (!s.v.every(x => x)) {
    const st = SE.nextStep(s);
    if (!st) { ok = false; break; }
    const tier = SE.TIER[st.tech];
    // exact-next drill positions
    if (!SKIP.has(st.tech) && !usedHere.has(st.tech) && tier <= 3) { add(st.tech, s); usedHere.add(st.tech); }
    // for tier >= 4 needed: offer the state to all tier-4/5 techs that apply here
    if (tier >= 4) {
      for (const nm of names) {
        const tt = SE.TIER[nm]; if (tt < 4 || usedHere.has(nm)) continue;
        if (tt === 5 && tier < 5) continue; // chains only where no tier-4 move exists
        if ((drills[nm] || []).length >= CAP) continue;
        if (SE.allSteps(s, nm, 1).length) { add(nm, s); usedHere.add(nm); }
      }
    }
    counts[st.tech] = (counts[st.tech] || 0) + 1; maxT = Math.max(maxT, tier); score += SE.WEIGHT[st.tech];
    SE.applyStep(s, st);
  }
  if (!ok) continue;
  if (bank[maxT].length < WANT[maxT]) {
    const hardest = names.filter(x => counts[x]).sort((a, b) => SE.WEIGHT[b] - SE.WEIGHT[a])[0];
    bank[maxT].push([SE.toStr(puzzle), Math.round(score), hardest]);
  }
  if (Object.keys(WANT).every(k => bank[k].length >= WANT[k]) && names.every(nm => SKIP.has(nm) || (drills[nm] || []).length >= CAP)) break;
}
console.log('puzzles', n, 'sec', (Date.now() - t0) / 1000);
console.log(Object.fromEntries(Object.entries(bank).map(([k, v]) => [k, v.length])));
console.log(Object.fromEntries(names.map(nm => [nm, (drills[nm] || []).length])));
fs.writeFileSync(require('path').join(__dirname, '..', 'data.js'), 'window.SD=' + JSON.stringify({ bank, drills }) + ';\n');
console.log('bytes', fs.statSync(require('path').join(__dirname, '..', 'data.js')).size);
