// A failed read must never turn into "never saved" + an empty list written over real data (the staff attendance records were wiped this way, Dec 2026).
// Runs the REAL load / save / merge code against an in-memory app_data whose reads can be made to fail.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(600);
  await pg.evaluate(() => {
    window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.showToast = m => { (window.__toasts = window.__toasts || []).push(m); };
    window.table = {}; window.writes = []; window.failReads = false; window.hideRows = false;
    supabaseClient.auth.getSession = async () => ({ data: { session: { user: { id: 'u1' } } } });
    supabaseClient.from = () => {
      const q = { _op: 'sel' };
      q.select = () => q; q.eq = (c, v) => { q._k = v; return q; };
      q.upsert = (row, opt) => { q._op = 'up'; q._row = row; q._opt = opt || {}; return q; }; q.delete = () => { q._op = 'del'; return q; };
      q.maybeSingle = async () => {
        await new Promise(r => setTimeout(r, 10));
        if (window.failReads) return { data: null, error: { message: 'network blip' } };
        return { data: (!window.hideRows && window.table[q._k] !== undefined) ? { value: JSON.parse(JSON.stringify(window.table[q._k])) } : null, error: null };
      };
      q.then = (res, rej) => (async () => {
        await new Promise(r => setTimeout(r, 10));
        if (q._op === 'up') {
          window.writes.push([q._row.key, q._opt.ignoreDuplicates ? 'insert-if-absent' : 'replace']);
          if (q._opt.ignoreDuplicates && window.table[q._row.key] !== undefined) return { error: null };
          window.table[q._row.key] = JSON.parse(JSON.stringify(q._row.value)); return { error: null };
        }
        if (q._op === 'del') { delete window.table[q._k]; return { error: null }; }
        return { data: [], error: null };
      })().then(res, rej);
      return q;
    };
    state.session = { name: 'Vihanga', role: 'Admin' }; state.loaded = true; state._navReplace = true;
  });
  const rec = (id, d) => ({ id, staffName: 'Umandi', date: d, type: 'in', at: d + 'T03:00:00.000Z' });
  const reset = async (rows) => pg.evaluate((rows) => { window.table = { tempAttendance: rows }; window.writes = []; window.failReads = false; window.hideRows = false; state._deferredLoaded = {}; _deferredRetryAt = {}; for (const k in _deferredFailed) delete _deferredFailed[k]; state.tempAttendance = undefined; delete _syncBaseline.tempAttendance; }, rows);

  // 1. a FAILED read: nothing is written, the key is not marked loaded
  await reset([rec('A1', '2026-12-01'), rec('A2', '2026-12-02'), rec('A3', '2026-12-03')]);
  await pg.evaluate(() => { window.failReads = true; });
  await pg.evaluate(() => ensureDeferredKeysLoaded(['tempAttendance']));
  await pg.waitForTimeout(100);
  let r = await pg.evaluate(() => ({ n: window.table.tempAttendance.length, writes: window.writes.length, loaded: !!state._deferredLoaded.tempAttendance, toast: (window.__toasts || []).length }));
  check('a failed read writes nothing and the real rows stay', r.n === 3 && r.writes === 0, r);
  check('a failed read is not marked loaded and tells the person', !r.loaded && r.toast >= 1);
  // 2. saving while the read failed is refused
  await pg.evaluate(() => { window.failReads = false; state.tempAttendance = [{ id: 'X1', staffName: 'Umandi', date: '2026-12-10', type: 'in', at: '2026-12-10T03:00:00.000Z' }]; });
  const saved = await pg.evaluate(async () => { try { return await save('tempAttendance'); } catch (e) { return 'threw'; } });
  r = await pg.evaluate(() => ({ n: window.table.tempAttendance.length, ids: window.table.tempAttendance.map(x => x.id) }));
  check('a save over a list that never loaded is refused: the real rows are untouched', r.n === 3 && !r.ids.includes('X1') && saved !== true, { saved, ...r });
  // 3. the retry reads it properly and the data is back on the screen
  await pg.evaluate(() => { _deferredRetryAt = {}; });
  await pg.evaluate(() => ensureDeferredKeysLoaded(['tempAttendance']));
  r = await pg.evaluate(() => ({ n: state.tempAttendance.length, loaded: !!state._deferredLoaded.tempAttendance, failed: !!_deferredFailed.tempAttendance }));
  check('the retry loads the 3 rows and clears the failure', r.n === 3 && r.loaded && !r.failed, r);
  // 4. a normal add still works afterwards
  await pg.evaluate(() => { state.tempAttendance = [...state.tempAttendance, { id: 'A4', staffName: 'Umandi', date: '2026-12-04', type: 'in', at: '2026-12-04T03:00:00.000Z' }]; });
  await pg.evaluate(() => save('tempAttendance'));
  r = await pg.evaluate(() => window.table.tempAttendance.map(x => x.id));
  check('a normal add after a good load saves all 4', r.length === 4 && r.includes('A4'), r);

  // 5. first time ever (no row, read OK): seeded empty, with INSERT-IF-ABSENT
  await reset(undefined);
  await pg.evaluate(() => { delete window.table.tempAttendance; });
  await pg.evaluate(() => ensureDeferredKeysLoaded(['tempAttendance']));
  await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ t: JSON.stringify(window.table.tempAttendance), w: window.writes }));
  check('a key that never existed is seeded empty, by insert-if-absent only', r.t === '[]' && r.w.every(x => x[1] === 'insert-if-absent'), r);

  // 6. the row exists but this login cannot see it (read returns "no row"): the seed must NOT replace it
  await reset([rec('A1', '2026-12-01'), rec('A2', '2026-12-02')]);
  await pg.evaluate(() => { window.hideRows = true; });
  await pg.evaluate(() => ensureDeferredKeysLoaded(['tempAttendance']));
  await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ n: window.table.tempAttendance.length, w: window.writes }));
  check('a hidden (unreadable) row is never replaced by the empty seed', r.n === 2, r);

  // 7. a blind empty save (this tab never held any record) cannot wipe the server
  await reset([rec('A1', '2026-12-01'), rec('A2', '2026-12-02')]);
  await pg.evaluate(() => { state.tempAttendance = []; _syncBaseline.tempAttendance = []; state._deferredLoaded.tempAttendance = true; });
  await pg.evaluate(() => save('tempAttendance'));
  r = await pg.evaluate(() => ({ n: window.table.tempAttendance.length, w: window.writes }));
  check('an empty save from a tab that held nothing leaves the 2 server rows alone', r.n === 2 && r.w.every(x => x[1] === 'insert-if-absent'), r);

  // 8. a genuine "delete the last record" still works
  await reset([rec('A1', '2026-12-01')]);
  await pg.evaluate(() => ensureDeferredKeysLoaded(['tempAttendance']));
  await pg.evaluate(() => { state.tempAttendance = []; });
  await pg.evaluate(() => save('tempAttendance'));
  r = await pg.evaluate(() => window.table.tempAttendance.length);
  check('deleting the last record on purpose still saves an empty list', r === 0, r);

  // 9. a settings object key (not a list) is protected the same way
  await pg.evaluate(() => { window.table = { gmpFormTexts: { 'survey|Q1': { en: 'My question' } } }; window.writes = []; window.failReads = true; state._deferredLoaded = {}; _deferredRetryAt = {}; state.gmpFormTexts = undefined; });
  await pg.evaluate(() => ensureDeferredKeysLoaded(['gmpFormTexts']));
  await pg.evaluate(() => { window.failReads = false; });
  r = await pg.evaluate(() => ({ t: JSON.stringify(window.table.gmpFormTexts), w: window.writes.length }));
  check('a settings key whose read failed is not replaced by {}', /My question/.test(r.t) && r.w === 0, r);

  // 10. a running batch is not "ended elsewhere" just because a read failed
  await pg.evaluate(() => { window.table = { activeBatchM1: { id: 'B1' } }; window.failReads = true; });
  let v = await pg.evaluate(() => verifyActiveBatchStillCurrent('activeBatchM1', 'B1'));
  check('a failed read does not make a running batch look ended', v === true, v);
  await pg.evaluate(() => { window.failReads = false; });
  v = await pg.evaluate(() => verifyActiveBatchStillCurrent('activeBatchM1', 'B1'));
  check('a good read of the same batch is still current', v === true);
  v = await pg.evaluate(() => verifyActiveBatchStillCurrent('activeBatchM1', 'OTHER'));
  check('a different batch on the server is still detected', v === false);
  await pg.evaluate(() => { window.table = {}; });
  v = await pg.evaluate(() => verifyActiveBatchStillCurrent('activeBatchM1', 'B1'));
  check('no row on the server (batch really ended) is still detected', v === false);

  // 11. the full backup names the lists it could not read
  await pg.evaluate(() => { window.table = { tempAttendance: [{ id: 'A1' }] }; window.ensureOrdersArchiveLoaded = async () => {}; window.__dl = null; window.downloadFile = (n, body) => { window.__dl = JSON.parse(body); }; window.openAlertModal = o => { window.__alert = o; }; window.failReads = true; window.setTimeout = ((st) => (fn, ms, ...a) => st(fn, Math.min(ms || 0, 5), ...a))(window.setTimeout); });
  await pg.evaluate(() => downloadFullBackup());
  r = await pg.evaluate(() => ({ inc: window.__dl && window.__dl.incomplete && window.__dl.incomplete.keys.includes('tempAttendance'), alert: !!window.__alert }));
  check('a backup made while reads fail says it is incomplete (file + message)', r.inc && r.alert, r);
  await pg.evaluate(() => { window.failReads = false; window.__alert = null; window.__dl = null; });
  await pg.evaluate(() => downloadFullBackup());
  r = await pg.evaluate(() => ({ inc: !!(window.__dl && window.__dl.incomplete), rows: window.__dl && window.__dl.data.tempAttendance.length, alert: !!window.__alert }));
  check('a normal backup has no incomplete marker and holds the rows', !r.inc && r.rows === 1 && !r.alert, r);

  check('no page errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
