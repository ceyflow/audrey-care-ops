// Customer feedback windows: Sinhala + English together, section headings, 1-5 rating buttons, "other products" box, bilingual print (owner, 2026-12-09).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOTS || '/tmp/feedback_bi_shots';
fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const FONT_DIR = process.env.SI_FONT_DIR || '';   // optional: a folder with noto-sans-sinhala-sinhala-<weight>-normal.woff2 so screenshots show Sinhala letters
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = p.startsWith('/__si/') && FONT_DIR ? path.join(FONT_DIR, p.slice(6)) : path.join(ROOT, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let pass = 0, fail = 0;
const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : '  -> ' + JSON.stringify(x))); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 900, h: 900, dsf: 2 }, { n: 'phone', w: 390, h: 844, dsf: 2 }]) {
    console.log('\n=== ' + vp.n + ' ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dsf });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await page.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(600);
    if (FONT_DIR) await page.addStyleTag({ content: [400, 500, 600, 700].map(w => `@font-face{font-family:'Noto Sans Sinhala';font-weight:${w};src:url(/__si/noto-sans-sinhala-sinhala-${w}-normal.woff2) format('woff2');}`).join('') });
    await page.evaluate(() => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.print = () => {};
      window.__saved = []; window.save = async k => { window.__saved.push(k); return true; };
      state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state._navReplace = true; state.page = 'customerfeedback'; state.gmpLogEntries = [];
    });
    const open = async id => { await page.evaluate(id => { closeModal(); openModal('gmplog:' + id + ':new'); }, id); await page.waitForSelector('.gf-band'); await page.waitForTimeout(700); };

    // ---- survey
    await open('customerSurvey');
    const sv = await page.evaluate(() => {
      const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
      return {
        title: q('.gf-band h2').innerText, kick: q('.gf-kick').innerText,
        sections: qa('.gf-sec').map(x => x.innerText.replace(/\s+/g, ' ').trim()),
        chips: qa('.gf-chip').length, chipText: q('.gf-chip').innerText.replace(/\s+/g, ' ').trim(),
        other: !!q('#gf-otherProducts'), otherPh: (q('#gf-otherProducts') || {}).placeholder || '',
        rows: qa('.gf-row-rate').length, btns: qa('.gf-row-rate .gf-dd').length, selects: qa('select.gf-rate').length,
        prog: q('.gf-prog-t').innerText.replace(/\s+/g, ' '), scale: 5,
        buttons: qa('.gf-foot .btn').map(x => x.innerText.replace(/\s+/g, ' ').trim()), overflowX: q('.gf-modal').scrollWidth > q('.gf-modal').clientWidth + 1,
      };
    });
    check('window title stays English only (only the questions carry Sinhala)', !/[\u0D80-\u0DFF]/.test(sv.title) && /Customer Satisfaction Survey/.test(sv.title), sv.title);
    check('kicker is English only', /customer feedback/i.test(sv.kick) && !/[\u0D80-\u0DFF]/.test(sv.kick), sv.kick);
    check('section headings are drawn (Customer details, Your comments), English only', sv.sections.length === 2 && sv.sections[0].toLowerCase() === 'customer details' && sv.sections[1].toLowerCase() === 'your comments', sv.sections);
    check('10 product chips, English only', sv.chips === 10 && sv.chipText === 'Shampoo', sv.chipText);
    check('"Other products" typing box exists, English placeholder', sv.other && sv.otherPh === 'Type here', sv.otherPh);
    check('10 rating rows, each with ONE dropdown (design 3) over a hidden select', sv.rows === 10 && sv.btns === 10 && sv.selects === 10, sv);
    check('progress line English only', /^0 of 10 answered$/.test(sv.prog.trim()), sv.prog);
    check('footer buttons English only', sv.buttons.every(b => !/[\u0D80-\u0DFF]/.test(b)) && sv.buttons.some(b => b === 'Cancel') && sv.buttons.some(b => b === 'Add entry'), sv.buttons);
    const qs = await page.evaluate(() => [...document.querySelectorAll('.gf-row-rate .gf-row-l')].map(x => x.innerText.replace(/\s+/g, ' ')));
    check('all 10 survey questions show Sinhala over English', qs.length === 10 && qs.every(q => /[\u0D80-\u0DFF]/.test(q) && /How |Did the |Overall/.test(q)), qs.slice(0, 2));
    check('no sideways scroll', !sv.overflowX);
    await page.screenshot({ path: `${OUT}/survey-top-${vp.n}.png` });

    // answer through the dropdown: row 1 = 5, row 4 = 3; the hidden select + the shown text + progress follow; "Clear answer" empties it
    const pick = async (i, v) => { await page.click('#gf-ratings-' + i + ' ~ .gf-dd'); await page.waitForSelector('.gf-rpop'); await page.click('.gf-rpop [data-gf-pick="' + v + '"]'); await page.waitForSelector('.gf-rpop', { state: 'detached' }); };
    await pick(0, 5); await pick(3, 3);
    let ans = await page.evaluate(() => ({ a: document.querySelector('#gf-ratings-0').value, b: document.querySelector('#gf-ratings-3').value, t0: document.querySelector('#gf-ratings-0 ~ .gf-dd').innerText.replace(/\s+/g, ' ').trim(), t3: document.querySelector('#gf-ratings-3 ~ .gf-dd').innerText.replace(/\s+/g, ' ').trim(), t1: document.querySelector('#gf-ratings-1 ~ .gf-dd').innerText.trim(), prog: document.querySelector('.gf-prog-t').innerText.replace(/\s+/g, ' ') }));
    check('dropdown sets the rating (5 and 3), shows "5 · Excellent" / "3 · Satisfactory", empty row says Select, progress 2 of 10', ans.a === '5' && ans.b === '3' && ans.t0 === '5 · Excellent' && ans.t3 === '3 · Satisfactory' && ans.t1 === 'Select' && /2 of 10/.test(ans.prog), ans);
    await page.click('#gf-ratings-0 ~ .gf-dd'); await page.waitForSelector('.gf-rpop');
    const menu = await page.evaluate(() => ({ opts: [...document.querySelectorAll('.gf-rpop .gf-ropt')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), sel: (document.querySelector('.gf-rpop .gf-ropt.on') || {}).innerText, inView: (() => { const r = document.querySelector('.gf-rpop').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })() }));
    check('list shows 5..1 with words + Clear answer, current one marked, fully on screen', menu.opts.join('|') === '5 · Excellent|4 · Good|3 · Satisfactory|2 · Needs Improvement|1 · Poor|Clear answer' && /5/.test(menu.sel || '') && menu.inView, menu);
    await page.keyboard.press('Escape'); check('Escape closes the list and keeps the window open', !(await page.$('.gf-rpop')) && !!(await page.$('.gf-modal')));
    await page.click('#gf-ratings-0 ~ .gf-dd'); await page.mouse.click(5, 5); await page.waitForTimeout(150);
    check('an outside click closes only the list (typed window stays)', !(await page.$('.gf-rpop')) && !!(await page.$('.gf-modal')));
    await page.click('#gf-ratings-3 ~ .gf-dd'); await page.click('.gf-rpop [data-gf-pick=""]'); await page.waitForTimeout(100);
    check('Clear answer empties it', (await page.evaluate(() => document.querySelector('#gf-ratings-3').value)) === '' && (await page.evaluate(() => document.querySelector('#gf-ratings-3 ~ .gf-dd').innerText.trim())) === 'Select');
    await page.evaluate(() => render()); await page.waitForTimeout(150);
    check('a redraw keeps the answer shown in the dropdown', (await page.evaluate(() => document.querySelector('#gf-ratings-0 ~ .gf-dd').innerText.replace(/\s+/g, ' ').trim())) === '5 · Excellent');

    // fill and save; the saved record keeps English values and the extra text
    await page.fill('#gf-customerName', 'Hotel Lanka'); await page.fill('#gf-otherProducts', 'Hair mask, Lip balm');
    await page.evaluate(() => { document.querySelector('#gf-products-0').click(); document.querySelector('#gf-products-3').click(); });
    await page.fill('#gf-likedMost', 'සුවඳ ගොඩක් හොඳයි');
    await page.evaluate(() => document.getElementById('form-gmp-log').requestSubmit()); await page.waitForTimeout(500);
    const rec = await page.evaluate(() => { const e = state.gmpLogEntries[0]; return e && { def: e.defId, d: e.data }; });
    check('saved: customer, extra products text, ticks, rating 5 on question 1, Sinhala comment kept', rec && rec.def === 'customerSurvey' && rec.d.customerName === 'Hotel Lanka' && rec.d.otherProducts === 'Hair mask, Lip balm' && rec.d.products['0'] === true && rec.d.products['3'] === true && rec.d.ratings['0'] === '5' && rec.d.likedMost === 'සුවඳ ගොඩක් හොඳයි', rec);
    check('section headings are not saved as data', rec && !('s1' in rec.d) && !('s2' in rec.d), rec && Object.keys(rec.d));

    // reopen to edit: values restored
    const id = await page.evaluate(() => state.gmpLogEntries[0].id);
    await page.evaluate(id => { closeModal(); openModal('gmplog:customerSurvey:' + id); }, id); await page.waitForSelector('.gf-band'); await page.waitForTimeout(500);
    const ed = await page.evaluate(() => ({ other: document.querySelector('#gf-otherProducts').value, r0: document.querySelector('#gf-ratings-0').value, lit: (document.querySelector('#gf-ratings-0 ~ .gf-dd') || {innerText:''}).innerText.replace(/\s+/g,' ').trim(), chk: document.querySelector('#gf-products-3').checked }));
    check('editing shows the saved extra text, rating shown in the dropdown and ticks', ed.other === 'Hair mask, Lip balm' && ed.r0 === '5' && ed.lit === '5 · Excellent' && ed.chk, ed);

    // print: bilingual form text
    const html = await page.evaluate(() => gmpLogFormHtml(gmpLogDefById('customerSurvey'), state.gmpLogEntries[0].data, state.gmpLogEntries[0].at));
    check('printed survey: questions carry Sinhala, rating word / title / section stay English, other products printed', /Customer Satisfaction Survey/.test(html) && /How satisfied are you with the overall quality[^<]*\/ නිෂ්පාදනයේ/.test(html) && /5 - Excellent/.test(html) && !/5 - Excellent \//.test(html) && /Hair mask, Lip balm/.test(html) && /Customer details</.test(html), html.slice(0, 200));

    // ---- complaint
    await open('complaintRecord');
    const cp = await page.evaluate(() => {
      const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
      return { title: q('.gf-band h2').innerText, sections: qa('.gf-sec').map(x => x.innerText.replace(/\s+/g, ' ').trim()), labels: qa('.gf-grid .field > label').map(x => x.innerText.replace(/\s+/g, ' ').trim()), yes: qa('.gf-b.y').map(x => x.innerText.trim()), opts: qa('#gf-validity option').map(o => o.textContent.trim()), optVals: qa('#gf-validity option').map(o => o.value), overflowX: q('.gf-modal').scrollWidth > q('.gf-modal').clientWidth + 1 };
    });
    check('complaint window title English only', !/[\u0D80-\u0DFF]/.test(cp.title) && /Customer Complaint Record/.test(cp.title), cp.title);
    check('complaint has 3 English section headings: Complaint details, Investigation, Actions', cp.sections.join('|').toLowerCase() === 'complaint details|investigation|actions', cp.sections);
    check('every complaint label has Sinhala', cp.labels.length === 14 - 0 && cp.labels.every(l => /[඀-෿]/.test(l)), cp.labels.filter(l => !/[඀-෿]/.test(l)));
    check('Yes / No button English only', cp.yes.length === 1 && cp.yes[0] === 'Yes', cp.yes);
    check('Validity options stay English', cp.opts.join() === '—,Critical,Non-critical,Alert' && cp.optVals.join() === ',Critical,Non-critical,Alert', { o: cp.opts, v: cp.optVals });
    check('no sideways scroll in the complaint window', !cp.overflowX);
    await page.screenshot({ path: `${OUT}/complaint-top-${vp.n}.png` });
    await page.fill('#gf-complaint', 'සුවඳ අඩුයි'); await page.selectOption('#gf-validity', 'Critical');
    await page.evaluate(() => document.getElementById('form-gmp-log').requestSubmit()); await page.waitForTimeout(500);
    const cr = await page.evaluate(() => { const e = state.gmpLogEntries.find(x => x.defId === 'complaintRecord'); return e && e.data; });
    check('complaint saved with English validity value and the Sinhala text', cr && cr.validity === 'Critical' && cr.complaint === 'සුවඳ අඩුයි' && !('s1' in cr), cr);

    // ---- other Documents windows are untouched (English only, dropdown ratings absent)
    await open('vehicleInspection');
    const vi = await page.evaluate(() => ({ bi: !!document.querySelector('.gf-bi'), hasSi: /[඀-෿]/.test(document.querySelector('.gf-modal').innerText), kick: document.querySelector('.gf-kick').innerText }));
    check('other Documents windows stay English only', !vi.bi && !vi.hasSi, vi);
    check('no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
