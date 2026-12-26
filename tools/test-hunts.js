const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const dir = require('path').join(__dirname, '..') + '/';
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => { const m = (e.stack || e.message); if (!/getContext/.test(m)) errs.push(m.slice(0, 500)); });
let html = fs.readFileSync(dir + 'index.html', 'utf8').replace(/<link[^>]*fonts[^>]*>/g, '');
for (const f of ['engine.js', 'scan.js', 'data.js', 'app.js']) html = html.replace(`<script src="${f}"></script>`, () => `<script>${fs.readFileSync(dir + f, 'utf8')}</script>`);
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/#dojo', virtualConsole: vc, pretendToBeVisual: true });
const w = dom.window, d = w.document; w.scrollTo = () => {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const key = (k, code) => d.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, code, bubbles: true }));
const tap = i => d.querySelectorAll('.cell')[i].dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true }));
const msg = () => d.querySelector('#msg').textContent.replace(/\s+/g, ' ').slice(0, 120);
function boardState() {
  const E = w.SE; const cs = [...d.querySelectorAll('.cell')];
  const v = cs.map(c => !c.querySelector('.notes') && /^\d$/.test(c.textContent.trim()) ? +c.textContent.trim() : 0);
  const s = E.makeState(v);
  cs.forEach((c, i) => { if (!v[i]) { const sp = [...c.querySelectorAll('.notes span')]; let m = 0; sp.forEach((x, j) => { if (x.textContent) m |= 1 << j; }); if (sp.length) s.c[i] = m; } });
  return s;
}
(async () => {
  await sleep(400);
  for (const t of ['Pointing','Claiming','Naked pair','Hidden pair','X-Wing','X-Wing','Swordfish','Skyscraper','2-String Kite','XY-Wing','W-Wing','Simple coloring','X-Chain','AIC','Unique rectangle']) {
    d.querySelector('#seg-path').click(); await sleep(5);
    d.querySelector(`#pane [data-act=psel][data-t="${t}"]`).click(); await sleep(5);
    d.querySelector('#pgo-h').click(); await sleep(20);
    let ok = 0;
    for (let k = 0; k < 6; k++) {
      const s = boardState(); const inst = w.SE.allSteps(w.SE.cloneState(s), t, 5)[0];
      if (!inst) { const ns = w.SE.nextStep(w.SE.cloneState(s)); const all = ns ? [ns] : []; console.log(t, 'no instance from DOM; empties w/o notes', [...d.querySelectorAll('.cell')].filter(c => !c.textContent.trim()).length, '| msg', msg(), '| other steps', all.map(x => x.tech).join()); 
  const st2 = w.SE.makeState(s.v); const st3 = w.SE.makeState(s.v); const xi = w.SE.allSteps(st3, t, 3)[0]; if (xi) { console.log('  fresh inst:', xi.text.slice(0,140)); for (const [i, dg] of xi.elim) console.log('   elim', w.SE.rc(i), dg, 'DOM has', !!(s.c[i] >> (dg-1) & 1)); for (const i of xi.cells || []) console.log('   cell', w.SE.rc(i), 'DOM', s.c[i].toString(2).padStart(9,'0'), 'fresh', st3.c[i].toString(2).padStart(9,'0')); }
  console.log('  fresh-state X-Wings', w.SE.allSteps(st2, t, 5).length, '| DOM cands differ cells', s.c.filter((m, i) => !s.v[i] && m !== st2.c[i]).length); break; }
      if (inst.place && inst.place.length && t === 'Hidden single') { const [i, dg] = inst.place[0]; tap(i); key(String(dg), 'Digit' + dg); }
      else { for (const [i, dg] of inst.elim) { tap(i); key(String(dg), 'Digit' + dg); } key('Enter', 'Enter'); }
      await sleep(5); if (/Found it/.test(msg())) ok++; else console.log('  miss:', msg());
      key('Enter', 'Enter'); await sleep(5);
    }
    console.log(t, 'correct', ok, '| end:', msg());
  }
  console.log('ERRORS', errs);
  process.exit(0);
})();
