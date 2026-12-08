// Stubbed, signed-in browser test of "Mark absent" (Supabase ALWAYS stubbed; save() replaced so nothing is written anywhere).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
const OUT = '/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/absent';
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const check = (name, ok, extra) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); };

(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 1280, h: 900, dsf: 1 }, { n: 'phone', w: 390, h: 844, dsf: 2 }]) {
    console.log('\n=== ' + vp.n + ' ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dsf });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errors.push(m.text()); });
    await page.route('**/*.supabase.co/**', r => { if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); });
    await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
    // a signed-in Admin on Attendance -> Records -> Nuwan, November 2026. Nuwan checked in Mon-Fri Nov 2..12 only; Saman has one entry
    await page.evaluate(() => {
      window.__saved = []; window.save = async k => { window.__saved.push([k, JSON.parse(JSON.stringify(state[k]))]); return true; };
      window.print = () => {}; window.logActivity = () => {}; window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logOut = async () => {};
      state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state.printTemplates = { attendance: { showWorked: true } }; state.page = 'attendance'; state._navReplace = true;
      const rec = (n, d, t, hh) => ({ id: 'A-' + n + d + t, staffName: n, type: t, date: '2026-11-' + String(d).padStart(2, '0'), at: new Date(2026, 10, d, hh, 5).toISOString(), lat: null, lng: null });
      state.tempAttendance = [];
      [2, 3, 4, 5, 6, 9, 10, 11, 12].forEach(d => { state.tempAttendance.push(rec('Nuwan', d, 'in', 8), rec('Nuwan', d, 'out', d % 3 === 0 ? 19 : 17)); });
      state.tempAttendance.push(rec('Saman', 3, 'in', 8));
      state.attendanceAbsences = []; state.attendanceEditRequests = [];
      state._deferredLoaded = { tempAttendance: true, attendanceEditRequests: true, attendanceAbsences: true };
      state._attRecordsOpen = true; state._attRecordsStaff = 'Nuwan'; state._attRecordsMonth = '2026-11'; render();
    });
    await page.waitForSelector('[data-att-mark-absent]'); await page.waitForTimeout(1500);
    check('Mark absent button shows for Admin', true);
    await page.screenshot({ path: `${OUT}/1-report-before-${vp.n}.png` });

    // open the window: defaults = day after the last check-in -> end of month
    await page.click('[data-att-mark-absent]'); await page.waitForSelector('#form-att-absent'); await page.waitForTimeout(700);
    const def = await page.evaluate(() => ({ from: document.querySelector('[name=from]').value, to: document.querySelector('[name=to]').value, prev: document.getElementById('att-absent-preview').innerText, btnDisabled: document.getElementById('btn-att-absent-save').disabled }));
    check('default From = day after last check-in (2026-11-13)', def.from === '2026-11-13', def.from);
    check('default To = end of month (2026-11-30)', def.to === '2026-11-30', def.to);
    check('preview counts all 18 days (13..30)', /18 days/.test(def.prev), def.prev);
    await page.screenshot({ path: `${OUT}/2-modal-${vp.n}.png` });

    // Panel closing Rule: a click on the dim background must NOT close it and must keep the typed dates
    await page.fill('[name=from]', '2026-11-16');
    await page.mouse.click(5, 5); await page.waitForTimeout(200);
    const still = await page.evaluate(() => ({ open: !!document.getElementById('form-att-absent'), from: (document.querySelector('[name=from]') || {}).value }));
    check('outside click keeps the window open', still.open === true, still);
    check('typed date is still there', still.from === '2026-11-16', still.from);
    await page.fill('[name=from]', '2026-11-13');

    // skip weekends: 13..30 has 6 Sat/Sun days (14,15,21,22,28,29) -> 12 left
    await page.check('[name=skipSat]'); await page.check('[name=skipSun]');
    let prev = await page.evaluate(() => document.getElementById('att-absent-preview').innerText);
    check('skipping Sat+Sun gives 12 days and says 6 weekend days skipped', /12 days/.test(prev) && /6 weekend/.test(prev), prev);
    await page.uncheck('[name=skipSat]'); await page.uncheck('[name=skipSun]');

    // a range that includes a day with a real check-in skips it
    await page.fill('[name=from]', '2026-11-10'); prev = await page.evaluate(() => document.getElementById('att-absent-preview').innerText);
    check('days that already have a check-in are skipped (10,11,12)', /3 days? with a check-in skipped/.test(prev) && /day[s]? will be marked absent \(13\/11\/2026/.test(prev.replace(/\n/g, ' ')), prev);
    // bad range
    await page.fill('[name=from]', '2026-12-05'); prev = await page.evaluate(() => ({ t: document.getElementById('att-absent-preview').innerText, dis: document.getElementById('btn-att-absent-save').disabled }));
    check('From after To shows a message and disables Mark absent', /after the last date/.test(prev.t) && prev.dis, prev);
    // "To the end of the month" button follows the From date's month
    await page.fill('[name=from]', '2026-11-13'); await page.fill('[name=to]', '2026-11-20'); await page.click('#btn-att-absent-eom');
    check('"To the end of the month" sets 2026-11-30', (await page.inputValue('[name=to]')) === '2026-11-30');

    // Cancel closes, nothing saved
    await page.click('#btn-cancel-modal'); await page.waitForTimeout(150);
    check('Cancel closes the window and saves nothing', !(await page.$('#form-att-absent')) && (await page.evaluate(() => window.__saved.length)) === 0);

    // do it for real
    await page.waitForTimeout(700); await page.click('[data-att-mark-absent]'); await page.waitForSelector('#form-att-absent'); await page.waitForTimeout(700);
    await page.click('#btn-att-absent-save'); await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({ n: state.attendanceAbsences.length, dates: state.attendanceAbsences.map(a => a.date).sort(), who: [...new Set(state.attendanceAbsences.map(a => a.staffName))], by: [...new Set(state.attendanceAbsences.map(a => a.markedBy))], saved: window.__saved.map(x => x[0]), modal: state.modal, tempLen: state.tempAttendance.length, toast: (document.querySelector('.toast') || {}).innerText }));
    check('18 absent marks saved for Nuwan only, 13..30 Nov', after.n === 18 && after.dates[0] === '2026-11-13' && after.dates[17] === '2026-11-30' && after.who.length === 1 && after.who[0] === 'Nuwan', after.dates.length);
    check('saved the attendanceAbsences key (not tempAttendance)', after.saved.length === 1 && after.saved[0] === 'attendanceAbsences' && after.tempLen === 19, after.saved);
    check('window closed, marked by Admin', after.modal === null && after.by[0] === 'Admin');

    // the report lists them with a remove button; real days untouched
    await page.waitForTimeout(200);
    const rep = await page.evaluate(() => ({ pills: [...document.querySelectorAll('.pill')].filter(p => p.innerText === 'Absent').length, hint: (document.body.innerText.match(/\d+ days? marked absent this month/) || [])[0], del: document.querySelectorAll('[data-del-absent]').length }));
    check('report shows Absent rows (desktop table + phone cards both render)', rep.pills >= 18 && rep.del >= 18, rep);
    check('report says "18 days marked absent this month"', rep.hint === '18 days marked absent this month', rep.hint);
    await page.screenshot({ path: `${OUT}/3-report-after-${vp.n}.png`, fullPage: false });

    // the printed sheet
    await page.click('[data-att-print-staff]'); await page.waitForTimeout(500);
    const pr = await page.evaluate(() => { const a = document.getElementById('print-area'); const t = a.innerText; return { absentWords: [...a.querySelectorAll('tr')].filter(tr => (tr.querySelector('td[colspan="3"]') && /absent/i.test(tr.innerText))).length, summary: (t.match(/Days absent\s*\d+/i) || [])[0], present: (t.match(/Days present\s*\d+/i) || [])[0], rows: a.querySelectorAll('table')[1].querySelectorAll('tbody tr').length, name: (t.match(/Nuwan/) || [])[0] }; });
    check('print: 18 ABSENT rows, 30 rows for November', pr.absentWords === 18 && pr.rows === 30, pr);
    check('print summary: Days present 9, Days absent 18', /9$/.test(pr.present) && /18$/.test(pr.summary), [pr.present, pr.summary]);
    if (vp.n === 'desktop') {
      await page.emulateMedia({ media: 'print' });
      const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' } });
      fs.writeFileSync(`${OUT}/print-sheet.pdf`, pdf);
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      check('printed sheet fits ONE A4 page', pages === 1, pages);
      await page.emulateMedia({ media: 'screen' });
    }

    // a check-in on a marked day wins over the mark
    const win = await page.evaluate(() => { state.tempAttendance.push({ id: 'A-late', staffName: 'Nuwan', type: 'in', date: '2026-11-17', at: new Date(2026, 10, 17, 9, 0).toISOString() }); const h = attendancePrintHtml(attendancePrintData('Nuwan', '2026-11'), printTpl('attendance')); const d = document.createElement('div'); d.innerHTML = h; state.tempAttendance.pop(); return [...d.querySelectorAll('tr')].filter(tr => (tr.querySelector('td[colspan="3"]') && /absent/i.test(tr.innerText))).length; });
    check('a later check-in on a marked day shows the time, not Absent (17 left)', win === 17, win);

    // remove ONE mark (confirm window)
    await page.evaluate(() => render()); await page.waitForTimeout(900); const vis = await page.evaluate(() => ({ desk: getComputedStyle(document.querySelector('.rnd-desktop-table')).display, mob: getComputedStyle(document.querySelector('.rnd-mobile-cards')).display, printArea: getComputedStyle(document.getElementById('print-area')).display })); console.log('   layout at remove step', JSON.stringify(vis)); await page.screenshot({ path: `${OUT}/dbg-remove-${vp.n}.png` }); await page.click('[data-del-absent]:visible'); await page.waitForSelector('#overlay'); await page.waitForTimeout(500);
    await page.click('#btn-confirm-action'); await page.waitForTimeout(400);
    check('removing one mark leaves 17', (await page.evaluate(() => state.attendanceAbsences.length)) === 17);

    // clear the month from inside the window
    await page.waitForTimeout(700); await page.click('[data-att-mark-absent]'); await page.waitForSelector('#btn-att-absent-clear'); await page.waitForTimeout(600);
    await page.click('#btn-att-absent-clear'); await page.waitForTimeout(600);
    await page.click('#btn-confirm-action'); await page.waitForTimeout(400);
    check('"Remove them" clears the month (0 left)', (await page.evaluate(() => state.attendanceAbsences.length)) === 0);

    // blank again => the printed sheet is the OLD sheet (no Absent word, no summary item)
    await page.evaluate(() => printAttendanceSheet('Nuwan')); await page.waitForTimeout(300);
    const clean = await page.evaluate(() => { const t = document.getElementById('print-area').innerText; return { absent: /absent/i.test(t) }; });
    check('with no marks the sheet shows no Absent anywhere (unchanged look)', clean.absent === false, clean);

    // permission: a role with the switch OFF gets no button (checked on the report markup itself) but keeps Print
    const perm = await page.evaluate(() => {
      state.session = { name: 'Sub', role: 'Sub Admin', staffName: 'Sub' };
      state.userRoles = [{ name: 'Sub Admin', status: 'Active', permissions: { attendance_view_all: true, attendance_print: true, attendance_mark_absent: false } }];
      const off = renderAttendanceStaffReport('Nuwan');
      const canOff = can('attendance_mark_absent');
      state.userRoles = [{ name: 'Sub Admin', status: 'Active', permissions: { attendance_view_all: true, attendance_print: true, attendance_mark_absent: true } }];
      const on = renderAttendanceStaffReport('Nuwan');
      state.userRoles = [];   // no saved record: Sub Admin follows the default (on)
      const dflt = can('attendance_mark_absent');
      state.userRoles = [{ name: 'Packing', status: 'Active', permissions: {} }]; state.session = { name: 'P', role: 'Packing', staffName: 'P' };
      const packing = can('attendance_mark_absent');
      return { canOff, offMark: off.includes('data-att-mark-absent'), offPrint: off.includes('data-att-print-staff'), onMark: on.includes('data-att-mark-absent'), dflt, packing };
    });
    check('switch OFF -> no Mark absent button, Print still there', perm.canOff === false && perm.offMark === false && perm.offPrint === true, perm);
    check('switch ON -> button shows', perm.onMark === true);
    check('Sub Admin with no saved value gets it by default; Packing does not', perm.dflt === true && perm.packing === false, perm);
    await page.evaluate(() => { state.session = { name: 'P', role: 'Packing', staffName: 'P' }; openAttendanceAbsent('Nuwan'); });
    check('a role without the switch cannot open the window even by calling the function', (await page.evaluate(() => state.modal)) !== 'attabsent');

    check('no console errors', errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
