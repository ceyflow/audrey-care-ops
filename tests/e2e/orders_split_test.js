// Orders are stored in TWO rows (live `orders` + archived `ordersArchive`); the app still sees ONE list. Runs the REAL load / save / merge / realtime code against an in-memory app_data.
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
  // in-memory app_data + a request log
  await pg.evaluate(() => {
    window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {};
    window.table = {}; window.log = [];
    supabaseClient.auth.getSession = async () => ({ data: { session: { user: { id: 'u1' } } } });
    supabaseClient.from = () => {
      const q = { _keys: null, _op: 'sel' };
      q.select = () => q; q.eq = (c, v) => { q._keys = [v]; return q; }; q.in = (c, v) => { q._keys = v; return q; };
      q.upsert = row => { q._op = 'up'; q._row = row; return q; }; q.delete = () => { q._op = 'del'; return q; };
      const run = async () => {
        await new Promise(r => setTimeout(r, 20));
        if (q._op === 'up') { window.log.push(['up', q._row.key]); window.table[q._row.key] = JSON.parse(JSON.stringify(q._row.value)); return { error: null }; }
        if (q._op === 'del') { window.log.push(['del', q._keys && q._keys[0]]); delete window.table[q._keys[0]]; return { error: null }; }
        window.log.push(['get', q._keys.join(',')]);
        return { data: q._keys.filter(k => window.table[k] !== undefined).map(k => ({ key: k, value: JSON.parse(JSON.stringify(window.table[k])) })), error: null };
      };
      q.maybeSingle = async () => { const r = await run(); return { data: (r.data || [])[0] || null, error: r.error || null }; };
      q.then = (res, rej) => run().then(res, rej);
      return q;
    };
    window.mk = (id, arch) => ({ id, orderNumber: 'SO' + id, customer: 'Cust ' + id, product: 'P', stage: arch ? 3 : 1, priority: 'medium', createdAt: '2026-12-01T10:00:00.000Z', archived: !!arch, history: [] });
    window.boot = async () => { state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'orders'], permissions: {} }]; state.session = { name: 'V', role: 'Admin', staffName: 'V' }; state.loaded = true; state._navReplace = true;
      await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); window.log.length = 0; };
  });
  const T = f => pg.evaluate(f);
  const ids = a => (a || []).map(o => o.id).sort().join(',');

  // ---- A. NOT migrated yet: one `orders` row holds everything -> behaves exactly as before
  await T(() => { table.orders = [mk('L1'), mk('L2'), mk('A1', 1), mk('A2', 1)]; });
  await T(() => boot());
  check('A: before the migration the screens get all 4 orders', await T(() => state.orders.length === 4));
  await T(async () => { state.orders.find(o => o.id === 'L1').notes = 'hello'; await save('orders'); });
  const a1 = await T(() => ({ ups: log.filter(l => l[0] === 'up').map(l => l[1]), orders: table.orders.map(o => o.id).sort().join(','), arch: table.ordersArchive }));
  check('A: a save writes ONLY the orders row, with all 4 orders, and creates no archive row', a1.ups.join() === 'orders' && a1.orders === 'A1,A2,L1,L2' && a1.arch === undefined, a1);

  // ---- B. migrated: live row has 2, archive row has 4
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('L2')]; table.ordersArchive = [mk('A1', 1), mk('A2', 1), mk('A3', 1), mk('A4', 1)]; });
  await T(() => boot());
  check('B: the screens still get ONE list of 6 orders (live first)', await T(() => state.orders.length === 6 && state.orders[0].id === 'L1'), await T(() => state.orders.map(o => o.id).join()));
  await T(async () => { state.orders.find(o => o.id === 'L2').notes = 'edited'; await save('orders'); });
  const b1 = await T(() => ({ ups: log.filter(l => l[0] === 'up').map(l => l[1]), gets: log.filter(l => l[0] === 'get').map(l => l[1]), live: table.orders.map(o => o.id).join(), archN: table.ordersArchive.length, note: table.orders.find(o => o.id === 'L2').notes }));
  check('B: a normal edit writes ONLY the small live row (archive row untouched)', b1.ups.join() === 'orders' && b1.live === 'L1,L2' && b1.archN === 4 && b1.note === 'edited', b1);
  check('B: the merge before saving downloads only the live row, never the archive', b1.gets.every(g => g === 'orders'), b1.gets);

  // ---- C. archive an order: moves from the live row to the archive row, archive written FIRST
  await T(() => log.length = 0);
  await T(async () => { const o = state.orders.find(o => o.id === 'L1'); o.archived = true; o.archivedAt = new Date().toISOString(); await save('orders'); });
  const c1 = await T(() => ({ order: log.filter(l => l[0] === 'up').map(l => l[1]), live: table.orders.map(o => o.id).join(), arch: table.ordersArchive.map(o => o.id).sort().join() }));
  check('C: archiving moves the order to the archive row (written first), live row shrinks', c1.order.join() === 'ordersArchive,orders' && c1.live === 'L2' && c1.arch === 'A1,A2,A3,A4,L1', c1);
  // restore it
  await T(() => log.length = 0);
  await T(async () => { const o = state.orders.find(o => o.id === 'A2'); o.archived = false; delete o.archivedAt; await save('orders'); });
  const c2 = await T(() => ({ live: table.orders.map(o => o.id).sort().join(), arch: table.ordersArchive.map(o => o.id).sort().join() }));
  check('C: restoring moves it back to the live row', c2.live === 'A2,L2' && c2.arch === 'A1,A3,A4,L1', c2);

  // ---- D. another device archived X meanwhile: our archive write keeps it
  await T(() => { table.ordersArchive = [...table.ordersArchive, mk('X9', 1)]; });   // server-side only: we have not seen it
  await T(async () => { const o = state.orders.find(o => o.id === 'L2'); o.archived = true; await save('orders'); });
  check("D: another device's newly archived order is kept when we archive one", await T(() => table.ordersArchive.some(o => o.id === 'X9') && table.ordersArchive.some(o => o.id === 'L2')), await T(() => table.ordersArchive.map(o => o.id).join()));

  // ---- E. realtime
  await T(() => {
    window.__rt = null; supabaseClient.channel = () => { const c = { on: (t, f, cb) => { window.__rt = cb; return c; }, subscribe: () => c }; return c; };
    realtimeChannel = null; subscribeRealtime(); window.render = () => {}; window.renderOrDefer = () => {};
  });
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('L2')]; table.ordersArchive = [mk('A1', 1), mk('A2', 1)]; });
  await T(() => boot());
  await T(() => { _recentSaveAt = {}; });   // our own saves a moment ago would make the handler ignore a broadcast as an echo
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'orders', value: [mk('L1'), mk('L2'), mk('L3')] } }));
  check('E: a broadcast of the LIVE row keeps the archived orders and adds the new live order', await T(() => state.orders.map(o => o.id).sort().join() === 'A1,A2,L1,L2,L3'), await T(() => state.orders.map(o => o.id).join()));
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'ordersArchive', value: [mk('A1', 1), mk('A2', 1), mk('A3', 1)] } }));
  check('E: a broadcast of the ARCHIVE row adds that order without touching the live ones', await T(() => state.orders.map(o => o.id).sort().join() === 'A1,A2,A3,L1,L2,L3'), await T(() => state.orders.map(o => o.id).join()));
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'orders', value: [mk('L1')] } }));
  check('E: an order removed from the live row (deleted) disappears, archived ones stay', await T(() => state.orders.map(o => o.id).sort().join() === 'A1,A2,A3,L1'), await T(() => state.orders.map(o => o.id).join()));

  // ---- F. a role that cannot read the archive row: no split, everything it has goes to the orders row
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('Z1', 1)]; });
  await T(() => boot());
  await T(async () => { state.orders.find(o => o.id === 'L1').notes = 'x'; await save('orders'); });
  check('F: without a visible archive row nothing is split and nothing is lost', await T(() => table.orders.length === 2 && table.ordersArchive === undefined));

  // ---- G. sign-in as someone else forgets the previous archive
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1')]; table.ordersArchive = [mk('A1', 1)]; });
  await T(() => boot());
  await T(() => { delete table.ordersArchive; });
  await T(() => refreshAppData(true));
  check('G: a later sign-in that cannot see the archive does not keep the old one', await T(() => state.orders.length === 1 && _ordersArchiveKnown === false), await T(() => state.orders.length));

  check('no page errors', errs.length === 0, errs);
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); server.close();
})();
