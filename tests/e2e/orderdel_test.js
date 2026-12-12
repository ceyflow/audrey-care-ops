const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || require('path').resolve(__dirname,'..','..');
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
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
  // an in-memory app_data table: the REAL save / merge / kvSet code runs against it
  const DB = {}; const writes = []; let postDelay = 0, postFail = false;
  await page.route('**/*.supabase.co/**', async route => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (url.pathname.endsWith('/rest/v1/app_data')) {
      if (m === 'GET') {
        const k = (url.searchParams.get('key') || '').replace('eq.', '');
        const row = k in DB ? [{ key: k, value: DB[k] }] : [];
        const accept = req.headers()['accept'] || '';
        if (/vnd\.pgrst\.object/.test(accept)) return row.length ? route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(row[0]) }) : route.fulfill({ status: 406, contentType: 'application/json', headers: CORS, body: JSON.stringify({ code: 'PGRST116', message: 'no rows', details: '', hint: null }) });
        return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(row) });
      }
      if (m === 'POST') {
        if (postDelay) await new Promise(r => setTimeout(r, postDelay));
        if (postFail) return route.fulfill({ status: 500, contentType: 'application/json', headers: CORS, body: JSON.stringify({ message: 'boom' }) });
        const body = JSON.parse(req.postData() || '{}'); const rows = Array.isArray(body) ? body : [body];
        rows.forEach(r => { DB[r.key] = r.value; writes.push(r.key); });
        return route.fulfill({ status: 201, headers: CORS, body: '' });
      }
    }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '[]' });
  });
  await page.goto(`http://localhost:${port}/index.html`);
  await page.waitForSelector('#app *');
  await page.waitForTimeout(700);
  const mk = (id, notes) => ({ id, orderNumber: id, customer: 'Cust ' + id, product: 'Shampoo', stage: 1, priority: 'Medium', notes, phone: '', address: '', courierService: '', courierNumber: '', createdAt: new Date().toISOString(), history: [{ stage: 1, at: new Date().toISOString(), by: 'A' }] });
  await page.evaluate(([o1, o2]) => {
    window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {};
    supabaseClient.auth.getSession = async () => ({ data: { session: { access_token: 'x', user: { id: 'u1' } } } });
    state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'orders', 'ongoingorders'], permissions: {} }];
    state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state._navReplace = true;
    state.orders = [o1, o2, { ...o1, id: 'SO3', orderNumber: 'SO3', customer: 'Cust SO3' }]; snapshotBaseline('orders');
    state.customers = [{ id: 'C1', name: 'Alpha' }, { id: 'C2', name: 'Beta' }]; snapshotBaseline('customers');
    state.userRoles[0].permissions = {};
    window.__serverSeed = JSON.parse(JSON.stringify(state.orders));
    state.page = 'orders'; render();
  }, [mk('SO1', 'old note'), mk('SO2', 'other')]);
  // the server holds the same two orders
  await page.evaluate(() => { });
  // seed the fake DB through a real kvSet
  await page.evaluate(async () => { await kvSet('orders', state.orders); });
  const readDb = () => page.evaluate(async () => (await kvGet('orders')).map(o => ({ id: o.id, notes: o.notes })));


  const setNet = (d, f) => { postDelay = d; postFail = f; };
  const dbIds = () => page.evaluate(async () => (await kvGet('orders')).map(o => o.id));
  await page.evaluate(async () => { await kvSet('customers', state.customers); });
  // ---------- 1. SLOW connection: the order disappears and the question closes AT ONCE
  setNet(1500, false);
  await page.evaluate(() => deleteOrder('SO1'));
  await page.waitForSelector('#btn-confirm-action');
  const t0 = Date.now();
  await page.click('#btn-confirm-action');
  await page.waitForTimeout(300);
  const q1 = await page.evaluate(() => ({ gone: !state.orders.some(o => o.id === 'SO1'), closed: state.modal !== 'confirmaction' && !document.getElementById('btn-confirm-action') }));
  check('slow connection: the order is gone from the board and the question closed within 300 ms', q1.gone && q1.closed && Date.now() - t0 < 1200, q1);
  await page.waitForTimeout(2200);
  check('...and the server delete lands in the background', !(await dbIds()).includes('SO1'), await dbIds());
  // ---------- 2. FAILING connection: the order comes back with a message (no ghost delete)
  setNet(0, true);
  await page.evaluate(() => deleteOrder('SO2'));
  await page.waitForSelector('#btn-confirm-action'); await page.click('#btn-confirm-action');
  await page.waitForTimeout(6500);
  const q2 = await page.evaluate(() => ({ back: state.orders.some(o => o.id === 'SO2'), toast: (document.querySelector('.toast') || {}).innerText || '' }));
  check('failed save: the order is back on the board with a message', q2.back && /back|could not/i.test(q2.toast), q2);
  // ---------- 3. bulk delete + another list (customers)
  setNet(0, false);
  await page.evaluate(() => { state.selectedOrders = new Set(['SO2', 'SO3']); document.getElementById('btn-delete-selected-orders'); });
  await page.evaluate(() => { state.page = 'orders'; render(); });
  await page.waitForTimeout(300);
  const bulk = await page.evaluate(async () => {
    state.selectedOrders = new Set(['SO2', 'SO3']);
    // the same call the bulk button makes
    const ids = [...state.selectedOrders]; state.selectedOrders.clear(); await instantRemove('orders', ids, { toast: 'Deleted 2 orders' });
    return { left: state.orders.length, server: (await kvGet('orders')).length };
  });
  check('bulk delete removes every selected order here and on the server', bulk.left === 0 && bulk.server === 0, bulk);
  setNet(0, true);
  const cust = await page.evaluate(async () => { const ok = await instantRemove('customers', ['C1']); return { ok, back: state.customers.some(c => c.id === 'C1'), pos: state.customers.findIndex(c => c.id === 'C1') }; });
  check('another list (customers): a failed delete puts the record back at its old position', !cust.ok && cust.back && cust.pos === 0, cust);
  setNet(0, false);

  // ---------- 4. order window: a failed Save leaves NO ghost edit on the board and keeps what was typed
  await page.evaluate(async () => { state.orders = [{ id: 'SO9', orderNumber: 'SO9', customer: 'Cust 9', product: 'Soap', stage: 1, priority: 'Medium', notes: 'saved note', phone: '', address: '', courierService: '', courierNumber: '', createdAt: new Date().toISOString(), history: [] }]; await kvSet('orders', state.orders); snapshotBaseline('orders'); state.page = 'orders'; openModal('order:SO9'); });
  await page.waitForSelector('#form-order-edit');
  setNet(0, true);
  await page.fill('#form-order-edit [name="notes"]', 'typed but not saved');
  await page.click('#form-order-edit button[type="submit"]');
  await page.waitForTimeout(6500);
  const e4 = await page.evaluate(() => ({ boardNote: state.orders[0].notes, typed: (document.querySelector('#form-order-edit [name="notes"]') || {}).value, open: state.modal === 'order:SO9' }));
  check('failed Save: the order keeps its saved note on the board, the window stays open with the typed text', e4.boardNote === 'saved note' && e4.open && e4.typed === 'typed but not saved', e4);
  // ---------- 5. double press on Save: saved once
  setNet(600, false);
  const before = await page.evaluate(() => 0);
  const w0 = await page.evaluate(() => 0);
  await page.evaluate(() => { window.__w = 0; });
  const nWrites0 = writes.filter(k => k === 'orders').length;
  await page.evaluate(() => { const f = document.getElementById('form-order-edit'); f.requestSubmit(); f.requestSubmit(); f.requestSubmit(); });
  await page.waitForTimeout(2500);
  const nWrites1 = writes.filter(k => k === 'orders').length;
  check('three quick presses on Save save the order once', nWrites1 - nWrites0 === 1, { writes: nWrites1 - nWrites0 });
  check('...and the note is on the server', (await page.evaluate(async () => (await kvGet('orders'))[0].notes)) === 'typed but not saved');
  const unexpected = errs.filter(e => !/boom|save (orders|customers) failed/.test(String(e)));   // this test fails saves on purpose, so those console errors are expected
  check('no unexpected page errors', unexpected.length === 0, unexpected);
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
