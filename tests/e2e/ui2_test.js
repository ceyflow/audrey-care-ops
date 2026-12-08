const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
const OUT = '/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/ui2';
fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
let pass = 0, fail = 0;
const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
const ADMIN_PAGES = ['dashboard', 'orders', 'customercare', 'orderinquiry', 'blendingdept', 'blending', 'recipes', 'costing', 'customers', 'suppliers', 'complaints', 'gmp', 'rnd', 'staff', 'chat', 'bulksms', 'ratings', 'settings', 'recipelibrary', 'ongoingorders', 'itemlist', 'deliveryruns', 'attendance'];
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 1280, h: 900, dsf: 1 }, { n: 'phone', w: 390, h: 844, dsf: 2 }]) {
    console.log('\n=== ' + vp.n + ' ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dsf });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await page.route('**/*.supabase.co/**', r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    });
    await page.goto(`http://localhost:${port}/index.html`);
    await page.waitForSelector('#app *');
    await page.waitForTimeout(700);
    await page.evaluate((pages) => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {};
      window.__saved = []; window.save = async k => { window.__saved.push(k); return true; };
      state.userRoles = [{ name: 'Admin', status: 'Active', pages, permissions: {} }];
      state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state._navReplace = true;
      state.navOrder = {}; state.navLabels = { orders: 'Packing Department' };
      const px = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#4a7"/></svg>');
      state.staff = [
        { id: 'S1', name: 'Nimal Perera', title: 'Packing lead', category: 'packing', photo: px },
        { id: 'S2', name: 'Kamala Silva', title: '', category: 'packing' },
        { id: 'S3', name: 'Ruwan Fernando', title: 'Blending operator', category: 'blending' },
        { id: 'S4', name: 'Sandun Jayasuriya', title: 'Driver', category: 'zzz-unknown' },
      ];
      state.filters.staffTab = 'team'; state.page = 'staff'; render();
    }, ADMIN_PAGES);
    await page.waitForTimeout(600);
    // ---- Team Members
    const t = await page.evaluate(() => ({ cards: document.querySelectorAll('.tm-card').length, stats: [...document.querySelectorAll('.tm-stat b')].map(b => b.textContent), secs: [...document.querySelectorAll('.tm-sec-h h3')].map(h => h.textContent), edit: document.querySelectorAll('[data-edit-staff]').length, rm: document.querySelectorAll('[data-remove-staff]').length, photos: document.querySelectorAll('.staff-photo-input').length, rmPhoto: document.querySelectorAll('[data-remove-staff-photo]').length, hscroll: document.documentElement.scrollWidth > innerWidth + 1 }));
    check('Team Members: a card per person, the numbers on top, every action present', t.cards === 4 && t.stats[0] === '4' && t.edit === 4 && t.rm === 4 && t.photos === 4 && t.rmPhoto === 1 && !t.hscroll, t);
    await page.screenshot({ path: `${OUT}/team-${vp.n}.png` });
    await page.fill('#tm-search', 'blend');
    const f1 = await page.evaluate(() => ({ visible: [...document.querySelectorAll('.tm-card')].filter(c => c.style.display !== 'none').map(c => c.querySelector('.tm-name').textContent), secsShown: [...document.querySelectorAll('[data-tm-sec]')].filter(c => c.style.display !== 'none').length }));
    check('search "blend" shows only Ruwan and hides the empty categories', f1.visible.join() === 'Ruwan Fernando' && f1.secsShown === 1, f1);
    await page.fill('#tm-search', 'zzzz');
    check('no match shows a message', await page.evaluate(() => document.getElementById('tm-nomatch').style.display !== 'none'));
    await page.fill('#tm-search', 'kamala');
    check('search by name', await page.evaluate(() => [...document.querySelectorAll('.tm-card')].filter(c => c.style.display !== 'none').length === 1));
    await page.evaluate(() => { render(); }); await page.waitForTimeout(300);
    check('a redraw keeps the typed search and its filter', await page.evaluate(() => document.getElementById('tm-search').value === 'kamala' && [...document.querySelectorAll('.tm-card')].filter(c => c.style.display !== 'none').length === 1));
    await page.fill('#tm-search', '');
    await page.click('[data-edit-staff="S3"]'); await page.waitForTimeout(400);
    check('Edit opens the staff window', await page.evaluate(() => state.modal === 'staff:S3'));
    await page.evaluate(() => closeModal());
    await page.click('[data-remove-staff-photo="S1"]'); await page.waitForTimeout(300);
    check('the little × on a photo removes the photo', await page.evaluate(() => !state.staff[0].photo && window.__saved.includes('staff')));

    // ---- Sidebar order
    await page.evaluate(() => { state.page = 'settings'; state.filters.staffTab = null; state._settingsOpenPanel = 'settings-sidebar-order'; render(); });
    await page.waitForSelector('.so-group');
    await page.waitForTimeout(500);
    const so = await page.evaluate(() => ({ groups: [...document.querySelectorAll('.so-group-h h4')].map(h => h.textContent), rows: document.querySelectorAll('.so-row').length, pv: [...document.querySelectorAll('.so-pv-t')].map(x => x.textContent), renamed: [...document.querySelectorAll('.so-ren-pill')].length, hscroll: document.documentElement.scrollWidth > innerWidth + 1 }));
    check('Sidebar order: group cards, a row per page, the preview lists the whole menu in order', so.groups.join() === 'Overview,Sales,Operations,R&D,Documents,Team,Other' && so.rows >= 10 && so.pv[0] === 'Dashboard' && so.pv.includes('Documents') && so.renamed === 1 && !so.hscroll, so);
    await page.screenshot({ path: `${OUT}/sidebar-order-${vp.n}.png` });
    // drag: move "Customers" above "Customer Care" in Sales (customers is the 3rd), via real HTML5 drag
    const before = await page.evaluate(() => [...document.querySelectorAll('.so-list[data-nav-group="Sales"] > .nav-order-row:not(.nav-order-child)')].map(r => r.dataset.navItem));
    if (vp.n === 'desktop') {
      await page.dragAndDrop('.so-row[data-nav-item="customers"]', '.so-row[data-nav-item="orders"]', { targetPosition: { x: 80, y: 4 } });
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => ({ order: [...document.querySelectorAll('.so-list[data-nav-group="Sales"] > .nav-order-row:not(.nav-order-child)')].map(r => r.dataset.navItem), pv: [...document.querySelectorAll('.so-pv-t')].map(x => x.textContent) }));
      check('dragging moves the row and the preview follows at once', after.order[0] === 'customers' && after.pv.indexOf('Customers') < after.pv.indexOf('Packing Department'), { before, after: after.order, pv: after.pv.slice(0, 4) });
      // a menu with sub-pages: its small rows travel with it
      const kids = await page.evaluate(() => { const l = document.querySelector('.so-list[data-nav-group="Operations"]'); return [...l.children].map(r => (r.classList.contains('nav-order-child') ? '  ' : '') + r.dataset.navItem); });
      await page.evaluate(() => { const list = document.querySelector('.so-list[data-nav-group="Operations"]'); const row = list.querySelector('[data-nav-item="blendingdept"]');
        row.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() }));
        const t = list.querySelector('[data-nav-item="ordersprocess"]').getBoundingClientRect();
        list.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, clientX: t.left + 50, clientY: t.top + 4, dataTransfer: new DataTransfer() }));
        row.dispatchEvent(new DragEvent('dragend', { bubbles: true })); });
      await page.waitForTimeout(300);
      const kids2 = await page.evaluate(() => { const l = document.querySelector('.so-list[data-nav-group="Operations"]'); return [...l.children].map(r => (r.classList.contains('nav-order-child') ? '  ' : '') + r.dataset.navItem); });
      const bi = kids2.indexOf('blendingdept');
      check('moving Blending Department takes its 4 sub-pages with it', bi >= 0 && kids2.slice(bi + 1, bi + 5).every(k => k.startsWith('  ')) && kids2.length === kids.length && bi !== kids.indexOf('blendingdept'), { kids, kids2 });
    }
    await page.evaluate(() => { window.__saved = []; });
    await page.click('#btn-save-nav-order'); await page.waitForTimeout(300);
    check('Save order stores the order of every group and nothing else changed', await page.evaluate(() => window.__saved.includes('navOrder') && state.navOrder.Sales && state.navOrder.Sales.length === 4 && state.navOrder.Operations && !state.navOrder.Operations.some(x => ['costing', 'recipes'].includes(x))));
    await page.click('[data-rename-nav-item="suppliers"]'); await page.waitForTimeout(300);
    check('the pencil still opens the rename window', await page.evaluate(() => /Rename this sidebar item/.test(document.getElementById('app').innerText)));
    await page.evaluate(() => closeModal());
    await page.click('#btn-reset-nav-order'); await page.waitForSelector('#btn-confirm-action'); await page.click('#btn-confirm-action'); await page.waitForTimeout(400);
    check('Reset to the default order clears the saved order', await page.evaluate(() => JSON.stringify(state.navOrder) === '{}'));
    check('no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
