#!/usr/bin/env node
// Runs every browser test in tests/e2e (each one starts its own tiny web server, opens index.html in headless Chromium with Supabase STUBBED, and prints
// "N passed, M failed"). Usage:   node tests/run-all.js            (all)     node tests/run-all.js documents   (only files whose name contains "documents")
// Needs Playwright (`require('playwright')` must work). Tests never touch the live database: every request to *.supabase.co is answered by the test itself.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const dir = path.join(__dirname, 'e2e');
const filter = process.argv[2] || '';
const files = fs.readdirSync(dir).filter(f => f.endsWith('_test.js') && f.includes(filter)).sort();
const SKIP = new Set(fs.existsSync(path.join(__dirname, 'known-failing.txt')) ? fs.readFileSync(path.join(__dirname, 'known-failing.txt'), 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean) : []);
const CONC = Math.max(1, Math.min(6, Number(process.env.CONC) || 3)), TIMEOUT = (Number(process.env.TEST_TIMEOUT_S) || 240) * 1000;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'audrey-tests-'));   // tests write screenshots / pdfs into their cwd: keep them out of the repo
const results = []; let next = 0;
function runOne(f) {
  return new Promise(res => {
    const t0 = Date.now(); let out = '';
    const p = spawn(process.execPath, [path.join(dir, f)], { cwd: work });
    const timer = setTimeout(() => { out += '\nTIMEOUT'; p.kill('SIGKILL'); }, TIMEOUT);
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', code => {
      clearTimeout(timer);
      const m = out.match(/(\d+) passed, (\d+) failed/g), last = m ? m[m.length - 1].match(/(\d+) passed, (\d+) failed/) : null;
      let passed = last ? +last[1] : 0, failed = last ? +last[2] : -1;
      if (!last && code === 0 && /^PASS/m.test(out) && !/^FAIL/m.test(out)) { passed = (out.match(/^PASS/gm) || []).length; failed = 0; }   // a few older tests print PASS lines without the summary
      const failLines = out.split('\n').filter(l => /^FAIL /.test(l)).slice(0, 4);
      res({ f, passed, failed, ok: failed === 0, crashed: failed < 0, secs: Math.round((Date.now() - t0) / 1000), failLines, tail: last ? '' : out.trim().split('\n').slice(-6).join('\n'), skipped: SKIP.has(f) });
    });
  });
}
async function worker() { while (next < files.length) { const f = files[next++]; const r = await runOne(f); results.push(r); console.log((r.ok ? 'ok     ' : r.skipped ? 'KNOWN  ' : 'FAILED ') + f.padEnd(28) + (r.crashed ? 'crashed / no summary' : r.passed + ' passed, ' + r.failed + ' failed') + '  (' + r.secs + 's)'); } }
(async () => {
  console.log('Running ' + files.length + ' test file(s), ' + CONC + ' at a time ...\n');
  await Promise.all(Array.from({ length: CONC }, worker));
  const bad = results.filter(r => !r.ok && !r.skipped), known = results.filter(r => !r.ok && r.skipped);
  const checks = results.reduce((n, r) => n + r.passed, 0);
  console.log('\n' + results.length + ' files, ' + checks + ' checks passed, ' + bad.length + ' file(s) failing' + (known.length ? ', ' + known.length + ' known failing (tests/known-failing.txt)' : ''));
  bad.forEach(r => { console.log('\n--- ' + r.f); r.failLines.forEach(l => console.log('  ' + l.slice(0, 220))); if (r.tail) console.log(r.tail); });
  try { fs.rmSync(work, { recursive: true, force: true }); } catch (e) {}
  process.exit(bad.length ? 1 : 0);
})();
