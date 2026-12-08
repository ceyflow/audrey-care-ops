// Documents banner tabs: many sheets overflow sideways; on a PC the wheel and the arrows must move them and the open tab must be in view.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const ext = path.extname(f); r.writeHead(200, { 'content-type': ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.json' ? 'application/json' : ext === '.css' ? 'text/css' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  for (const vp of [{ n: 'desk', w: 1100, h: 800 }, { n: 'phone', w: 390, h: 844 }]) {
    console.log('\n=== ' + vp.n);
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
    await pg.evaluate(() => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true;
      state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'gmp'], permissions: {} }]; state.session = { name: 'V', role: 'Admin', staffName: 'V' }; state.loaded = true; state._navReplace = true;
      state.gmpChecklistSheets = ['Production Floor Cleaning', 'Wash Room Cleaning', 'Boiler Room Cleaning', 'Dispatch Bay Cleaning'].map((n, i) => ({ id: 'GS' + i, name: n, area: 'A', responsibility: 'R', accountability: 'C', tasks: [{ code: '01', label: 'Task', freq: 'Daily' }] }));
      state.gmpChecklistEntries = []; state.page = 'gmp'; state.filters.docsTab = 'gmp'; state.filters.gmpSection = 'cleaning'; state.filters.gmpChecklistView = 'grid'; state.filters.gmpChecklistId = GMP_CHECKLIST_DEFS[0].id; render();
    });
    await pg.waitForTimeout(1500);
    const q = f => pg.evaluate(f);
    const ov = await q(() => { const t = document.querySelector('.gh-tabs'); return { over: t.scrollWidth > t.clientWidth, left: t.scrollLeft, r: document.querySelector('.gh-tabs-wrap').classList.contains('ov-r') }; });
    check(vp.n + ': there are more tabs than fit', ov.over, ov);
    if (vp.n === 'desk') {
      check('desk: a right arrow shows because tabs are hidden on the right', ov.r && await q(() => getComputedStyle(document.querySelector('.gh-tabarrow.r')).display !== 'none'));
      const box = await (await pg.$('.gh-tabs')).boundingBox();
      await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await pg.mouse.wheel(0, 300); await pg.waitForTimeout(300);
      const w1 = await q(() => document.querySelector('.gh-tabs').scrollLeft);
      check('desk: the mouse wheel over the tabs scrolls them sideways', w1 > 100, w1);
      await pg.evaluate(() => { document.querySelector('.gh-tabs').scrollLeft = 0; }); await pg.waitForTimeout(200);
      await pg.click('.gh-tabarrow.r'); await pg.waitForTimeout(600);
      check('desk: the right arrow scrolls them', await q(() => document.querySelector('.gh-tabs').scrollLeft > 100));
      check('desk: a left arrow now shows', await q(() => document.querySelector('.gh-tabs-wrap').classList.contains('ov-l')));
      await pg.click('.gh-tabarrow.l'); await pg.waitForTimeout(700);
      // choose the LAST sheet: after the redraw it must be visible
      await pg.evaluate(() => { state.filters.gmpChecklistId = 'GS3'; render(); }); await pg.waitForTimeout(1200);
      const vis = await q(() => { const t = document.querySelector('.gh-tabs'), on = t.querySelector('.gh-tab.on'), a = t.getBoundingClientRect(), r = on.getBoundingClientRect(); return { name: on.innerText, inView: r.left >= a.left - 1 && r.right <= a.right + 1 }; });
      check('desk: the open (last) sheet is scrolled into view after a redraw', /Dispatch/.test(vis.name) && vis.inView, vis);
      await pg.click('.gh-tab:has-text("Boiler Room")'); await pg.waitForTimeout(300);
      check('desk: clicking a tab still opens that sheet', await q(() => state.filters.gmpChecklistId === 'GS2'));
    } else {
      check('phone: no arrows (touch scrolling instead)', await q(() => getComputedStyle(document.querySelector('.gh-tabarrow.r')).display === 'none'));
      check('phone: no sideways page scroll', await q(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    check(vp.n + ': no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); server.close();
})();
