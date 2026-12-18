// Admin Attendance -> Records -> Staff lists people with NO attendance record too, so they can be opened to mark days absent.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  for (const [w, h, name] of [[1280, 900, 'desktop'], [390, 844, 'phone']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, isMobile: w < 500, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
    await pg.evaluate(() => { window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true;
      state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'attendance'], permissions: {} }];
      state.session = { name: 'Vihanga', role: 'Admin', staffName: 'Vihanga' }; state.loaded = true; state._navReplace = true;
      state.staff = [{ id: 'S1', name: 'Umandi' }, { id: 'S2', name: 'Chamalka' }, { id: 'S3', name: 'Sahansi' }];
      state.tempAttendance = [{ id: 'A1', staffName: 'Umandi', date: todayStr(), type: 'in', at: new Date().toISOString() }];
      state.attendanceAbsences = []; state.attendanceEditRequests = []; state._attRecordsOpen = true; state._attRecordsStaff = null; state.page = 'attendance'; render(); });
    await pg.waitForTimeout(300);
    let rows = await pg.evaluate(() => [...document.querySelectorAll('[data-att-staff-row]')].map(e => e.dataset.attStaffRow));
    if (!rows.length) { await pg.evaluate(() => { const t = document.querySelector('[data-attendance-tab="records"],[data-att-tab="records"]'); if (t) t.click(); }); await pg.waitForTimeout(300); rows = await pg.evaluate(() => [...document.querySelectorAll('[data-att-staff-row]')].map(e => e.dataset.attStaffRow)); }
    check(name + ': a person with a record is listed', rows.includes('Umandi'), rows);
    check(name + ': people with no record (Chamalka, Sahansi) are listed too', rows.includes('Chamalka') && rows.includes('Sahansi'), rows);
    check(name + ': nobody is listed twice', new Set(rows).size === rows.length);
    await pg.locator('[data-att-staff-row="Chamalka"]').first().click(); await pg.waitForTimeout(300);
    check(name + ': opening one with no record shows their sheet with Mark absent', await pg.evaluate(() => /Chamalka/.test(document.body.innerText) && !!document.querySelector('[data-att-mark-absent="Chamalka"]')));
    check(name + ': no errors', errs.length === 0, errs.slice(0, 3));
    await ctx.close();
  }
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
