const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
const OUT = '/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/attall';
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); };
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 1280, h: 900 }, { n: 'phone', w: 390, h: 844 }]) {
    console.log('\n=== ' + vp.n + ' ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } }); const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errors.push(m.text()); });
    await page.route('**/*.supabase.co/**', r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
    await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
    await page.evaluate(() => {
      window.__printed = 0; window.print = () => { window.__printed++; };
      window.save = async () => true; window.logActivity = () => {}; window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logOut = async () => {};
      state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state.page = 'attendance'; state._navReplace = true;
      const rec = (n, d, t, hh, mm) => ({ id: 'A-' + n + d + t, staffName: n, type: t, date: '2026-11-' + String(d).padStart(2, '0'), at: new Date(2026, 10, d, hh, mm).toISOString() });
      state.tempAttendance = [];
      // Nuwan: d2 8:20-18:00 (nothing); d3 8:50 (late 20) - 17:30 (early 30); d4 8:00-20:00 (OT 120, worked 12h); d5 8:00 in, no out; d6 8:00-19:30 (OT 90)
      const N = (d, a, b) => { state.tempAttendance.push(rec('Nuwan', d, 'in', a[0], a[1])); if (b) state.tempAttendance.push(rec('Nuwan', d, 'out', b[0], b[1])); };
      N(2, [8, 20], [18, 0]); N(3, [8, 50], [17, 30]); N(4, [8, 0], [20, 0]); N(5, [8, 0], null); N(6, [8, 0], [19, 30]);
      state.tempAttendance.push(rec('Saman', 3, 'in', 8, 0), rec('Saman', 3, 'out', 18, 0));
      state.attendanceAbsences = [{ id: 'X1', staffName: 'Nuwan', date: '2026-11-09', markedBy: 'Admin', markedAt: '2026-11-10T00:00:00Z' }]; state.attendanceEditRequests = [];
      state.printTemplates = { attendance: { otRate: 500, showWorked: true } };
      state._deferredLoaded = { tempAttendance: true, attendanceEditRequests: true, attendanceAbsences: true };
      state._attRecordsOpen = true; state._attRecordsStaff = 'Nuwan'; state._attRecordsMonth = '2026-11'; render();
    });
    await page.waitForSelector('#att-sign-pos'); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const T = { ...printTpl('attendance'), showLate: true, showEarly: true, showWorked: true }; const d = attendancePrintData('Nuwan', '2026-11'); const dflt = attendancePrintHtml({ ...d, signPosition: 'X' }); const tot = attMonthTotals(d, T);
      const html = attendancePrintHtml({ ...d, signPosition: 'Operations Manager' }, T);
      const rows = html.split('</tr>').filter(x => /<td/.test(x)).map(tr => [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim())).filter(c => /^\d+$/.test(c[0]));
      return { dflt, tot, rows: rows.slice(0, 6), html, strip: document.querySelector('.att-totals') && document.querySelector('.att-totals').innerText.replace(/\s+/g, ' '), bodyH: document.querySelector('.data-table') ? document.querySelector('.data-table tbody').innerText.replace(/\s+/g, ' ') : '', cards: document.querySelector('.rnd-mobile-cards') ? document.querySelector('.rnd-mobile-cards').innerText.replace(/\s+/g, ' ') : '', ov: document.documentElement.scrollWidth > innerWidth };
    });
    const row = n => r.rows.find(x => x[0] === String(n));
    check('totals: present 5, absent 1', r.tot.present === 5 && r.tot.absent === 1, r.tot);
    check('worked total = 9h40+8h40+12h+0+11h30 = 41h50 (2510 min)', r.tot.worked === (580 + 520 + 720 + 690), r.tot.worked);
    check('late: 1 day, 20 min', r.tot.lateDays === 1 && r.tot.late === 20, [r.tot.lateDays, r.tot.late]);
    check('early: 1 day, 30 min', r.tot.earlyDays === 1 && r.tot.early === 30, [r.tot.earlyDays, r.tot.early]);
    check('OT total 210 min; pay 500/h = 1750', r.tot.ot === 210 && r.tot.pay === 1750, [r.tot.ot, r.tot.pay]);
    check('1 day with no out time', r.tot.noOutDays === 1);
    check('sheet row d4: worked 12 h, OT 2 h (120 min)', row(4) && row(4)[3] === '12 h' && row(4)[6] === '2 h (120 min)', row(4));
    check('sheet row d3: late 20 min, early 30 min', row(3) && row(3)[4] === '20 min' && row(3)[5] === '30 min', row(3));
    check('default sheet has NO Late / Early leave columns and no "no out time" summary line (owner: too much details)', !/>Late</.test(r.dflt) && !/>Early leave</.test(r.dflt) && !/Days with no out time/.test(r.dflt));
    check('sheet row d5: "No out time"', row(5) && row(5)[2] === 'No out time', row(5));
    check('sheet row d2 (8:20-18:00): no late / early / OT', row(2) && row(2)[4] === '—' && row(2)[5] === '—' && row(2)[6] === '—', row(2));
    check('summary has OT pay line', /OT pay[\s\S]*Rs\. 1,750\.00/.test(r.html));
    check('signature block: Signature, Date, Position + Operations Manager + NO employee line (owner, 2026-12-05)', /Authorised by/.test(r.html) && />Signature</.test(r.html) && />Date</.test(r.html) && />Position</.test(r.html) && /Operations Manager/.test(r.html) && !/Employee signature/.test(r.html));
    check('screen strip has the totals', /worked/i.test(r.strip) && /late/i.test(r.strip) && /overtime/i.test(r.strip) && /3 h 30 min \(210 min\)/.test(r.strip), r.strip);
    check('screen table shows OT and No out time', /2 h \(120 min\)/.test(vp.n === 'desktop' ? r.bodyH : r.cards) && /No out time/.test(vp.n === 'desktop' ? r.bodyH : r.cards));
    check('no sideways overflow', !r.ov);
    await page.screenshot({ path: `${OUT}/report-${vp.n}.png` });
    // position box: default, typing remembered per person, printed
    const def = await page.inputValue('#att-sign-pos'); check('position box starts with the sheet default', def === 'Operations Manager', def);
    await page.fill('#att-sign-pos', 'HR Manager');
    await page.evaluate(() => { render(); }); await page.waitForTimeout(300);
    check('typed position survives a redraw', (await page.inputValue('#att-sign-pos')) === 'HR Manager');
    await page.click('[data-att-print-staff]'); await page.waitForTimeout(800);
    const printed = await page.evaluate(() => ({ n: window.__printed, html: document.getElementById('print-area').innerHTML }));
    check('print called, sheet carries HR Manager', printed.n === 1 && /HR Manager/.test(printed.html) && !/Operations Manager/.test(printed.html.replace(/Operations Manager<\/option>/g, '')));
    // another person -> default again
    await page.evaluate(() => { state._attRecordsStaff = 'Saman'; render(); }); await page.waitForTimeout(400);
    check("another person starts again from the default", (await page.inputValue('#att-sign-pos')) === 'Operations Manager');
    await page.evaluate(() => { state._attRecordsStaff = 'Nuwan'; render(); }); await page.waitForTimeout(300);
    check('first person still remembers HR Manager', (await page.inputValue('#att-sign-pos')) === 'HR Manager');
    // PDF: one A4 page
    if (vp.n === 'desktop') {
      const sheetHtml = await page.evaluate(() => { const d = attendancePrintData('Nuwan', '2026-11'); return attendancePrintHtml(peSampleAttendance(), printTpl('attendance')); });
      const pp = await ctx.newPage(); await pp.setContent('<html><body style="margin:0"><div id="print-area">' + sheetHtml + '</div></body></html>');
      await pp.pdf({ path: `${OUT}/sample31.pdf`, format: 'A4', margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' } });
      const pdf = fs.readFileSync(`${OUT}/sample31.pdf`).toString('latin1'); const pages = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
      check('31-day sheet with signatures = ONE A4 page', pages === 1, pages);
      await pp.screenshot({ path: `${OUT}/sample31.png`, fullPage: true });
    }
    // summary of all staff
    await page.evaluate(() => { state._attRecordsStaff = null; state._attRecordsOpen = true; render(); }); await page.waitForSelector('#btn-att-sum-print'); await page.waitForTimeout(400);
    await page.fill('#att-sign-pos', 'Operations Manager');
    await page.click('#btn-att-sum-print'); await page.waitForTimeout(800);
    const sp = await page.evaluate(() => ({ n: window.__printed, t: document.getElementById('print-area').innerText.replace(/\s+/g, ' ') }));
    check('summary printed with both people, totals and signature block', sp.n === 2 && /Nuwan/.test(sp.t) && /Saman/.test(sp.t) && /Monthly attendance summary/.test(sp.t) && /Total/.test(sp.t) && /Authorised by/.test(sp.t) && /Operations Manager/.test(sp.t), sp.t.slice(0, 400));
    await page.screenshot({ path: `${OUT}/stafflist-${vp.n}.png` });
    // settings: rules respected
    const rr = await page.evaluate(() => { state.printTemplates = { attendance: { startTime: '09:00', endTime: '17:00', otFrom: '17:00', otNeeds: '18:30', otRate: 0 } }; const d = attendancePrintData('Nuwan', '2026-11'); const t = attMonthTotals(d); return { t, html: attendancePrintHtml(d) }; });
    check('custom times: nobody late after 09:00; OT counted from 17:00 when out >= 18:30', rr.t.lateDays === 0 && rr.t.ot === 330, rr.t);
    check('rate 0 -> no pay line', !/OT pay/.test(rr.html));
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  console.log(`\n${pass} passed, ${fail} failed`); await browser.close(); server.close();
})();
