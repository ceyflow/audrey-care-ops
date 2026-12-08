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
  const DB = {}; const writes = [];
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
    state.orders = [o1, o2]; snapshotBaseline('orders');
    window.__serverSeed = JSON.parse(JSON.stringify(state.orders));
    state.page = 'orders'; render();
  }, [mk('SO1', 'old note'), mk('SO2', 'other')]);
  // the server holds the same two orders
  await page.evaluate(() => { });
  // seed the fake DB through a real kvSet
  await page.evaluate(async () => { await kvSet('orders', state.orders); });
  const readDb = () => page.evaluate(async () => (await kvGet('orders')).map(o => ({ id: o.id, notes: o.notes })));

  // ---------- 1. the plain path: open the order, change the note, Save
  await page.evaluate(() => openModal('order:SO1'));
  await page.waitForSelector('#form-order-edit');
  await page.waitForTimeout(500);
  await page.fill('#form-order-edit [name="notes"]', 'NEW NOTE typed by the user');
  await page.click('#form-order-edit button[type="submit"]');
  await page.waitForTimeout(1500);
  const db1 = await readDb();
  const st1 = await page.evaluate(() => state.orders.find(o => o.id === 'SO1').notes);
  check('plain path: the note is saved in the database and in the page', db1.find(o => o.id === 'SO1').notes === 'NEW NOTE typed by the user' && st1 === 'NEW NOTE typed by the user', { db: db1, st1 });

  // ---------- 2. another device saves a DIFFERENT order meanwhile (this page's copy goes stale): the note must still be kept
  await page.evaluate(() => openModal('order:SO1'));
  await page.waitForSelector('#form-order-edit');
  await page.evaluate(async () => { await kvSet('orders', (await kvGet('orders')).map(o => o.id === 'SO2' ? { ...o, notes: 'changed on another device' } : o)); });
  await page.fill('#form-order-edit [name="notes"]', 'second note');
  await page.click('#form-order-edit button[type="submit"]');
  await page.waitForTimeout(1500);
  const db2 = await readDb();
  check('another device changed a different order: both changes survive', db2.find(o => o.id === 'SO1').notes === 'second note' && db2.find(o => o.id === 'SO2').notes === 'changed on another device', db2);

  // ---------- 3. a realtime update (another order changed elsewhere) arrives WHILE the window is open and typed in
  await page.evaluate(() => openModal('order:SO1'));
  await page.waitForSelector('#form-order-edit');
  await page.fill('#form-order-edit [name="notes"]', 'typed before the update arrives');
  const rt = await page.evaluate(() => {
    // what the realtime handler does with an incoming copy of the orders row
    const incoming = JSON.parse(JSON.stringify(state.orders)).map(o => o.id === 'SO2' ? { ...o, notes: 'remote edit' } : o);
    const hasHandler = typeof reconcileRecordArray === 'function';
    state.orders = reconcileRecordArray('orders', incoming); snapshotBaseline('orders'); render();
    const ta = document.querySelector('#form-order-edit [name="notes"]');
    return { hasHandler, typed: ta ? ta.value : null };
  });
  await page.waitForTimeout(600);
  check('a realtime update while the window is open keeps what was typed in the note box', rt.typed === 'typed before the update arrives', rt);
  await page.click('#form-order-edit button[type="submit"]');
  await page.waitForTimeout(1500);
  const db3 = await readDb();
  check('...and Save then stores it', db3.find(o => o.id === 'SO1').notes === 'typed before the update arrives', db3);

  // ---------- 4. the 2-minute sweep on a STALE tab: marks the order archived using an OLD copy -> must not wipe the note
  const stale = await page.evaluate(async () => {
    // this tab's copy of SO1 is made stale on purpose: a second tab saved a newer note
    const server = await kvGet('orders');
    await kvSet('orders', server.map(o => o.id === 'SO1' ? { ...o, notes: 'note written on the OTHER tab' } : o));
    // this (stale) tab still believes SO1 has the old text; its sweep marks the order archived and saves
    const o = state.orders.find(x => x.id === 'SO1'); o.archived = true; o.archivedAt = new Date().toISOString();
    await save('orders');
    return (await kvGet('orders')).find(x => x.id === 'SO1');
  });
  check('a stale tab that only archives an order does not wipe a newer note (field-level merge)', stale.notes === 'note written on the OTHER tab' && stale.archived === true, { notes: stale.notes, archived: stale.archived });
  // ---------- 5. the order window's own Save while ANOTHER device moved the same order to the next stage
  await page.evaluate(async () => { state._navReplace = true; closeModal(); state.orders = (await kvGet('orders')); snapshotBaseline('orders'); });
  await page.evaluate(() => openModal('order:SO2')); await page.waitForSelector('#form-order-edit');
  await page.evaluate(async () => { await kvSet('orders', (await kvGet('orders')).map(o => o.id === 'SO2' ? { ...o, stage: 2, completedAt: 'T1', history: [...o.history, { stage: 2, at: 'T1', by: 'Packing tablet' }] } : o)); });
  await page.fill('#form-order-edit [name="notes"]', 'note typed while the stage moved');
  await page.click('#form-order-edit button[type="submit"]'); await page.waitForTimeout(1500);
  const m5 = await page.evaluate(async () => (await kvGet('orders')).find(o => o.id === 'SO2'));
  check('Save of a note while another device moved the order: the note AND the stage move both survive', m5.notes === 'note typed while the stage moved' && m5.stage === 2 && m5.history.length === 2, { notes: m5.notes, stage: m5.stage, hist: m5.history.length });
  // ---------- 6. the same field changed on both sides: this tab's value wins (unchanged rule); a removed field stays removed
  const m6 = await page.evaluate(() => ({
    same: mergeRecordFields({ id: 'a', notes: 'server', stage: 3 }, { id: 'a', notes: 'mine', stage: 1 }, { id: 'a', notes: 'base', stage: 1 }),
    removed: mergeRecordFields({ id: 'a', notes: 'server', photo: 'p' }, { id: 'a', notes: 'base' }, { id: 'a', notes: 'base', photo: 'p' }),
    newField: mergeRecordFields({ id: 'a', notes: 'server' }, { id: 'a', notes: 'base', flag: true }, { id: 'a', notes: 'base' }),
    noBase: mergeRecordFields({ id: 'a', n: 1 }, { id: 'a', n: 2 }, undefined),
  }));
  check('same field on both sides: this tab wins, its other fields do not overwrite the server\'s', m6.same.notes === 'mine' && m6.same.stage === 3, m6.same);
  check('a field this tab removed stays removed; a field it added is kept; no baseline = local copy', m6.removed.photo === undefined && m6.removed.notes === 'server' && m6.newField.flag === true && m6.newField.notes === 'server' && m6.noBase.n === 2, m6);
  check('no page errors', errs.length === 0, errs);
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
