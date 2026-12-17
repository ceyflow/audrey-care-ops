// Every page must draw (no crash) when records are almost empty: only an id, no name / phone / date / status. A record like that must never blank a whole page.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  for (const [w, h, name, nulls] of [[1280, 900, 'desktop', false], [390, 844, 'phone', false], [1280, 900, 'desktop nulls', true], [390, 844, 'phone nulls', true]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, isMobile: w < 500, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon|kvGet|Supabase/i.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
    await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
    const pages = await pg.evaluate((nulls) => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true; window.saveQuietly = async () => true;
      const NUL = ['name','customer','phone','date','status','product','notes','title','email','address','staffName','type','at','priority','courierService'];
      const sparse = n => Array.from({ length: n }, (_, i) => { const o = { id: 'S' + i }; if (nulls) NUL.forEach(k => { o[k] = null; }); return o; });
      state.userRoles = [{ name: 'Admin', status: 'Active', pages: ROLE_PAGES.Admin, permissions: {} }];
      state.session = { name: 'Vihanga', role: 'Admin', staffName: 'Vihanga' }; state.loaded = true; state._navReplace = true;
      ['orders','customers','suppliers','complaints','staff','inventoryItems','boxCounts','tempAttendance','attendanceAbsences','attendanceEditRequests','rndProjects','rndChemists','rndAttendance','blendBatches','blendArchive','recipes','costingProducts','personalNotes','smsCampaigns','outstandingRecipients','gmpLogEntries','amenityCounts','colorSheets','loginHistory','voiceAnnouncements','stickerStock'].forEach(k => { state[k] = sparse(4); });
      state.orders = sparse(4).map((o, i) => ({ ...o, stage: i % 4 }));
      state.rndProjects = sparse(4).map((o, i) => ({ ...o, stage: 0 }));
      state.blendBatches = sparse(3).map(o => ({ ...o, stage: 0 }));
      try { snapshotBaseline('orders'); } catch (e) {}
      return Object.keys(PAGE_META).filter(p => ROLE_PAGES.Admin.includes(p));
    }, nulls);
    for (const p of pages) {
      const before = errs.length;
      await pg.evaluate(p => { try { state.modal = null; state.page = p; render(); } catch (e) { window.__e = (window.__e || []).concat(p + ': ' + e.message); } }, p);
      await pg.waitForTimeout(120);
      if (errs.length > before) errs.splice(before, 0, '[page ' + p + ']');
    }
    // detail windows of the same near-empty records
    const modals = ['order:S0', 'customer:S0', 'complaint:S0', 'complaintview:S0', 'supplier:S0', 'item:S0', 'staff:S0', 'blend:S0', 'rnd:S0', 'boxcount', 'gsearch', 'editattendance:2026-12-01', 'attabsent'];
    for (const m of modals) {
      const before = errs.length;
      await pg.evaluate(m => { try { state.page = ({ order: 'orders', customer: 'customers', complaint: 'complaints', complaintview: 'complaints', supplier: 'suppliers', item: 'itemlist', staff: 'staff', blend: 'blendingdept', rnd: 'rnd', recipe: 'recipelibrary' })[m.split(':')[0]] || 'dashboard'; state.modal = m; render(); } catch (e) { window.__e = (window.__e || []).concat('modal ' + m + ': ' + e.message); } finally { try { state.modal = null; } catch (e) {} } }, m);
      await pg.waitForTimeout(100);
      if (errs.length > before) errs.splice(before, 0, '[modal ' + m + ']');
    }
    const caught = await pg.evaluate(() => window.__e || []);
    check(name + ': ' + pages.length + ' pages and windows draw with almost-empty records, no crash', errs.length === 0 && caught.length === 0, errs.concat(caught).slice(0, 8));
    await ctx.close();
  }
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
