// Order and complaint photos must never be auto-deleted while the record is still open — they only age out once it's closed / completed
// (owner, 2026-12-18: every complaint's photos and most archived orders' photos had silently vanished; the sweep used to count 7 days from
// the UPLOAD date regardless of whether the record was still being worked). Runs the REAL sweepExpiredPhotos against an in-memory Storage.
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
    window.removed = []; window.BACKEND_CONFIGURED = true;
    supabaseClient.storage = { from: () => ({ remove: async (paths) => { window.removed.push(...paths); return { error: null }; } }) };
    const days = n => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
    state.orders = [
      { id: 'O1', photo: 'https://x/storage/v1/object/public/order-photos/O1/a.jpg', photoUploadedAt: days(30), completedAt: null }, // still open, upload is old -> must survive
      { id: 'O2', photo: 'https://x/storage/v1/object/public/order-photos/O2/a.jpg', photoUploadedAt: days(30), completedAt: days(2) }, // completed recently -> must survive (not 7 days since completion yet)
      { id: 'O3', photo: 'https://x/storage/v1/object/public/order-photos/O3/a.jpg', photoUploadedAt: days(30), completedAt: days(10) }, // completed 10 days ago -> expires now
    ];
    state.complaints = [
      { id: 'C1', photos: [{ url: 'https://x/storage/v1/object/public/complaint-photos/C1/a.jpg', uploadedAt: days(30) }], status: 'In Progress', closedAt: null }, // still open, old upload -> must survive
      { id: 'C2', photos: [{ url: 'https://x/storage/v1/object/public/complaint-photos/C2/a.jpg', uploadedAt: days(30) }], status: 'Closed', closedAt: days(2) }, // closed recently -> must survive
      { id: 'C3', photos: [{ url: 'https://x/storage/v1/object/public/complaint-photos/C3/a.jpg', uploadedAt: days(30) }], status: 'Closed', closedAt: days(10) }, // closed 10 days ago -> expires now
      { id: 'C4', photos: ['https://x/storage/v1/object/public/complaint-photos/C4/legacy.jpg'], status: 'Closed', closedAt: days(100) }, // legacy string photo, even long closed -> never swept (age unknown)
    ];
  });
  const r = await pg.evaluate(async () => await sweepExpiredPhotos());
  const after = await pg.evaluate(() => ({
    o1: !!state.orders.find(o => o.id === 'O1').photo, o2: !!state.orders.find(o => o.id === 'O2').photo, o3: !!state.orders.find(o => o.id === 'O3').photo,
    c1: state.complaints.find(c => c.id === 'C1').photos.length, c2: state.complaints.find(c => c.id === 'C2').photos.length,
    c3: state.complaints.find(c => c.id === 'C3').photos.length, c4: state.complaints.find(c => c.id === 'C4').photos.length,
    removed: window.removed,
  }));
  check('a still-open order keeps its photo however old the upload', after.o1 === true);
  check('an order completed only 2 days ago keeps its photo', after.o2 === true);
  check('an order completed 10 days ago has its photo cleared', after.o3 === false);
  check('a still-open complaint keeps its photo however old the upload', after.c1 === 1);
  check('a complaint closed only 2 days ago keeps its photo', after.c2 === 1);
  check('a complaint closed 10 days ago has its photo removed', after.c3 === 0);
  check('a legacy string photo on a long-closed complaint is never swept', after.c4 === 1);
  check('exactly the two expired files were deleted from storage', after.removed.length === 2 && after.removed.some(p => p.includes('O3')) && after.removed.some(p => p.includes('C3')), after.removed);
  check('the function reports both collections changed', r.orders === true && r.complaints === true, r);
  check('no page errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
