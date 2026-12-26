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
const segs = () => [...d.querySelectorAll('.seg button')].map(b => b.textContent).join(',');
const tools = () => [...d.querySelectorAll('#tools button')].map(b => b.id.replace('tool-', '') + ':' + b.textContent).join(', ');
const acts = () => [...d.querySelectorAll('#msg button')].map(b => b.textContent).join(' | ');
async function doLesson(t, right = true) {
  // stage 0 -> 1 -> 2
  tool('next'); await sleep(5); tool('next'); await sleep(5);
  const A = w.__A ? w.__A() : null;
  console.log(` ${t} stage2:`, M().slice(0, 70), '| tools', tools());
  // find the answer through the engine on the board as shown
  const s = w.SE.makeState(board()); const cs = [...d.querySelectorAll('.cell')];
  cs.forEach((c, i) => { const sp = [...c.querySelectorAll('.notes span')]; if (!board()[i] && sp.length) { let m = 0; sp.forEach((x, j) => { if (x.textContent) m |= 1 << j; }); s.c[i] = m; } });
  const inst = w.SE.allSteps(w.SE.cloneState(s), t, 5)[0];
  if (!inst) { console.log('  no instance found; revealing'); tool('show'); await sleep(5); return; }
  if (!right) { tool('show'); await sleep(5); return; }
  if (inst.place && inst.place.length) { const [i, g] = inst.place[0]; tap(i); pad(g); }
  else { for (const [i, g] of inst.elim) { tap(i); pad(g); } tool('check'); }
  await sleep(10);
}
async function playHunt(t) {
  for (let k = 0; k < 10; k++) {
    if (!d.querySelector('#tool-submit')) break;
    const s = w.SE.makeState(board()); const inst = w.SE.allSteps(w.SE.cloneState(s), t, 3)[0];
    if (inst) { const [i, g] = inst.place[0]; tap(i); pad(g); } await sleep(5);
    const b = d.querySelector('#tool-submit'); if (b && /Next/.test(b.textContent)) b.click(); await sleep(5);
  }
  await sleep(300);
  console.log(t + ' hunt end:', M().slice(0, 170));
  console.log('  acts:', acts(), '| tools', tools(), '| pane', (d.querySelector('#pane .mission') || {textContent:'no path pane'}).textContent.replace(/\s+/g,' ').slice(0,60));
}
(async () => {
  await sleep(300);
  console.log('tabs:', segs());
  d.querySelector('#seg-path').click(); await sleep(10);
  console.log('path hero:', d.querySelector('#pane .mission').textContent.replace(/\s+/g, ' ').slice(0, 120));
  console.log('tech buttons', d.querySelectorAll('#pane [data-act=psel]').length, '| steps', [...d.querySelectorAll('#pane .blocks li')].map(l => l.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)).join(' / '));
  // the user's flow: Full house lesson via path next
  d.querySelector('#path-next').click(); await sleep(20);
  console.log('lesson open:', d.querySelector('#what').textContent, '| tab pane shows path:', !!d.querySelector('#pane .mission'), '| seg pressed', d.querySelector('.seg [aria-pressed=true]').id);
  await doLesson('Full house'); await sleep(400);
  console.log('after lesson:', M().slice(0, 120));
  console.log('  acts:', acts(), '| tools', tools());
  console.log('  saved path:', JSON.stringify(S().path));
  console.log('  log p:', JSON.stringify(Object.values(S().log)[0].p));
  console.log('  pane now:', d.querySelector('#pane .mission').textContent.replace(/\s+/g, ' ').slice(0, 90));
  // Next lesson button
  [...d.querySelectorAll('#msg button')][0].click(); await sleep(20);
  console.log('next ->', d.querySelector('#what').textContent, d.querySelector('#tag').textContent);
  await playHunt('Full house');
  [...d.querySelectorAll('#msg button')][0].click(); await sleep(20);
  console.log('next after FH hunt ->', d.querySelector('#what').textContent, d.querySelector('#tag').textContent);
  await doLesson('Hidden single'); await sleep(50);
  console.log('after HS lesson acts:', acts());
  [...d.querySelectorAll('#msg button')][0].click(); await sleep(20);
  console.log('hunt ->', d.querySelector('#what').textContent);
  await playHunt('Hidden single');
  console.log('  HS path:', JSON.stringify(S().path['Hidden single']));
  // Retake: Review the Full house lesson from path; should stay complete
  d.querySelector('#seg-path').click(); await sleep(5);
  d.querySelector('#pane [data-act=psel][data-t="Full house"]').click(); await sleep(5);
  console.log('FH card:', [...d.querySelectorAll('#pane .blocks li')].map(l => l.textContent.replace(/\s+/g, ' ').trim()).join(' / '), '| badge', !!d.querySelector('#pane .pbadge'));
  d.querySelector('#pgo-l').click(); await sleep(10); await doLesson('Full house', false); await sleep(50);
  console.log('retake end:', M().slice(0, 60), '| acts', acts(), '| p logs', Object.values(S().log)[0].p.length);
  // Drill path: Pointing drill pass
  d.querySelector('#seg-path').click(); await sleep(5);
  d.querySelector('#pane [data-act=psel][data-t="Pointing"]').click(); await sleep(5);
  d.querySelector('#pgo-d').click(); await sleep(20);
  console.log('drill open:', d.querySelector('#what').textContent, '| pane path', !!d.querySelector('#pane .mission'));
  for (let k = 0; k < 14; k++) {
    if (d.querySelector('#tool-again')) break;
    tool('show'); await sleep(5); // shows answer; count wrong
    const b = d.querySelector('#tool-submit'); if (b) b.click(); await sleep(5);
  }
  await sleep(300);
  console.log('drill fail end:', M().slice(0, 160), '| acts', acts(), '| tools', tools());
  // learn page
  w.location.hash = '#learn'; await sleep(50);
  const lp = d.querySelector('#learn, [data-view=learn], .view.learn') || d.body;
  console.log('learn next:', (d.querySelector('#learn-next') || {}).textContent, '| complete badges', d.querySelectorAll('.tcard.tdone').length, '| FH btn', [...d.querySelectorAll('[data-ex="Full house"]')].map(b => b.textContent).join());
  // meta sync carries path
  console.log('ERRORS', errs.length, errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.log('TEST CRASH', e.stack); console.log('ERRORS', errs); process.exit(1); });
