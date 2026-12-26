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
const tools = () => [...d.querySelectorAll('#tools button')].map(b => b.id.replace('tool-', '') + ':' + b.textContent).join(', ');
const acts = () => [...d.querySelectorAll('#msg button')].map(b => b.textContent).join(' | ');
function shown() { const s = w.SE.makeState(board()); const cs = [...d.querySelectorAll('.cell')]; cs.forEach((c, i) => { const sp = [...c.querySelectorAll('.notes span')]; if (!board()[i] && sp.length) { let m = 0; sp.forEach((x, j) => { if (x.textContent) m |= 1 << j; }); s.c[i] = m; } }); return s; }
(async () => {
  await sleep(300);
  for (const t of ['Pointing', 'X-Wing']) {
    d.querySelector('#seg-path').click(); await sleep(5);
    d.querySelector(`#pane [data-act=psel][data-t="${t}"]`).click(); await sleep(5);
    d.querySelector('#pgo-d').click(); await sleep(20);
    let miss = 0;
    for (let k = 0; k < 14; k++) {
      if (!d.querySelector('#tool-submit')) break;
      const inst = w.SE.allSteps(w.SE.cloneState(shown()), t, 3)[0];
      if (inst) { for (const [i, g] of inst.elim) { tap(i); pad(g); } } else miss++;
      tool('submit'); await sleep(5); const b = d.querySelector('#tool-submit'); if (b && /Next/.test(b.textContent)) b.click(); await sleep(5);
    }
    await sleep(300);
    console.log(t, 'drill end:', M().slice(0, 140), '| miss', miss);
    console.log('  acts:', acts(), '| tools', tools());
    console.log('  path:', JSON.stringify(S().path[t]));
  }
  // meta doc content
  console.log('ERRORS', errs.length, errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.log('TEST CRASH', e.stack); console.log('ERRORS', errs); process.exit(1); });
