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
const tap = i => d.querySelectorAll('.cell')[i].dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true }));
const pad = n => d.querySelector('#pad-' + n).click();
(async () => {
  await sleep(400);
  const G = JSON.parse(w.localStorage.getItem('sdojo.v1')).game;
  const fxSeen = new Set(); const mo = new w.MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.className && /fx/.test(n.className)) fxSeen.add(n.className + ': ' + n.textContent); });
  mo.observe(d.querySelector('#boardbox'), { childList: true });
  const empt = G.puzzle.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  tap(empt[0]); pad(G.sol[empt[0]] % 9 + 1); await sleep(10);
  console.log('wrong -> shake class', d.querySelector('#boardbox').className);
  pad(G.sol[empt[0]]); 
  for (const i of empt.slice(1)) { tap(i); pad(G.sol[i]); await sleep(2); }
  await sleep(700);
  console.log('fx seen:', [...fxSeen].slice(0, 12).join(' | '), '... total', fxSeen.size);
  const o = d.querySelector('#ovl'); console.log('win overlay:', !o.hidden, o.textContent.replace(/\s+/g, ' ').slice(0, 160), '| stars on', o.querySelectorAll('.stars i.on').length);
  d.querySelector('#ov-x').click(); await sleep(50); console.log('after Next puzzle: overlay hidden', o.hidden, '| what', d.querySelector('#what').textContent);
  // sprint floats
  d.querySelector('#seg-drills').click(); d.querySelector('#sp-single').click(); await sleep(30);
  for (let n = 0; n < 3; n++) { const g = [...d.querySelectorAll('.cell')].map(c => /^\d$/.test(c.textContent) ? +c.textContent : 0); const st = w.SE.nextStep(w.SE.makeState(g), { only: ['Full house', 'Hidden single', 'Naked single'] }); const [i, dg] = st.place[0]; tap(i); pad(dg); await sleep(700); }
  console.log('sprint fx:', [...fxSeen].filter(x => /fxt/.test(x)).slice(-3).join(' | '));
  console.log('ERRORS', errs); process.exit(0);
})();
