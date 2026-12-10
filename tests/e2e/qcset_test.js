const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
const OUT = '/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/qcset';
fs.mkdirSync(OUT, { recursive: true });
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
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 1280, h: 900, dsf: 1 }, { n: 'phone', w: 390, h: 844, dsf: 2 }]) {
    console.log('\n=== ' + vp.n + ' ===');
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dsf });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await page.route('**/*.supabase.co/**', r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    });
    await page.goto(`http://localhost:${port}/index.html`);
    await page.waitForSelector('#app *');
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.print = () => {};
      window.__saved = []; window.save = async k => { window.__saved.push(k); return true; };
      state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state._navReplace = true;
      state.blendBatches = [{ id: 'B1', batchNo: 'BLD-1212', product: 'Air Freshener', recipeName: 'Air Freshener — Version 3', qty: '1212 kg', machine: 'Machine 1', priority: 'Medium', stageKey: 'qc2', stage: 3, createdAt: new Date().toISOString(), variations: [], history: [{ stageKey: 'qc2', at: new Date().toISOString(), by: 'V' }],
        qc: { qc1: { ph: '7.1', viscosity: '4000', notes: '', checks: { color: true }, by: 'A', at: new Date().toISOString() }, qc2: { ph: '9.9', viscosity: '123', notes: 'old', checks: { weight: true }, by: 'A', at: new Date().toISOString() } } }];
      snapshotBaseline('blendBatches');
      state.page = 'blending'; openModal('blend:B1');
    });
    await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click()));
    await page.waitForTimeout(1200);

    // ---- A. QC cards
    const qc = await page.evaluate(() => {
      const out = {};
      document.querySelectorAll('.bw-qc').forEach(c => {
        const r = c.getBoundingClientRect();
        out[c.dataset.qcKey] = { ph: !!c.querySelector('[name$="_ph"]'), visc: !!c.querySelector('[name$="_viscosity"]'), checks: [...c.querySelectorAll('.qc-chk')].map(l => { const b = l.getBoundingClientRect(); return { t: l.innerText.trim(), inside: b.right <= r.right + 0.5 && b.left >= r.left - 0.5 }; }), hscroll: c.scrollWidth > c.clientWidth + 1 };
      });
      return out;
    });
    check('1st QC keeps pH + Viscosity and its 3 checkboxes', qc.qc1.ph && qc.qc1.visc && qc.qc1.checks.map(c => c.t).join() === 'Viscosity,Color,Fragrance', qc.qc1);
    check('2nd QC has NO pH / Viscosity boxes, only its 4 checkboxes', !qc.qc2.ph && !qc.qc2.visc && qc.qc2.checks.map(c => c.t).join() === 'Weight,Hand Print Code,Insert and Lid,QC Sticker', qc.qc2);
    check('every checkbox sits inside its card (nothing cut off, no sideways scroll)', Object.values(qc).every(c => c.checks.every(x => x.inside) && !c.hscroll), qc);
    await page.evaluate(() => { const c = document.querySelector('[data-qc-key="qc2"]'); c.scrollIntoView({ block: 'center' }); });
    await page.screenshot({ path: `${OUT}/qc2-${vp.n}.png` });
    // saving keeps the old pH / viscosity of the 2nd QC and stores a tick
    await page.evaluate(() => { document.querySelector('[name="qc_qc2_chk_qcSticker"]').click(); document.getElementById('form-blend-edit').requestSubmit(); });
    await page.waitForTimeout(600);
    const sv = await page.evaluate(() => { const q = state.blendBatches[0].qc.qc2; return { ph: q.ph, v: q.viscosity, w: q.checks.weight, s: q.checks.qcSticker }; });
    check('Save keeps the hidden 2nd QC readings and stores the new tick', sv.ph === '9.9' && sv.v === '123' && sv.w === true && sv.s === true, sv);

    // ---- footer balance
    await page.evaluate(() => { closeModal(); openModal('blend:B1'); });
    await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click()));
    await page.waitForTimeout(900);
    const ft = await page.evaluate(() => {
      const f = document.querySelector('.bw-footer'); const bs = [...f.querySelectorAll('.btn')].map(b => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim().replace(/\s+/g, ' '), top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width) }; });
      const fr = f.getBoundingClientRect();
      return { bs, rows: (() => { const cs = []; bs.forEach(b => { const c = b.top + 17; if (!cs.some(x => Math.abs(x - c) < 14)) cs.push(c); }); return cs.length; })(), right: Math.round(fr.right), left: Math.round(fr.left) };
    });
    if (vp.n === 'desktop') check('desktop footer: all buttons on ONE row', ft.rows === 1, ft);
    else check('phone footer: two balanced rows (3 small buttons, then next stage + Save)', ft.rows === 2, ft);
    await page.evaluate(() => { document.querySelector('.bw-footer').scrollIntoView(); });
    await page.screenshot({ path: `${OUT}/footer-${vp.n}.png` });

    // ---- B. Settings panel
    await page.evaluate(() => { closeModal(); state.page = 'settings'; state._settingsOpenPanel = 'settings-qc-checklists'; state._qcCfgDraft = null; render(); });
    await page.waitForSelector('#form-qc-checklists');
    await page.waitForTimeout(500);
    const p0 = await page.evaluate(() => ({ cards: document.querySelectorAll('.qcc-card').length, q1: [...document.querySelectorAll('[data-qcc-card="qc1"] [data-qcc-label]')].map(i => i.value), q2: [...document.querySelectorAll('[data-qcc-card="qc2"] [data-qcc-label]')].map(i => i.value), rd: ['qc1', 'qc2', 'qc3'].map(k => document.querySelector(`[data-qcc-readings="${k}"]`).checked) }));
    check('Settings -> QC checklists lists the 3 stages with their current boxes and switches', p0.cards === 3 && p0.q2.join() === 'Weight,Hand Print Code,Insert and Lid,QC Sticker' && p0.rd.join() === 'true,false,true', p0);
    await page.screenshot({ path: `${OUT}/settings-${vp.n}.png`, fullPage: false });
    // edit: rename Weight, add one, remove QC Sticker, move the new one up, switch 1st QC readings off
    await page.fill('[data-qcc-label^="qc2:weight"]', 'Weight (kg)');
    await page.click('[data-qcc-del="qc2:qcSticker"]');
    await page.click('[data-qcc-add="qc2"]'); await page.waitForTimeout(250);
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.dataset.qccLabel);
    check('adding a checkbox focuses its new empty box', /^qc2:qk/.test(focused || ''), focused);
    await page.keyboard.type('Seal check');
    await page.click('[data-qcc-up^="qc2:qk"]'); await page.waitForTimeout(150);
    await page.click('[data-qcc-add="qc3"]'); await page.keyboard.type('Weight (kg)'); await page.click('[data-qcc-add="qc3"]');   // an empty one: must be dropped on save
    await page.evaluate(() => { const cb = document.querySelector('[data-qcc-readings="qc1"]'); if (cb.checked) cb.click(); });
    const mid = await page.evaluate(() => ({ q2: [...document.querySelectorAll('[data-qcc-card="qc2"] [data-qcc-label]')].map(i => i.value), q3: [...document.querySelectorAll('[data-qcc-card="qc3"] [data-qcc-label]')].map(i => i.value), r1: document.querySelector('[data-qcc-readings="qc1"]').checked }));
    check('rename / add / remove / move all work in the editor and typed text survives each redraw', mid.q2.join() === 'Weight (kg),Hand Print Code,Seal check,Insert and Lid' && mid.q3[mid.q3.length - 2] === 'Weight (kg)' && mid.r1 === false, mid);
    await page.evaluate(() => { document.getElementById('form-qc-checklists').requestSubmit(); });
    await page.waitForTimeout(500);
    const saved = await page.evaluate(() => ({ q: JSON.parse(JSON.stringify(state.qcChecklists)), keys: window.__saved.filter(k => k === 'qcChecklists').length }));
    check('Save stores the lists (empty row dropped, ids kept, readings switches saved)', saved.keys === 1 && saved.q.qc2.checks.map(c => c.label).join() === 'Weight (kg),Hand Print Code,Seal check,Insert and Lid' && saved.q.qc2.checks[0].id === 'weight' && saved.q.qc1.readings === false && saved.q.qc3.checks.length === 5, saved.q);
    // duplicate name is refused
    await page.evaluate(() => { state._qcCfgDraft = null; render(); });
    await page.waitForSelector('#form-qc-checklists');
    await page.fill('[data-qcc-label^="qc2:insertLid"]', 'seal CHECK');
    await page.evaluate(() => { window.__saved = []; document.getElementById('form-qc-checklists').requestSubmit(); });
    await page.waitForTimeout(400);
    check('a name used twice on one stage is refused with a message, nothing saved', await page.evaluate(() => window.__saved.length === 0 && /listed twice/.test((document.querySelector('.toast') || {}).innerText || '')));

    // ---- the batch window now uses the saved lists (rename keeps old ticks via the id)
    await page.evaluate(() => { state._qcCfgDraft = null; state.page = 'blending'; state._settingsOpenPanel = null; openModal('blend:B1'); });
    await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click()));
    await page.waitForTimeout(800);
    const win = await page.evaluate(() => ({ q1: !!document.querySelector('[data-qc-key="qc1"] [name$="_ph"]'), q2: [...document.querySelectorAll('[data-qc-key="qc2"] .qc-chk')].map(l => l.innerText.trim() + (l.querySelector('input').checked ? '✓' : '')) }));
    check('batch window: 1st QC readings are off now; 2nd QC shows the new list, the old Weight tick follows the rename', !win.q1 && win.q2.join() === 'Weight (kg)✓,Hand Print Code,Seal check,Insert and Lid', win);
    const pr = await page.evaluate(() => { const rows = blendQcPrintRows(state.blendBatches[0], document.getElementById('form-blend-edit')); const html = batchQcPrintHtml(rows); return { sets: rows.map(r => r.checkSet.map(c => c.label).join('|')), noReadings: (html.match(/class="nock"/g) || []).length, hasSeal: /Seal check/.test(html) }; });
    check('printed QC table uses the saved lists and a hatched cell for stages without readings', pr.hasSeal && pr.noReadings >= 1, pr);
    const vf = await page.evaluate(() => { const h = batchVerifyQcCardsHtml(state.blendBatches[0]); return { seal: /Weight \(kg\)/.test(h), ph: (h.match(/>pH</g) || []).length }; });
    check('QR page: uses the saved names; no pH line on stages without readings', vf.seal && vf.ph === 0 /* qc1 readings off now, qc2 off, qc3 hidden */, vf);
    // reset to the original
    await page.evaluate(() => { closeModal(); state.page = 'settings'; state._settingsOpenPanel = 'settings-qc-checklists'; state._qcCfgDraft = null; render(); });
    await page.waitForSelector('#btn-qcc-reset');
    await page.click('#btn-qcc-reset'); await page.waitForSelector('#btn-confirm-action'); await page.click('#btn-confirm-action'); await page.waitForTimeout(500);
    check('Reset to the original brings back the starting lists', await page.evaluate(() => JSON.stringify(state.qcChecklists) === '{}' && qcConfig('qc2').checks.length === 4 && qcConfig('qc1').readings === true && qcConfig('qc2').readings === false));
    // permission: a role without the switch does not get the card
    await page.evaluate(() => { state._settingsOpenPanel = null; render(); });
    check('Admin sees the QC checklists card in Settings', await page.evaluate(() => !!document.querySelector('[data-settings-jump="settings-qc-checklists"]')));
    await page.screenshot({ path: `${OUT}/settings-grid-${vp.n}.png` });

    // ---- D. hub cards
    await page.evaluate(() => { state.page = 'blendingdept'; render(); });
    await page.waitForTimeout(700);
    const hub = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.landing-card')]; if (!cards.length) return null;
      const g = document.querySelector('.landing-grid').getBoundingClientRect(); const last = cards[cards.length - 1].getBoundingClientRect();
      const first = cards[0].getBoundingClientRect(); const cs = getComputedStyle(cards[0]);
      return { n: cards.length, h: Math.round(first.height), w: Math.round(first.width), bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, hOverflow: document.documentElement.scrollWidth > innerWidth + 1, iconW: Math.round(cards[0].querySelector('.landing-card-icon').getBoundingClientRect().width) };
    });
    check('hub cards: white cards with an icon tile, no sideways scroll', hub && hub.n >= 3 && hub.bg === 'rgb(255, 255, 255)' && !hub.hOverflow && hub.iconW >= 36, hub);
    await page.screenshot({ path: `${OUT}/hub-${vp.n}.png` });
    check('no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
