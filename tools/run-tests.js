// Runs every UI test in this folder under jsdom and fails if any reports a page error or crashes.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const tests = fs.readdirSync(__dirname).filter(f => /^test-.*\.js$/.test(f)).sort();
let failed = 0;
for (const t of tests) {
  let out = '';
  try { out = execFileSync(process.execPath, [path.join(__dirname, t)], { encoding: 'utf8', timeout: 180000, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
  const ok = /ERRORS (0 )?\[\]/.test(out) && !/TEST CRASH/.test(out);
  console.log(`${ok ? 'pass' : 'FAIL'}  ${t}`);
  if (!ok) { failed++; console.log(out.split('\n').slice(-12).join('\n')); }
}
console.log(failed ? `\n${failed} of ${tests.length} failed` : `\nAll ${tests.length} passed`);
process.exit(failed ? 1 : 0);
