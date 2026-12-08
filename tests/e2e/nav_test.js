const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
const OUT = '/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/nav';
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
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
  const login = (role, pages) => page.evaluate(([role, pages]) => {
    window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.save = async () => true;
    state.userRoles = [{ name: role, status: 'Active', pages, permissions: {} }];
    state.session = { name: role, role, staffName: role }; state.loaded = true; state._navReplace = true;
    state.navOrder = {}; state.navLabels = { orders: 'Packing Department', costing: 'Costing & recipes' };
    state.filters.gmpSection = null; state.filters.docsTab = null; state.filters.staffTab = null;
    state.page = 'dashboard'; render();
  }, [role, pages]);
  const labels = () => page.evaluate(() => [...document.querySelectorAll('.nav-item .nav-label')].map(e => e.textContent.trim()));

  // ---- Admin
  await login('Admin', ADMIN_PAGES);
  await page.waitForTimeout(600);
  const order = await labels();
  check('sidebar order (new)', order.join(' | ') === 'Dashboard | Packing Department | Customer Care | Customers | Bulk SMS | Blending Department | Suppliers | Item List | Delivery runs | R&D | Documents | Staff | Chat | Settings', order);
  check('no separate Attendance row for a role that has Staff; no "GMP checklists" any more', !order.includes('Attendance') && !order.includes('GMP checklists'));
  await page.screenshot({ path: `${OUT}/sidebar.png` });

  // Staff hub
  await page.click('[data-nav="staff"]'); await page.waitForTimeout(500);
  const hub = await page.evaluate(() => ({ title: document.querySelector('.landing-section-title').textContent.trim(), cards: [...document.querySelectorAll('.landing-card')].map(c => c.textContent.trim()), active: document.querySelector('.nav-item.active .nav-label').textContent.trim() }));
  check('Staff opens a hub with the two small cards Team Members + Attendance', hub.cards.join() === 'Team Members,Attendance' && hub.active === 'Staff', hub);
  await page.screenshot({ path: `${OUT}/staff-hub.png` });
  await page.click('[data-staff-tab="team"]'); await page.waitForTimeout(500);
  check('Team Members shows the people list', await page.evaluate(() => state.filters.staffTab === 'team' && !document.querySelector('.landing-card') && /Add staff|No staff added yet/.test(document.getElementById('app').innerText)));
  await page.goBack(); await page.waitForTimeout(500);
  check('browser Back from Team Members returns to the Staff hub', await page.evaluate(() => state.page === 'staff' && !state.filters.staffTab && document.querySelectorAll('.landing-card').length === 2));
  await page.click('[data-nav="attendance"].landing-card'); await page.waitForTimeout(800);
  const att = await page.evaluate(() => ({ page: state.page, active: document.querySelector('.nav-item.active .nav-label').textContent.trim(), title: document.querySelector('.topbar h1, .topbar .page-title, header.topbar h2') ? document.querySelector('.topbar h1, .topbar .page-title, header.topbar h2').textContent.trim() : '' }));
  check('Attendance card opens the attendance section, the sidebar keeps Staff highlighted', att.page === 'attendance' && att.active === 'Staff', att);
  await page.screenshot({ path: `${OUT}/attendance-under-staff.png` });
  await page.goBack(); await page.waitForTimeout(500);
  check('Back from Attendance returns to the Staff hub', await page.evaluate(() => state.page === 'staff' && document.querySelectorAll('.landing-card').length === 2));
  await page.click('[data-nav="staff"]'); await page.waitForTimeout(300);
  check('clicking Staff in the sidebar again always shows the hub', await page.evaluate(() => !state.filters.staffTab && document.querySelectorAll('.landing-card').length === 2));

  // Documents hub
  await page.click('[data-nav="gmp"]'); await page.waitForTimeout(500);
  const docs = await page.evaluate(() => ({ cards: [...document.querySelectorAll('.landing-card')].map(c => c.textContent.trim()), title: document.querySelector('.landing-section-title').textContent.trim(), nav: document.querySelector('.nav-item.active .nav-label').textContent.trim() }));
  check('Documents shows two small cards: GMP Checklists + Waste Water Treatment', docs.cards.join() === 'GMP Checklists,Waste Water Treatment' && docs.nav === 'Documents', docs);
  await page.screenshot({ path: `${OUT}/documents-hub.png` });
  await page.click('[data-docs-tab="gmp"]'); await page.waitForTimeout(500);
  check('GMP Checklists opens the old GMP hub (Cleaning, Inspections, ...)', await page.evaluate(() => [...document.querySelectorAll('.landing-card')].map(c => (c.querySelector('.landing-card-txt span') || c).textContent.trim()).join() === 'Cleaning,Inspections,Maintenance & Calibration,Pest Control Monitoring'));
  await page.click('[data-gmp-section="cleaning"]'); await page.waitForTimeout(600);
  check('a GMP card still opens its section; the address keeps #gmp/cleaning', await page.evaluate(() => state.filters.gmpSection === 'cleaning' && location.hash === '#gmp/cleaning'));
  await page.goBack(); await page.waitForTimeout(400);
  await page.goBack(); await page.waitForTimeout(400);
  check('Back, Back: GMP hub, then the Documents cards', await page.evaluate(() => state.page === 'gmp' && !state.filters.docsTab && document.querySelectorAll('.landing-card').length === 2));
  await page.click('[data-docs-tab="wwt"]'); await page.waitForTimeout(400);
  check('Waste Water Treatment opens its page (information to come)', await page.evaluate(() => /Waste Water Treatment/.test(document.getElementById('app').innerText) && /will be added here/.test(document.getElementById('app').innerText) && location.hash === '#gmp/wwt'));
  await page.screenshot({ path: `${OUT}/wwt.png` });
  // refresh-style restore via hash helper
  const fh = await page.evaluate(() => { history.replaceState(history.state, '', '#gmp/wwt'); return navFromHash(); });
  check('the address #gmp/wwt maps back to that screen', fh && fh.page === 'gmp' && fh.dt === 'wwt', fh);

  // ---- Sub Admin: has Attendance but not Staff -> its own sidebar row stays; documents hub works
  await login('Sub Admin', ['dashboard', 'orders', 'gmp', 'attendance', 'chat']);
  await page.waitForTimeout(500);
  const sub = await labels();
  check('a role with Attendance but no Staff page keeps its Attendance row', sub.includes('Attendance') && !sub.includes('Staff') && sub.includes('Documents'), sub);
  // ---- Role with only Staff: no hub, straight to the people list
  await login('Staff mgr', ['dashboard', 'staff']);
  await page.evaluate(() => { goTo('staff'); }); await page.waitForTimeout(500);
  check('a role with the Staff page but no Attendance goes straight to the people list', await page.evaluate(() => !document.querySelector('.landing-card') && /Add staff|No staff added yet/.test(document.getElementById('app').innerText)));
  // ---- phone
  await page.setViewportSize({ width: 390, height: 844 });
  await login('Admin', ADMIN_PAGES);
  await page.evaluate(() => { goTo('staff'); }); await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/staff-hub-phone.png` });
  check('phone: Staff hub shows both cards, no sideways scroll', await page.evaluate(() => document.querySelectorAll('.landing-card').length === 2 && document.documentElement.scrollWidth <= innerWidth + 1));
  check('no page errors', errs.length === 0, errs);
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
