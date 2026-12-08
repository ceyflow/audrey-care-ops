// Customer tracking page: the animated "hero parcel" scene (TkHero). Real page code, Supabase stubbed.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const ext = path.extname(f); r.writeHead(200, { 'content-type': ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.json' ? 'application/json' : ext === '.png' ? 'image/png' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 260) : '')); };
const stub = r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port; const b = await chromium.launch();
  async function open(opts) {
    const ctx = await b.newContext({ viewport: { width: 420, height: 900 }, serviceWorkers: 'block', ...(opts || {}) }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await pg.route('**/*.supabase.co/**', stub);
    await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForSelector('#app *'); await pg.waitForTimeout(500);
    return { pg, errs, ctx };
  }
  const show = (pg, o) => pg.evaluate(o => { state.trackMode = true; state._publicOrder = o; state._tkSeenId = null; render(); }, o);
  const base = { id: 'O1', orderNumber: 'SO1', customer: 'Alpha Hotel', courierService: 'AC Delivery', courierNumber: '' };
  const { pg, errs } = await open();

  // ---- A. the story clock (pure function)
  const tm = await pg.evaluate(() => { const T = TkHero.timeFor;
    return { r0: T('received', 0), r5: T('received', 5), p0: T('packing', 0), p5: T('packing', 6), c0: T('checking', 0), t0: T('transit', 0), t9: T('transit', 9), s9: T('transit-still', 9), d0: T('delivered', 0), d20: T('delivered', 20), still: T('transit', 3, true), stillD: T('delivered', 3, true) }; });
  check('A: received starts at 0; packing pans in from the desk (t = 1.65); checking from 4.05; transit from 6.45; delivered from 8.85', tm.r0.t === 0 && Math.abs(tm.p0.t - 1.65) < 1e-6 && Math.abs(tm.c0.t - 4.05) < 1e-6 && Math.abs(tm.t0.t - 6.45) < 1e-6 && Math.abs(tm.d0.t - 8.85) < 1e-6, [tm.r0.t, tm.p0.t, tm.c0.t, tm.t0.t, tm.d0.t]);
  check('A: stages 0-2 loop inside their own window with a fade between loops', tm.r5.t >= .05 && tm.r5.t <= 2.4 && tm.p5.t >= 2.45 && tm.p5.t <= 4.8, [tm.r5, tm.p5]);
  check('A: transit keeps DRIVING (distance grows); returned / not-at-home parks the truck instead', tm.t9.driving === true && tm.t9.dist > 0 && !tm.s9.driving && tm.s9.still === true, [tm.t9, tm.s9]);
  check('A: delivered ends on the resting picture and then only idles', tm.d20.t === 11.95 && tm.d20.idle > 0, tm.d20);
  check('A: reduced-motion poses are fixed pictures of the stage', tm.still.t === 8.45 && tm.stillD.t === 11.95, [tm.still, tm.stillD]);

  // ---- B. every scene key draws, with the logo and the right aria label
  for (const [key, o] of [['received', { ...base, stage: 0 }], ['packing', { ...base, stage: 1 }], ['checking', { ...base, stage: 2 }], ['transit', { ...base, stage: 3 }], ['transit-still', { ...base, stage: 3, deliveryOutcome: 'Returned' }], ['delivered', { ...base, stage: 3, deliveryOutcome: 'Delivered' }]]) {
    await show(pg, o); await pg.waitForTimeout(250);
    const r = await pg.evaluate(() => { const s = document.getElementById('tk-hero-svg'); return { key: s && s.getAttribute('data-key'), n: s ? s.querySelectorAll('*').length : 0, logo: s ? s.querySelectorAll('image[href="assets/brand/dallin-logo.png"]').length : 0, label: s && s.getAttribute('aria-label'), box: s && s.parentElement.getBoundingClientRect().width }; });
    check('B: ' + key + ' draws the scene (shapes, the Dallin logo on the parcel and the truck, a label)', r.key === key && r.n > 150 && r.logo >= 3 && /Animation/.test(r.label || ''), r);
  }

  // ---- C. it really moves, and a redraw does not restart it
  await show(pg, { ...base, stage: 3 }); await pg.waitForTimeout(2500);
  const m1 = await pg.evaluate(() => { const s = document.getElementById('tk-hero-svg'); return { road: [...s.querySelectorAll('g[transform]')].map(g => g.getAttribute('transform')).join('|'), t0: TkHero.clockStart() }; });
  await pg.waitForTimeout(400);
  const m2 = await pg.evaluate(() => { const s = document.getElementById('tk-hero-svg'); return { road: [...s.querySelectorAll('g[transform]')].map(g => g.getAttribute('transform')).join('|'), t0: TkHero.clockStart() }; });
  check('C: the truck scene keeps moving (road / trees / wheels change between frames)', m1.road !== m2.road);
  await pg.evaluate(() => { window.__old = document.getElementById('tk-hero-svg'); render(); });
  const re = await pg.evaluate(() => ({ same: window.__old === document.getElementById('tk-hero-svg'), t0: TkHero.clockStart(), n: document.getElementById('tk-hero-svg').querySelectorAll('*').length }));
  check('C: a redraw (the page rebuilds on every poll) gives a fresh SVG but the SAME clock, so nothing restarts', !re.same && re.t0 === m2.t0 && re.n > 150, [re, m2.t0]);
  await show(pg, { ...base, stage: 3, deliveryOutcome: 'Delivered' }); await pg.waitForTimeout(200);
  const chg = await pg.evaluate(() => TkHero.clockStart());
  check('C: when the order moves to another stage the clock restarts (it pans in from the station before)', chg !== m2.t0);

  // ---- D. leaving the tracking page stops the loop cleanly
  await pg.evaluate(() => { state.trackMode = false; state._publicOrder = null; render(); });
  await pg.waitForTimeout(400);
  check('D: after leaving the tracking page nothing is left running or broken', await pg.evaluate(() => !document.getElementById('tk-hero-svg')));

  // ---- E. phone width: scene fits the card, no sideways scroll
  await show(pg, { ...base, stage: 1 }); await pg.waitForTimeout(300);
  const w = await pg.evaluate(() => { const sc = document.querySelector('.tk-scene').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, w: Math.round(sc.width), h: Math.round(sc.height) }; });
  check('E: no sideways scroll; scene keeps its 5:3 shape', w.sw <= w.cw && Math.abs(w.w / w.h - 400 / 240) < .05, w);
  check('no page errors', errs.length === 0, errs);

  // ---- F. reduced motion: one still picture, no loop
  const rm = await open({ reducedMotion: 'reduce' });
  await show(rm.pg, { ...base, stage: 3, deliveryOutcome: 'Delivered' }); await rm.pg.waitForTimeout(300);
  const a1 = await rm.pg.evaluate(() => [...document.getElementById('tk-hero-svg').querySelectorAll('g[transform]')].map(g => g.getAttribute('transform')).join('|'));
  await rm.pg.waitForTimeout(600);
  const a2 = await rm.pg.evaluate(() => [...document.getElementById('tk-hero-svg').querySelectorAll('g[transform]')].map(g => g.getAttribute('transform')).join('|'));
  check('F: with reduced motion the scene is a still picture (nothing changes over time)', a1 === a2 && a1.length > 100);
  check('F: no page errors', rm.errs.length === 0, rm.errs);

  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); server.close(); process.exit(fail ? 1 : 0);
})();
