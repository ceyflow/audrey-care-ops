// Batch window "Numbered sections" (design 5) + Approve QC / Move batch permissions (owner, 2026-12-09).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOTS || '/tmp/blend_steps_shots';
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
const check = (n, ok, x) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || x === undefined ? '' : '  -> ' + JSON.stringify(x))); };
const batch = (stageKey, extra) => Object.assign({ id: 'B1', batchNo: 'BLD-E731X', product: 'Shower Gel — Version 1', qty: '250 Kg', machine: '', priority: 'Medium', formulationCode: 'SG-V1', stageKey, stage: ['blending', 'qc1', 'mixing', 'qc2', 'filling', 'qc3', 'dispatched'].indexOf(stageKey), createdAt: new Date().toISOString(), startedAt: '', variations: [{ id: 'V1', product: 'aloevera', fragrance: 'Aloe Green', qty: '10', unit: '5L cans' }], history: [{ stageKey, at: new Date().toISOString(), by: 'Vihanga' }], qc: {} }, extra || {});
const roles = [
  { name: 'Admin', status: 'Active', permissions: {} },
  { name: 'Sub Admin', status: 'Active', permissions: {} },   // no saved values: the defaults decide
  { name: 'Floor', status: 'Active', permissions: { blending_edit_details: true, blending_edit_variations: true, blending_edit_qc: true, blending_qc_checks: true, blending_move_stage: false, blending_approve_qc: false } },
  { name: 'OldBlending', status: 'Active', permissions: { blending_edit_qc: true, blending_qc_checks: true, blending_move_stage: true } },   // had move before, never got approve
];
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const vp of [{ n: 'desktop', w: 1280, h: 1000, dsf: 1 }, { n: 'phone', w: 390, h: 844, dsf: 2 }]) {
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
    await page.evaluate(([roles]) => {
      window.handleExpiredSignIn = async () => {}; window.pingServerLastSeen = async () => {}; window.logActivity = () => {}; window.print = () => {};
      window.__saved = []; window.__failSave = false;
      window.save = async k => { window.__saved.push(k); return !window.__failSave; };
      state.userRoles = roles; state.loaded = true; state._navReplace = true; state.page = 'blending';
    }, [roles]);
    const open = async (role, b) => {
      await page.evaluate(([role, b]) => { closeModal(); state.session = { name: role + ' User', role, staffName: role }; state.blendBatches = [b]; snapshotBaseline('blendBatches'); window.__saved = []; openModal('blend:B1'); }, [role, b]);
      await page.waitForSelector('#form-blend-edit'); await page.waitForTimeout(500);
    };
    const info = () => page.evaluate(() => {
      const q = s => document.querySelector(s);
      const steps = [...document.querySelectorAll('#form-blend-edit .bw-step')].map(x => ({ title: (x.querySelector('.bw-sh-t') || {}).innerText, num: (x.querySelector('.bw-num') || {}).innerText.trim(), collapsed: x.classList.contains('is-collapsed'), pill: (x.querySelector('.bw-st') || {}).innerText }));
      const mv = q('.bw-move');
      return { steps, approveBtn: !!q('[data-bw-approve]'), approveLocked: !!q('.bw-approve.is-locked'), moveEl: !!mv, moveLocked: !!(mv && mv.classList.contains('is-locked')), moveId: !!q('#btn-advance-blend'), moveText: mv ? mv.innerText.trim() : '', hint: (q('.bw-moveon .bw-lockhint') || {}).innerText || '', need: [...document.querySelectorAll('.bw-need li')].map(li => ({ k: li.dataset.need, ok: li.classList.contains('ok') })), apprBox: (q('.bw-appr.ok') || {}).innerText || '', overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
    });

    // ---- 1. Admin, batch in 1st QC, nothing approved
    await open('Admin', batch('qc1'));
    let i = await info();
    check('steps: Batch details and Variations are done (green tick instead of 1 and 2), 3 1st QC check, 4 Move on, then History', i.steps.map(s => s.num + ':' + s.title).join('|') === ':Batch details|:Variations|3:1st QC (Base) check|4:Move on|:History', i.steps);
    check('the step of the stage the batch is in starts open, details / variations / history start folded', i.steps.map(s => s.collapsed).join() === 'true,true,false,false,true', i.steps.map(s => s.collapsed));
    check('Admin sees the green Approve button', i.approveBtn && !i.approveLocked);
    check('Move to Mixing is LOCKED (no live button) until the QC is approved, with the reason', i.moveEl && i.moveLocked && !i.moveId && /Move to Mixing/.test(i.moveText) && /Approve the QC first/.test(i.hint), i);
    check('Move on list shows 3 lines (readings, checks, approval), none done', i.need.map(n => n.k + ':' + n.ok).join() === 'readings:false,checks:false,approved:false', i.need);
    await page.screenshot({ path: `${OUT}/admin-qc-${vp.n}.png`, fullPage: false });

    // live checklist follows typing
    await page.fill('[name="qc_qc1_ph"]', '7.2'); await page.fill('[name="qc_qc1_viscosity"]', '4200');
    for (const c of ['viscosity', 'color', 'fragrance']) await page.click(`label.qc-chk:has([name="qc_qc1_chk_${c}"])`);
    await page.waitForTimeout(150);
    i = await info();
    check('Move on list follows what is typed and ticked (readings + checks done, approval not)', i.need.map(n => n.k + ':' + n.ok).join() === 'readings:true,checks:true,approved:false', i.need);

    // approve
    await page.click('[data-bw-approve="qc1"]'); await page.waitForTimeout(400);
    const ap = await page.evaluate(() => { const q = state.blendBatches[0].qc.qc1; return { by: q.approvedBy, at: !!q.approvedAt, ph: q.ph, v: q.viscosity, vis: q.checks.viscosity, saved: window.__saved.slice() }; });
    check('Approve saves the typed readings + ticks together with who approved', ap.by === 'Admin User' && ap.at && ap.ph === '7.2' && ap.v === '4200' && ap.vis === true && ap.saved.includes('blendBatches'), ap);
    i = await info();
    check('after approving: green approved line, Move to Mixing is a live button, all 3 lines done', /Approved by/.test(i.apprBox) && i.moveId && !i.moveLocked && i.need.every(n => n.ok), i);
    check('the 3rd step header shows Approved', i.steps[2].pill === 'Approved' && i.steps[2].num === '', i.steps[2]);
    await page.screenshot({ path: `${OUT}/admin-approved-${vp.n}.png` });

    // changing a tick takes the approval back
    await page.click('label.qc-chk:has([name="qc_qc1_chk_color"])');
    await page.evaluate(() => document.getElementById('form-blend-edit').requestSubmit()); await page.waitForTimeout(400);
    let still = await page.evaluate(() => state.blendBatches[0].qc.qc1.approvedBy || '');
    check('changing a ticked check and saving clears the approval', still === '', still);
    await page.evaluate(() => { openModal('blend:B1'); }); await page.waitForTimeout(300);
    // changing only a note keeps the approval
    await page.evaluate(() => { document.querySelector('[data-bw-approve="qc1"]'); });
    await page.click('[data-bw-approve="qc1"]'); await page.waitForTimeout(300);
    await page.fill('[name="qc_qc1_notes"]', 'looks good');
    await page.evaluate(() => document.getElementById('form-blend-edit').requestSubmit()); await page.waitForTimeout(400);
    still = await page.evaluate(() => state.blendBatches[0].qc.qc1.approvedBy || '');
    check('changing only the notes keeps the approval', still === 'Admin User', still);

    // withdraw
    await page.evaluate(() => { openModal('blend:B1'); }); await page.waitForTimeout(300);
    await page.click('[data-bw-withdraw="qc1"]'); await page.waitForTimeout(300);
    still = await page.evaluate(() => state.blendBatches[0].qc.qc1.approvedBy || '');
    check('Withdraw approval removes it', still === '', still);

    // approve again, move on
    await page.click('[data-bw-approve="qc1"]'); await page.waitForTimeout(300);
    await page.click('#btn-advance-blend'); await page.waitForTimeout(500);
    const mv = await page.evaluate(() => ({ key: state.blendBatches[0].stageKey, saved: window.__saved.length }));
    check('after approval the Move button moves the batch to the next stage', mv.key === 'mixing', mv);
    // now in Mixing: no QC needed
    await page.evaluate(() => { openModal('blend:B1'); }); await page.waitForTimeout(300);
    i = await info();
    check('a non-QC stage needs no approval: Move to 2nd QC is live and the list says nothing else is needed', i.moveId && !i.moveLocked && i.need.length === 0, i);

    // ---- 2. drag / move from the board is blocked from an unapproved QC stage
    await open('Admin', batch('qc1'));
    await page.evaluate(() => { window.__toasts = []; const t = window.showToast; window.showToast = (m) => { window.__toasts.push(String(m)); return t && t(m); }; moveBlendToStage('B1', 'mixing'); });
    await page.waitForTimeout(300);
    const dr = await page.evaluate(() => ({ key: state.blendBatches[0].stageKey, toasts: window.__toasts }));
    check('moving an unapproved QC batch forward from the board is refused with a message', dr.key === 'qc1' && dr.toasts.some(t => /approve the QC/i.test(t)), dr);
    await page.evaluate(() => { window.__toasts = []; moveBlendToStage('B1', 'blending'); }); await page.waitForTimeout(300);
    check('moving it BACK is never blocked', (await page.evaluate(() => state.blendBatches[0].stageKey)) === 'blending');

    // ---- 3. Sub Admin gets both by default (no saved values)
    await open('Sub Admin', batch('qc1'));
    i = await info();
    check('Sub Admin (no saved values) can approve and sees the Approve button', i.approveBtn, i);

    // ---- 4. Floor role: types and ticks, cannot approve or move
    await open('Floor', batch('qc1'));
    i = await info();
    check('Floor sees the locked Approve button with the reason', !i.approveBtn && i.approveLocked && (await page.innerText('.bw-qc')).includes('Ask an Admin or Sub Admin'), i);
    check('Floor sees Move locked with the no-permission reason', i.moveLocked && !i.moveId && /do not have permission to move/.test(i.hint), i);
    const typed = await page.evaluate(() => { const ph = document.querySelector('[name="qc_qc1_ph"]'); return { ro: ph.readOnly, tickDis: document.querySelector('[name="qc_qc1_chk_color"]').disabled }; });
    check('Floor can still type readings and tick checks', !typed.ro && !typed.tickDis, typed);
    await page.screenshot({ path: `${OUT}/floor-qc-${vp.n}.png` });
    await page.evaluate(() => { approveBlendQc('B1', 'qc1'); advanceBlendBatch('B1'); }); await page.waitForTimeout(400);
    const fl = await page.evaluate(() => ({ key: state.blendBatches[0].stageKey, ap: (state.blendBatches[0].qc.qc1 || {}).approvedBy || '' }));
    check('Floor cannot approve or move even by calling the functions', fl.key === 'qc1' && fl.ap === '', fl);

    // ---- 5. a role that had Move before but not Approve
    await open('OldBlending', batch('qc1', { qc: { qc1: { ph: '7', viscosity: '1', notes: '', checks: { viscosity: true, color: true, fragrance: true }, by: 'x', at: new Date().toISOString() } } }));
    i = await info();
    check('a role with Move but without Approve still waits for an approver (Move locked, "Approve the QC first")', i.moveLocked && /Approve the QC first/.test(i.hint) && i.approveLocked, i);

    // ---- 6. folding by the header does not redraw and survives a redraw
    await open('Admin', batch('qc1'));
    await page.click('[data-bw-step="details"]'); await page.waitForTimeout(150);
    await page.fill('[name="batchNo"]', 'BLD-NEW');
    let fold = await page.evaluate(() => ({ collapsed: document.querySelectorAll('.bw-step')[0].classList.contains('is-collapsed'), exp: document.querySelector('[data-bw-step="details"]').getAttribute('aria-expanded') }));
    check('pressing a step header opens it (aria-expanded true)', !fold.collapsed && fold.exp === 'true', fold);
    await page.evaluate(() => render()); await page.waitForTimeout(300);
    fold = await page.evaluate(() => ({ collapsed: document.querySelectorAll('.bw-step')[0].classList.contains('is-collapsed'), v: document.querySelector('[name="batchNo"]').value }));
    check('an open step stays open after the page redraws, typed text kept', !fold.collapsed && fold.v === 'BLD-NEW', fold);
    await page.click('[data-bw-step="details"]'); await page.waitForTimeout(100);
    check('pressing it again folds it', await page.evaluate(() => document.querySelectorAll('.bw-step')[0].classList.contains('is-collapsed')));
    // collapsed step's fields are still saved
    await page.evaluate(() => document.getElementById('form-blend-edit').requestSubmit()); await page.waitForTimeout(400);
    check('a folded step is still saved with the form', (await page.evaluate(() => state.blendBatches[0].batchNo)) === 'BLD-NEW');

    // ---- 7. failed save rolls approval back
    await open('Admin', batch('qc1'));
    await page.evaluate(() => { window.__failSave = true; approveBlendQc('B1', 'qc1'); }); await page.waitForTimeout(500);
    const rb = await page.evaluate(() => { window.__failSave = false; return (state.blendBatches[0].qc.qc1 || {}).approvedBy || ''; });
    check('a failed save puts the approval back to not approved', rb === '', rb);

    // ---- 8. last stage / archived: no Move on card
    await open('Admin', batch('dispatched'));
    i = await info();
    check('a batch in the last stage has no Move on step', !i.moveEl && !i.steps.some(s => s.title === 'Move on'), i.steps);

    // ---- 9. no sideways overflow
    await open('Admin', batch('qc2', { qc: { qc1: { ph: '7', viscosity: '1', notes: '', checks: {}, by: 'x', at: new Date().toISOString(), approvedBy: 'Vihanga', approvedAt: new Date().toISOString() } } }));
    i = await info();
    check('no sideways scroll; earlier approved QC step shows Approved and 2nd QC is current', !i.overflowX && i.steps.some(s => /1st QC/.test(s.title) && s.pill === 'Approved') && i.steps.some(s => /2nd QC/.test(s.title) && !s.collapsed), i.steps);
    await page.screenshot({ path: `${OUT}/two-qc-${vp.n}.png` });
    // ---- 10. the action bar (Print sheet / Vessel sticker / Delete + Save) is ALWAYS at the very bottom of the window, short content or long (owner, 2026-12-09: "these should stay under always")
    await open('Admin', batch('mixing'));
    const bar = () => page.evaluate(() => { const d = document.querySelector('.bw-drawer'), f = document.querySelector('.bw-footer'); if (!d || !f) return null; const dr = d.getBoundingClientRect(), fr = f.getBoundingClientRect(); return { gap: Math.round(dr.bottom - fr.bottom), short: d.scrollHeight <= d.clientHeight + 2 }; });
    let bb = await bar();
    check('short window: the action bar touches the bottom of the window (no empty space under it)', bb && bb.gap <= 1, bb);
    await page.evaluate(() => { const d = document.querySelector('.bw-drawer'); d.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(b => b.click()); });
    await page.waitForTimeout(250);
    bb = await bar();
    check('long window: the action bar stays pinned to the bottom', bb && bb.gap <= 1, bb);
    check('no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
