const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const dir = require('path').join(__dirname, '..') + '/';
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => { const m = (e.stack || e.message); if (!/getContext/.test(m)) errs.push(m.slice(0, 600)); });
let html = fs.readFileSync(dir + 'index.html', 'utf8').replace(/<link[^>]*fonts[^>]*>/g, '');
for (const f of ['engine.js', 'scan.js', 'data.js', 'app.js']) html = html.replace(`<script src="${f}"></script>`, () => `<script>${fs.readFileSync(dir + f, 'utf8')}</script>`);
const W = +(process.argv[2] || 1280);
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/#dojo', virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) { let clip = ''; Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: t => { clip = t; return Promise.resolve(); }, readText: () => Promise.resolve(clip) } }); w.__clip = () => clip; } });
const w = dom.window, d = w.document; w.scrollTo = () => {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tap = i => d.querySelectorAll('.cell')[i].dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true }));
const pad = n => d.querySelector('#pad-' + n).click();
const tool = id => { const b = d.querySelector('#tool-' + id); if (!b) throw new Error('no tool ' + id + ' have ' + [...d.querySelectorAll('#tools button')].map(b => b.id)); b.click(); };
const board = () => [...d.querySelectorAll('.cell')].map(c => /^\d$/.test(c.textContent) ? +c.textContent : 0);
const M = () => d.querySelector('#msg').textContent.replace(/\s+/g, ' ');
const S = () => JSON.parse(w.localStorage.getItem('sdojo.v1'));
const single = () => w.SE.nextStep(w.SE.makeState(board()), { only: ['Full house', 'Hidden single', 'Naked single'] }).place[0];
(async () => {
  await sleep(300);
  // sprint
  d.querySelector('#seg-drills').click(); d.querySelector('#sp-single').click(); await sleep(30);
  for (let n = 0; n < 2; n++) { const [i, g] = single(); tap(i); pad(g); await sleep(650); }
  // wrong then skip
  const [i3, g3] = single(); tap(i3); pad(g3 % 9 + 1); await sleep(20); tool('skip'); await sleep(30);
  console.log('after skip meta:', d.querySelector('#meta').textContent, '|', M().slice(0, 80));
  // correct then Guessed during hold
  const [i4, g4] = single(); tap(i4); pad(g4); await sleep(50); tool('guess'); await sleep(20);
  console.log('banner:', [...d.querySelectorAll('.fxb')].map(x => x.textContent).join('|'));
  await sleep(650);
  tool('end'); await sleep(250);
  const R = S().review; console.log('review stored:', R.kind, R.items.length, R.items.map(x => (x.skip ? 'S' : '') + (x.guess ? 'G' : '') + (x.lucky ? 'L' : '') + (x.wrong.length ? 'W' : '') + (x.ans ? 'a' : '')).join(','));
  console.log('finish msg:', M().slice(0, 220));
  console.log('rec p:', JSON.stringify(Object.values(S().log)[0].p.slice(-1)[0]).slice(0, 120));
  // review
  const rb = [...d.querySelectorAll('#msg button')].find(b => /Review/.test(b.textContent)); rb.click(); await sleep(30);
  console.log('review title:', d.querySelector('#what').textContent, '| meta', d.querySelector('#meta').textContent, '| tools', [...d.querySelectorAll('#tools button')].map(b => b.textContent).join(','));
  console.log('review msg:', M().slice(0, 200));
  console.log('svg before show:', (d.querySelector('#links').innerHTML.match(/<(line|circle|path) class="[^"]+"/g) || []).reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {}));
  tool('show'); await sleep(20);
  console.log('svg after show:', (d.querySelector('#links').innerHTML.match(/<(line|circle|path) class="[^"]+"/g) || []).reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {}));
  console.log('route msg:', M().slice(0, 260));
  console.log('cells: unit', d.querySelectorAll('.cell.unit').length, 'pat', d.querySelectorAll('.cell.pat').length, 'place', d.querySelectorAll('.cell.place').length);
  tool('next'); await sleep(30);
  // retry by hand on board 2
  const [j, gj] = single(); tap(j); pad(gj); await sleep(20); console.log('retry msg:', M().slice(0, 160));
  tool('copy'); await sleep(20); console.log('clip:', w.__clip().length, w.__clip().slice(0, 20));
  tool('next'); await sleep(20); tool('next'); await sleep(20); tool('next'); await sleep(20); console.log('end of review:', M().slice(0, 120));
  // drills card
  d.querySelector('#seg-drills').click(); console.log('drills review card:', (d.querySelector('#rv-go') || {}).textContent, (d.querySelector('#rv-all') || {}).textContent);
  // scan guide
  d.querySelector('#seg-scan').click(); await sleep(10);
  const P = w.SD.bank['3'][2][0];
  d.querySelector('#gin').value = P.replace(/(.{9})/g, '$1\n').replace(/\./g, '0'); d.querySelector('#g-load').click(); await sleep(30);
  console.log('guide:', d.querySelector('#what').textContent, '|', d.querySelector('#meta').textContent, '| list', d.querySelectorAll('#glist button').length, '|', d.querySelector('#pane .card:nth-child(2) .sub').textContent);
  console.log('guide msg:', M().slice(0, 200));
  console.log('guide svg:', (d.querySelector('#links').innerHTML.match(/<(line|circle|path) class="[^"]+"/g) || []).length);
  tool('practice'); await sleep(10); console.log('practice msg:', M().slice(0, 140));
  const st = [...d.querySelectorAll('.cell')]; // find step cell via internal
  // tap the wrong cell then right
  const A = w.SCAN.solve(w.SE.fromStr(P)).steps[0]; const empt = A.before.v.map((x, i) => x ? -1 : i).filter(i => i >= 0 && i !== A.cell);
  tap(empt[0]); await sleep(10); console.log('coach:', d.querySelector('#coach-h').textContent); tap(A.cell); await sleep(10); console.log('after right tap:', M().slice(0, 100));
  // jump to a later tech step
  const steps = w.SCAN.solve(w.SE.fromStr(P)).steps; const tj = steps.findIndex(s => s.type === 'locked' || s.type === 'tech');
  console.log('tech/locked idx', tj, tj >= 0 ? steps[tj].type + ' ' + w.SCAN.scanLabel(steps[tj]) : '');
  if (tj >= 0) { d.querySelector(`#glist button[data-k="${tj}"]`).click(); await sleep(10); tool('reveal'); await sleep(10); console.log('tech msg:', M().slice(0, 160), '| el marks', d.querySelectorAll('.notes span.el').length, 'k', d.querySelectorAll('.notes span.k1,.notes span.k2').length); }
  tool('practice'); await sleep(5); console.log('practice now', d.querySelector('#tool-practice').className);
  for (let n = 0; n < 200; n++) { const b = d.querySelector('#tool-next'); if (/Finish/.test(b.textContent)) { b.click(); break; } b.click(); }
  await sleep(20); console.log('guide end:', M().slice(0, 200));
  d.querySelector('#g-cur').click(); await sleep(20); console.log('use board on screen ->', d.querySelector('#what').textContent, d.querySelector('#gmsg') && d.querySelector('#gmsg').textContent);
  d.querySelector('#gin').value = '123'; d.querySelector('#g-load').click(); console.log('bad input:', d.querySelector('#gmsg').textContent);
  // play copy
  d.querySelector('#seg-play').click(); d.querySelector('#new-2').click(); await sleep(20); tool('copy'); await sleep(250); console.log('play copy ok:', w.__clip() === w.SE.toStr(S().game.puzzle));
  // cand sprint skip -> review
  d.querySelector('#seg-drills').click(); d.querySelector('#sp-cand').click(); await sleep(30); tool('skip'); await sleep(10); tool('end'); await sleep(20);
  console.log('cand finish:', M().slice(0, 140)); const rb2 = [...d.querySelectorAll('#msg button')].find(b => /Review/.test(b.textContent)); rb2 && rb2.click(); await sleep(20);
  console.log('cand review:', d.querySelector('#what').textContent, M().slice(0, 120)); tool('show'); await sleep(10); console.log('cand answer pl marks', d.querySelectorAll('.notes span.pl').length);
  console.log('ERRORS', errs); process.exit(0);
})();
