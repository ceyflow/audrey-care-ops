// A list that this device has NOT loaded (or could not read) must never overwrite the shared list.
// Owner report, 2026-12-17: the attendance sheet lost 215 records (2 Nov - 11 Dec) and kept only what staff re-entered by edit request.
//
// ROOT CAUSES (all in the save / deferred-load path, found by reading the deployed code):
//   1. ensureDeferredKeysLoaded() treated a FAILED read (network error, lapsed sign-in) like "this key was never saved": it set the list to [],
//      marked it loaded and then SAVED that empty list, overwriting the real row.
//   2. mergeBeforeSave() writes the local list as it is when the device has no baseline yet, so a check-in / approval made before the list had
//      finished loading (the Attendance pages never wait for it) replaced the whole shared list with that one record.
//   3. An EMPTY local list is not "mergeable", so it was written as it is too.
// The real load / save / merge / kvSet code runs here against an in-memory app_data table (Supabase stubbed, nothing leaves the test).
// Run it against an older copy of index.html as well: `node deferred_wipe_test.js <folder with that index.html and assets/>`; the build of 2026-12-13 fails 12 checks, the build of 2026-12-17 (first fix) still fails C1, C2 and A4.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2] || path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f);
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[ext] || 'application/octet-stream' });
  r.end(fs.readFileSync(f));
});
let pass = 0, fail = 0;
const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const b = await chromium.launch();

  // mode: how the fake database answers a READ of the list under test
  //   'ok'      = normal
  //   'error'   = the request fails (network blip / lapsed sign-in): { error }
  //   'hidden'  = the row exists but the read comes back empty (row-level security while the sign-in has lapsed): { data:null, error:null }
  //   'flaky2'  = the first two reads fail, then it works
  async function boot(mode) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS'
      ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
      : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await pg.goto(`http://localhost:${port}/index.html`);
    await pg.waitForSelector('#app *');
    await pg.waitForTimeout(500);
    await pg.evaluate(mode => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {};
      const table = {}; window.__table = table; window.__mode = mode; window.__reads = 0; window.__writes = [];
      const old = []; for (let i = 0; i < 215; i++) old.push({ id: 'ATT-OLD' + i, staffName: 'Daham', type: i % 2 ? 'out' : 'in', date: '2026-11-' + String(2 + (i % 27)).padStart(2, '0'), at: '2026-11-02T03:00:00.000Z' });
      table.tempAttendance = old;
      table.attendanceAbsences = [{ id: 'ABS1', staffName: 'Daham', date: '2026-11-13' }, { id: 'ABS2', staffName: 'Daham', date: '2026-11-14' }];
      table.attendanceEditRequests = [{ id: 'REQ1', staffName: 'Daham', date: '2026-12-14', status: 'approved' }];
      supabaseClient.auth.getSession = async () => ({ data: { session: { user: { id: 'u1' } } } });
      supabaseClient.from = () => {
        const q = {};
        q.select = () => q; q.eq = (c, v) => { q._k = v; return q; }; q.delete = () => { q._op = 'del'; return q; };
        q.upsert = (row, opts) => { q._row = row; q._op = 'up'; q._opts = opts || {}; return q; };
        q.maybeSingle = async () => {
          window.__reads++;
          const m = window.__mode;
          if (q._k === 'tempAttendance' || q._k === 'attendanceAbsences') {
            if (m === 'error') return { data: null, error: { message: 'network' } };
            if (m === 'flaky2' && window.__reads <= 2) return { data: null, error: { message: 'network' } };
            if (m === 'hidden') return { data: null, error: null };
          }
          return { data: table[q._k] !== undefined ? { value: JSON.parse(JSON.stringify(table[q._k])) } : null, error: null };
        };
        q.then = (res, rej) => (async () => {
          if (q._op === 'up') {
            const exists = table[q._row.key] !== undefined;
            window.__writes.push({ key: q._row.key, ignoreDuplicates: !!q._opts.ignoreDuplicates, existed: exists, n: Array.isArray(q._row.value) ? q._row.value.length : null });
            if (!(q._opts.ignoreDuplicates && exists)) table[q._row.key] = JSON.parse(JSON.stringify(q._row.value));
          }
          if (q._op === 'del') delete table[q._k];
          return { error: null };
        })().then(res, rej);
        return q;
      };
      state.userRoles = [{ name: 'Staff', status: 'Active', pages: ['myattendance'], permissions: {} }];
      state.session = { name: 'Daham', role: 'Staff', staffName: 'Daham' };
      state.loaded = true; state._navReplace = true;
    }, mode);
    return { ctx, pg, errs };
  }
  const table = pg => pg.evaluate(() => ({ att: window.__table.tempAttendance, abs: window.__table.attendanceAbsences }));
  const newRec = () => ({ id: 'ATT-NEW1', staffName: 'Daham', type: 'in', date: '2026-12-17', at: '2026-12-17T02:55:00.000Z', lat: null, lng: null, accuracy: null });

  // A. the read FAILS while the Attendance page opens, then the person checks in
  console.log('\n=== A: a failed read must not wipe the list');
  {
    const { ctx, pg, errs } = await boot('error');
    await pg.evaluate(async () => { await ensureDeferredKeysLoaded(['tempAttendance']); });
    await pg.waitForTimeout(300);
    let t = await table(pg);
    check('A1 the shared list is untouched after a failed load (215 records)', t.att.length === 215, t.att.length);
    const loaded = await pg.evaluate(() => !!state._deferredLoaded.tempAttendance);
    check('A2 the device does NOT call the list loaded', loaded === false, loaded);
    await pg.evaluate(async rec => { state.tempAttendance = [rec, ...(state.tempAttendance || [])]; await save('tempAttendance'); }, newRec());
    t = await table(pg);
    check('A3 a check-in while the list cannot be read does NOT overwrite it (still 215)', t.att.length === 215 && t.att.every(r => r.id !== 'ATT-NEW1'), t.att.length);
    await pg.evaluate(() => { window.__mode = 'ok'; });
    await pg.evaluate(async () => { await save('tempAttendance'); });
    t = await table(pg);
    check('A4 once the list can be read again the check-in is saved ON TOP of the 215 (216)', t.att.length === 216 && t.att.some(r => r.id === 'ATT-NEW1') && t.att.some(r => r.id === 'ATT-OLD0'), t.att.length);
    check('A5 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // B. the row EXISTS but the read comes back empty (lapsed sign-in): seeding must never overwrite
  console.log('\n=== B: an empty read of an existing row must not wipe it');
  {
    const { ctx, pg, errs } = await boot('hidden');
    await pg.evaluate(async () => { await ensureDeferredKeysLoaded(['tempAttendance']); });
    await pg.waitForTimeout(300);
    let t = await table(pg);
    check('B1 the shared list is untouched (215)', t.att.length === 215, t.att.length);
    const w = await pg.evaluate(() => window.__writes.filter(x => x.key === 'tempAttendance'));
    check('B2 any seed write is insert-only (ignoreDuplicates), never an overwrite', w.every(x => x.ignoreDuplicates), w);
    await pg.evaluate(async rec => { state.tempAttendance = [rec, ...(state.tempAttendance || [])]; await save('tempAttendance'); }, newRec());
    t = await table(pg);
    check('B3 a check-in made while the row is hidden does not overwrite it (215)', t.att.length === 215, t.att.length);
    check('B4 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // C. a check-in / approval made BEFORE the list has loaded (nothing loaded, no baseline)
  console.log('\n=== C: saving before the list is loaded must merge, not replace');
  {
    const { ctx, pg, errs } = await boot('ok');
    await pg.evaluate(async rec => {
      // the Attendance pages draw at once and the list loads in the background: a quick tap lands first
      state.tempAttendance = [rec];
      await save('tempAttendance');
    }, newRec());
    const t = await table(pg);
    check('C1 the 215 are still there and the new check-in is added (216)', t.att.length === 216 && t.att.some(r => r.id === 'ATT-NEW1') && t.att.some(r => r.id === 'ATT-OLD214'), t.att.length);
    const st = await pg.evaluate(() => ({ loaded: !!state._deferredLoaded.tempAttendance, n: state.tempAttendance.length }));
    check('C2 the screen shows the full list too', st.loaded && st.n === 216, st);
    check('C3 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // D. an EMPTY local list with nothing loaded never overwrites
  console.log('\n=== D: an empty list that was never loaded must not be written');
  {
    const { ctx, pg, errs } = await boot('ok');
    await pg.evaluate(async () => { state.attendanceAbsences = []; delete _syncBaseline.attendanceAbsences; state._deferredLoaded = {}; await save('attendanceAbsences'); });
    const t = await table(pg);
    check('D1 the 2 absence marks are untouched', t.abs.length === 2, t.abs.length);
    check('D2 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // E. deleting the LAST record on purpose must still work
  console.log('\n=== E: a real "delete everything" still saves');
  {
    const { ctx, pg, errs } = await boot('ok');
    await pg.evaluate(async () => {
      await ensureDeferredKeysLoaded(['attendanceAbsences']);
      state.attendanceAbsences = [];
      await save('attendanceAbsences');
    });
    const t = await table(pg);
    check('E1 the list is really emptied when the person deletes every record', Array.isArray(t.abs) && t.abs.length === 0, t.abs);
    check('E2 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // F. a failed load heals itself
  console.log('\n=== F: a failed load is retried and recovers');
  {
    const { ctx, pg, errs } = await boot('flaky2');
    await pg.evaluate(async () => { await ensureDeferredKeysLoaded(['tempAttendance']); });
    let st = await pg.evaluate(() => ({ loaded: !!state._deferredLoaded.tempAttendance, n: (state.tempAttendance || []).length }));
    check('F1 first try fails: not loaded, the shared list untouched', !st.loaded && (await table(pg)).att.length === 215, st);
    // the page retries by itself (about every 8 s); wait for it, up to 40 s
    for (let i = 0; i < 40 && !(await pg.evaluate(() => !!state._deferredLoaded.tempAttendance)); i++) await pg.waitForTimeout(1000);
    st = await pg.evaluate(() => ({ loaded: !!state._deferredLoaded.tempAttendance, n: (state.tempAttendance || []).length }));
    check('F2 it retried by itself and now shows all 215', st.loaded && st.n === 215, st);
    check('F3 no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
