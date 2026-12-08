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
      q.select = c => { q._cols = c; return q; }; q.eq = (c, v) => { q._keys = [v]; return q; }; q.in = (c, v) => { q._keys = v; return q; };
      q.upsert = row => { q._op = 'up'; q._row = row; return q; }; q.delete = () => { q._op = 'del'; return q; };
      const run = async () => {
        await new Promise(r => setTimeout(r, 20));
        if (q._op === 'up') { window.log.push(['up', q._row.key]); window.table[q._row.key] = JSON.parse(JSON.stringify(q._row.value)); return { error: null }; }
        if (q._op === 'del') { window.log.push(['del', q._keys && q._keys[0]]); delete window.table[q._keys[0]]; return { error: null }; }
        window.log.push(['get', q._keys.join(','), q._cols || '']);
        return { data: q._keys.filter(k => window.table[k] !== undefined).map(k => ({ key: k, value: JSON.parse(JSON.stringify(window.table[k])) })), error: null };
      };
      q.maybeSingle = async () => { const r = await run(); return { data: (r.data || [])[0] || null, error: r.error || null }; };
      q.then = (res, rej) => run().then(res, rej);
      return q;
    };
    window.rpcMode = 'ok'; window.rpcCalls = [];
    supabaseClient.rpc = async (name, args) => {
      window.rpcCalls.push({ name, add: (args.p_add || []).map(o => o.id), remove: args.p_remove });
      if (window.rpcMode === 'missing') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.orders_archive_merge' } };
      const cur = window.table.ordersArchive; if (!Array.isArray(cur)) return { data: false, error: null };
      const rm = new Set(args.p_remove || []), ad = new Set((args.p_add || []).map(o => o.id));
      window.table.ordersArchive = [...cur.filter(o => !rm.has(o.id) && !ad.has(o.id)), ...JSON.parse(JSON.stringify(args.p_add || []))];
      return { data: true, error: null };
    };
    window.mk = (id, arch) => ({ id, orderNumber: 'SO' + id, customer: 'Cust ' + id, product: 'P', stage: arch ? 3 : 1, priority: 'medium', createdAt: '2026-12-01T10:00:00.000Z', archived: !!arch, history: [] });
    window.boot = async () => { state.userRoles = [{ name: 'Admin', status: 'Active', pages: ['dashboard', 'orders'], permissions: {} }]; state.session = { name: 'V', role: 'Admin', staffName: 'V' }; state.loaded = true; state._navReplace = true;
      await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); window.log.length = 0; };
  });
  const T = f => pg.evaluate(f);
  const ids = a => (a || []).map(o => o.id).sort().join(',');

  const archDownloads = () => T(() => log.filter(l => l[0] === 'get' && l[1] === 'ordersArchive' && l[2] !== 'key').length);

  // ---- A. NOT migrated yet: one `orders` row holds everything -> behaves exactly as before
  await T(() => { table.orders = [mk('L1'), mk('L2'), mk('A1', 1), mk('A2', 1)]; });
  await T(() => boot());
  check('A: before the migration the screens get all 4 orders', await T(() => state.orders.length === 4));
  await T(async () => { state.orders.find(o => o.id === 'L1').notes = 'hello'; await save('orders'); });
  const a1 = await T(() => ({ ups: log.filter(l => l[0] === 'up').map(l => l[1]), orders: table.orders.map(o => o.id).sort().join(','), arch: table.ordersArchive, rpc: rpcCalls.length }));
  check('A: a save writes ONLY the orders row, with all 4 orders, and creates no archive row', a1.ups.join() === 'orders' && a1.orders === 'A1,A2,L1,L2' && a1.arch === undefined && a1.rpc === 0, a1);

  // ---- B. migrated: live row has 2, archive row has 4. Sign-in must NOT download the archive.
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('L2')]; table.ordersArchive = [mk('A1', 1), mk('A2', 1), mk('A3', 1), mk('A4', 1)]; rpcCalls.length = 0; });
  await T(() => { log.length = 0; });
  await T(async () => { ordersArchiveResetState(); await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); });
  check('B: sign-in does NOT download the archive (only a key probe)', (await archDownloads()) === 0, await T(() => log.filter(l => l[1] === 'ordersArchive')));
  check('B: the archive is known but not loaded; the screens hold only the 2 live orders', await T(() => _ordersArchiveKnown && !_ordersArchiveLoaded && state.orders.map(o => o.id).join() === 'L1,L2'), await T(() => state.orders.map(o => o.id).join()));
  await T(() => { log.length = 0; });
  await T(async () => { state.orders.find(o => o.id === 'L2').notes = 'edited'; await save('orders'); });
  const b1 = await T(() => ({ ups: log.filter(l => l[0] === 'up').map(l => l[1]), gets: log.filter(l => l[0] === 'get').map(l => l[1]), live: table.orders.map(o => o.id).join(), archN: table.ordersArchive.length, note: table.orders[1].notes, rpc: rpcCalls.length }));
  check('B: a normal edit writes ONLY the small live row (no archive write at all)', b1.ups.join() === 'orders' && b1.live === 'L1,L2' && b1.archN === 4 && b1.note === 'edited' && b1.rpc === 0, b1);
  check('B: the merge before saving downloads only the live row', b1.gets.every(g => g === 'orders'), b1.gets);

  // ---- C. archive an order while the archive is NOT loaded: only that order is sent
  await T(() => { log.length = 0; rpcCalls.length = 0; });
  await T(async () => { const o = state.orders.find(o => o.id === 'L1'); o.archived = true; o.archivedAt = new Date().toISOString(); await save('orders'); });
  const c1 = await T(() => ({ order: log.filter(l => l[0] === 'up').map(l => l[1]), live: table.orders.map(o => o.id).join(), arch: table.ordersArchive.map(o => o.id).sort().join(), rpc: rpcCalls }));
  check('C: archiving sends just that order to the archive (rpc), then shrinks the live row', c1.order.join() === 'orders' && c1.rpc.length === 1 && c1.rpc[0].add.join() === 'L1' && c1.rpc[0].remove.length === 0 && c1.live === 'L2' && c1.arch === 'A1,A2,A3,A4,L1', c1);
  check('C: still no archive download, and the archived order stays on screen', (await archDownloads()) === 0 && await T(() => state.orders.some(o => o.id === 'L1')));
  await T(async () => { state.orders.find(o => o.id === 'L2').notes = 'again'; log.length = 0; rpcCalls.length = 0; await save('orders'); });
  check('C: the next save does not send the archived order again', await T(() => rpcCalls.length === 0 && table.orders.length === 1));

  // ---- D. open a screen that needs the archive: downloaded once
  await T(() => { table.ordersArchive = [...table.ordersArchive, mk('X9', 1)]; });   // archived on another device meanwhile
  await T(() => { log.length = 0; state.page = 'orderinquiry'; ordersArchiveCheckNeeded(); });
  await pg.waitForTimeout(400);
  const d1 = await T(() => ({ loaded: _ordersArchiveLoaded, ids: state.orders.map(o => o.id).sort().join() }));
  check('D: opening Order inquiry loads the archive once; the screens now hold every order', d1.loaded && d1.ids === 'A1,A2,A3,A4,L1,L2,X9', d1);
  check('D: exactly one archive download', (await archDownloads()) === 1);
  await T(() => { ordersArchiveCheckNeeded(); ensureOrdersArchiveLoaded(); });
  await pg.waitForTimeout(150);
  check('D: asking again does not download again', (await archDownloads()) === 1);
  // restore one (needs the loaded archive): rpc removes it from the archive
  await T(() => { log.length = 0; rpcCalls.length = 0; });
  await T(async () => { const o = state.orders.find(o => o.id === 'A2'); o.archived = false; delete o.archivedAt; await save('orders'); });
  const d2 = await T(() => ({ live: table.orders.map(o => o.id).sort().join(), arch: table.ordersArchive.map(o => o.id).sort().join(), rpc: rpcCalls }));
  check('D: restoring removes it from the archive (rpc) and puts it in the live row; X9 kept', d2.live === 'A2,L2' && d2.arch === 'A1,A3,A4,L1,X9' && d2.rpc[0].remove.join() === 'A2', d2);
  // delete an archived order
  await T(async () => { await instantRemove('orders', ['A3']); });
  check('D: deleting an archived order removes it from the archive row', await T(() => !table.ordersArchive.some(o => o.id === 'A3') && table.ordersArchive.length === 4), await T(() => table.ordersArchive.map(o => o.id).join()));

  // ---- E. the Packing board never loads the archive
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1')]; table.ordersArchive = [mk('A1', 1)]; });
  await T(async () => { ordersArchiveResetState(); await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); log.length = 0; state.page = 'orders'; state.ordersView = 'kanban'; ordersArchiveCheckNeeded(); });
  await pg.waitForTimeout(200);
  check('E: the Packing board does not download the archive', (await archDownloads()) === 0 && await T(() => !_ordersArchiveLoaded));
  await T(() => { state.ordersView = 'archive'; ordersArchiveCheckNeeded(); });
  await pg.waitForTimeout(300);
  check('E: the Orders Archive view does', await T(() => _ordersArchiveLoaded && state.orders.length === 2));
  for (const pgName of ['dashboard', 'ratings', 'customercare']) {
    await pg.evaluate(async (n) => { ordersArchiveResetState(); await refreshAppData(true); state.page = n; state.ordersView = 'kanban'; ordersArchiveCheckNeeded(); }, pgName);
    await pg.waitForTimeout(300);
    check('E: ' + pgName + ' loads it', await T(() => _ordersArchiveLoaded));
  }

  // ---- F. applying a downloaded archive: server copy wins unless edited here
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1')]; table.ordersArchive = [mk('A1', 1), mk('A2', 1)]; });
  await T(async () => { ordersArchiveResetState(); await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); });
  await T(async () => { await ensureOrdersArchiveLoaded(); SYNCED_KEYS.forEach(k => k !== 'orders' && snapshotBaseline(k)); });
  await T(() => { table.ordersArchive = [{ ...mk('A1', 1), customerRating: 5 }, mk('A2', 1), mk('A5', 1)]; state.orders.find(o => o.id === 'A2').notes = 'mine'; _ordersArchiveAt = 0; });
  await T(async () => { await ensureOrdersArchiveLoaded(true); });
  const f1 = await T(() => ({ a1: state.orders.find(o => o.id === 'A1').customerRating, a2: state.orders.find(o => o.id === 'A2').notes, a5: !!state.orders.find(o => o.id === 'A5') }));
  check('F: a rating that arrived on the server shows; our own edit is kept; a new archived order is added', f1.a1 === 5 && f1.a2 === 'mine' && f1.a5, f1);
  await T(async () => { await save('orders'); });
  check('F: our edit of an archived order reaches the archive row', await T(() => table.ordersArchive.find(o => o.id === 'A2').notes === 'mine' && table.ordersArchive.length === 3));

  // ---- G. database function missing (page deployed first): the old whole-row way still works and loses nothing
  await T(() => { rpcMode = 'missing'; for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('L2')]; table.ordersArchive = [mk('A1', 1)]; });
  await T(async () => { ordersArchiveResetState(); await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); });
  await T(async () => { const o = state.orders.find(o => o.id === 'L1'); o.archived = true; await save('orders'); });
  check('G: without the database function the archive is still written (whole-row fallback), nothing lost', await T(() => table.ordersArchive.map(o => o.id).sort().join() === 'A1,L1' && table.orders.map(o => o.id).join() === 'L2'), await T(() => table.ordersArchive.map(o => o.id).join()));
  await T(() => { rpcMode = 'ok'; });

  // ---- H. realtime
  const rtInfo = await T(() => {
    window.__rt = null; window.__rtFilter = null; supabaseClient.channel = () => { const c = { on: (t, f, cb) => { window.__rt = cb; window.__rtFilter = f; return c; }, subscribe: () => c }; return c; };
    realtimeChannel = null; subscribeRealtime(); window.render = () => {}; window.renderOrDefer = () => {};
    return window.__rtFilter;
  });
  check('H: the subscription leaves the archive row out (no 470 KB broadcasts)', rtInfo && rtInfo.filter === 'key=neq.ordersArchive', rtInfo);
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('L2')]; table.ordersArchive = [mk('A1', 1), mk('A2', 1)]; });
  await T(async () => { ordersArchiveResetState(); await refreshAppData(true); SYNCED_KEYS.forEach(k => snapshotBaseline(k)); _recentSaveAt = {}; });
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'orders', value: [mk('L1'), mk('L2'), mk('L3')] } }));
  check('H: archive NOT loaded: a live broadcast adds the new live order, nothing else', await T(() => state.orders.map(o => o.id).sort().join() === 'L1,L2,L3'), await T(() => state.orders.map(o => o.id).join()));
  await T(async () => { await ensureOrdersArchiveLoaded(); _recentSaveAt = {}; });
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'orders', value: [mk('L1'), mk('L2'), mk('L3'), mk('L4')] } }));
  check('H: archive loaded: a live broadcast keeps the archived orders', await T(() => state.orders.map(o => o.id).sort().join() === 'A1,A2,L1,L2,L3,L4'), await T(() => state.orders.map(o => o.id).join()));
  await T(() => { table.ordersArchive = [...table.ordersArchive, { ...mk('L2', 1) }]; table.orders = [mk('L1'), mk('L3'), mk('L4')]; _recentSaveAt = {}; });   // another device archived L2
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'orders', value: [mk('L1'), mk('L3'), mk('L4')] } }));
  await pg.waitForTimeout(2200);
  check('H: an order archived elsewhere is fetched from the archive again (stays in our list)', await T(() => { const o = state.orders.find(o => o.id === 'L2'); return !!o && o.archived === true; }), await T(() => state.orders.map(o => o.id + (o.archived ? '*' : '')).join()));
  await T(() => __rt({ eventType: 'UPDATE', new: { key: 'ordersArchive', value: [] } }));
  check('H: a stray archive broadcast is ignored', await T(() => state.orders.some(o => o.id === 'A1')));

  // ---- I. a role that cannot read the archive row: no split, everything it has goes to the orders row
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1'), mk('Z1', 1)]; });
  await T(() => boot());
  await T(async () => { state.orders.find(o => o.id === 'L1').notes = 'x'; await save('orders'); });
  check('I: without a visible archive row nothing is split and nothing is lost', await T(() => table.orders.length === 2 && table.ordersArchive === undefined));

  // ---- J. sign-in as someone else forgets the previous archive
  await T(() => { for (const k of Object.keys(table)) delete table[k]; table.orders = [mk('L1')]; table.ordersArchive = [mk('A1', 1)]; });
  await T(() => boot());
  await T(async () => { await ensureOrdersArchiveLoaded(); });
  await T(() => { delete table.ordersArchive; });
  await T(() => refreshAppData(true));
  check('J: a later sign-in that cannot see the archive does not keep the old one', await T(() => _ordersArchiveKnown === false && !_ordersArchiveLoaded && _ordersArchiveRow.length === 0), await T(() => state.orders.length));

  check('no page errors', errs.length === 0, errs);
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); server.close();
})();
