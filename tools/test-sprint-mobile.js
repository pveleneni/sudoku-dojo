const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const dir = require('path').join(__dirname, '..') + '/';
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => errs.push('jsdomError ' + (e.stack || e.message).slice(0, 600)));
let html = fs.readFileSync(dir + 'index.html', 'utf8').replace(/<link[^>]*fonts[^>]*>/g, '');
for (const f of ['engine.js', 'scan.js', 'data.js', 'app.js']) html = html.replace(`<script src="${f}"></script>`, () => `<script>${fs.readFileSync(dir + f, 'utf8')}</script>`);
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/#dojo', virtualConsole: vc, pretendToBeVisual: true });
const w = dom.window, d = w.document; w.scrollTo = () => {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tap = i => d.querySelectorAll('.cell')[i].dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, clientX: 0, clientY: 0 }));
const pad = n => d.querySelector('#pad-' + n).click();
const grid = () => [...d.querySelectorAll('.cell')].map(c => /^\d$/.test(c.textContent) ? c.textContent : '.').join('');
const coach = () => d.querySelector('#coach').textContent;
const S = () => JSON.parse(w.localStorage.getItem('sdojo.v1'));
(async () => {
  await sleep(400);
  const G = S().game; const given = G.puzzle.map(String).join('').replace(/0/g, '.');
  console.log('coach at start:', coach().slice(0, 90));
  pad(5); await sleep(10); console.log('pad with no cell:', coach());
  // tap 30 random empty cells and wrong + right pad digits; givens must never change
  let changed = 0;
  const empties = G.puzzle.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  for (const i of empties.slice(0, 30)) { tap(i); pad(G.sol[i] % 9 + 1); pad(G.sol[i]); await sleep(1);
    const g = grid(); for (let j = 0; j < 81; j++) if (given[j] !== '.' && g[j] !== given[j]) changed++; }
  console.log('given cells changed by pad taps:', changed, '| same game id:', S().game && S().game.id === G.id);
  // singles sprint via pad
  d.querySelector('#seg-drills').click(); d.querySelector('#sp-single').click(); await sleep(30);
  console.log('sprint coach:', coach().slice(0, 80));
  let found = 0;
  for (let n = 0; n < 4; n++) {
    // find a single using the engine on the board shown
    const g = grid(); const v = [...g].map(c => c === '.' ? 0 : +c); const s = w.SE.makeState(v);
    const st = w.SE.nextStep(s, { only: ['Full house', 'Hidden single', 'Naked single'] }); const [i, dg] = st.place[0];
    tap(i); pad(dg); await sleep(5);
    const after = grid(); console.log(` found ${n + 1}: digit shown in cell right away=${after[i] === String(dg)}, board same apart from it=${[...after].every((c, j) => j === i || c === g[j])}, coach="${coach().slice(0, 50)}"`);
    tap((i + 1) % 81); pad(dg); // taps during the pause are ignored
    await sleep(700); console.log('   after pause, board changed=', grid() !== after);
  }
  // wrong digit in sprint
  { const g = grid(); const v = [...g].map(c => c === '.' ? 0 : +c); const s = w.SE.makeState(v); const st = w.SE.nextStep(s, { only: ['Full house', 'Hidden single', 'Naked single'] }); const [i, dg] = st.place[0];
    tap(i); pad(dg % 9 + 1); await sleep(5); console.log('wrong: board unchanged=', grid() === g, 'coach=', coach().slice(0, 60)); }
  console.log('ERRORS', errs.length, errs);
  process.exit(0);
})();
