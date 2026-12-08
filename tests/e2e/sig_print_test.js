// Printed GMP cleaning report: signatures must be readable (owner, 2026-12-08: "signature is too much tiny, need to show visibly that who signed").
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const ext = path.extname(f); r.writeHead(200, { 'content-type': ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.json' ? 'application/json' : ext === '.css' ? 'text/css' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
  await pg.evaluate(() => {
    window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true; window.__printed = 0; window.print = () => { window.__printed++; };
    state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'gmp'], permissions: {} }]; state.session = { name: 'Vihanga', role: 'Admin', staffName: 'Vihanga' }; state.loaded = true; state._navReplace = true;
    // a realistic signature picture: 360 x 150 canvas with a scribble
    const sig = n => { const c = document.createElement('canvas'); c.width = 360; c.height = 150; const x = c.getContext('2d'); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = '#1a1a1a'; x.beginPath(); x.moveTo(30, 100); for (let i = 0; i < 9; i++) { x.bezierCurveTo(60 + i * 30, 20 + (i % 3) * 30, 90 + i * 30, 140 - (i % 2) * 60, 70 + i * 32 + n, 70); } x.stroke(); return c.toDataURL('image/png'); };
    const mkTasks = n => Array.from({ length: n }, (_, i) => ({ code: String(i + 1).padStart(2, '0'), label: 'Task number ' + (i + 1) + ' with a normal length description', freq: 'Daily' }));
    state.gmpChecklistSheets = [8, 10, 12].map(n => ({ id: 'GSHEET-' + n, name: 'Sheet ' + n + ' tasks', area: 'Area', responsibility: 'Staff', accountability: 'Manager', tasks: mkTasks(n) }));
    state.gmpChecklistEntries = [];
    gmpAllChecklistDefs().forEach((d, idx) => {
      const cells = {}; d.tasks.forEach(t => { for (let day = 1; day <= 31; day++) cells[t.code + '_' + day] = 'OK'; });
      const e = { id: 'E' + idx, checklistId: d.id, year: 2026, month: 12, cells, updatedAt: '' };
      gmpChecklistExtraRows(d).forEach(r => { e[r.key] = {}; for (let day = 1; day <= 31; day++) { e[r.key][day] = r.type === 'signature' ? { name: ['Rumesh', 'Vihanga', 'Nelum'][day % 3], dataUrl: sig(day), signedAt: '' } : ['Indika', 'Daham', 'Chamalka'][day % 3]; } });
      state.gmpChecklistEntries.push(e);
    });
    state.page = 'gmp'; state.filters.docsTab = 'gmp'; state.filters.gmpSection = 'cleaning'; state.filters.gmpChecklistView = 'grid'; state.filters.gmpChecklistId = GMP_CHECKLIST_DEFS[0].id; state.filters.gmpChecklistPeriod = '2026-12'; render();
  });
  await pg.waitForSelector('#btn-checklist-print-all');
  await pg.click('#btn-checklist-print-all'); await pg.waitForTimeout(800);
  await pg.emulateMedia({ media: 'print' });
  const info = await pg.evaluate(() => {
    const secs = [...document.querySelectorAll('#print-area .gmp-rep')]; const mm = px => px / 3.7795;
    const first = secs[0]; const sigCells = [...first.querySelectorAll('.gmp-sig')]; const c = sigCells[0]; const img = c.querySelector('img'), r = img.getBoundingClientRect(), cr = c.getBoundingClientRect(), nm = c.querySelector('span span');
    return { sheets: secs.length, sigCells: sigCells.length, imgH: Math.round(mm(r.height) * 10) / 10, imgW: Math.round(mm(r.width) * 10) / 10, cellW: Math.round(mm(cr.width) * 10) / 10, cellH: Math.round(mm(cr.height) * 10) / 10, inside: r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1, name: nm && nm.textContent, nameShown: !!nm && nm.getBoundingClientRect().height > 10 };
  });
  check('each checklist has a signature in every day column (31)', info.sigCells === 31, info.sigCells);
  check('signature picture is at least 14 mm long (it was about 7 mm wide) and fits inside its cell', info.imgH >= 14 && info.inside, info);
  check("the signer's name is printed under the signature", !!info.name && info.nameShown, info);
  const pdf = await pg.pdf({ preferCSSPageSize: true, printBackground: true }); fs.writeFileSync('sig_print.pdf', pdf);
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const defs = await pg.evaluate(() => gmpAllChecklistDefs().length);
  check('every checklist (incl. sheets with 8, 10 and 12 tasks) is exactly ONE landscape page', pages === defs, [pages, defs]);
  await pg.setViewportSize({ width: 1123, height: 794 }); await pg.waitForTimeout(300);
  await (await pg.$('#print-area .gmp-rep')).screenshot({ path: 'sig_print_lab.png' });
  const sec = await pg.$$('#print-area .gmp-rep'); await sec[sec.length - 1].screenshot({ path: 'sig_print_12.png' });
  check('no page errors', errs.length === 0, errs);
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); server.close();
})();
