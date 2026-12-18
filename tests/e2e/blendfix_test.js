const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..','..');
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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
    window.__mode = 'ok'; window.__delay = 250; window.__saves = [];
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    window.save = async k => { window.__saves.push(k); await sleep(window.__delay); return window.__mode === 'ok'; };
    window.saveActiveBatchVerified = async () => { await sleep(window.__delay); return window.__mode === 'ok'; };
    window.kvGet = async k => state[k] ? JSON.parse(JSON.stringify(state[k])) : null;
    window.kvGetChecked = async k => ({ ok: true, value: state[k] ? JSON.parse(JSON.stringify(state[k])) : null });
    window.kvSet = async () => true;
    state.session = { name: 'Admin', role: 'Admin', staffName: 'Admin' }; state.loaded = true; state._navReplace = true;
    const steps = [1, 2, 3].map(i => ({ id: 's' + i, type: 'phrase', ingredient: 'Step ' + i, waitMinutes: 0 }));
    state.recipes = [{ id: 'R1', name: 'Shower Gel — Version 1', machine: 'Machine 1', steps, materials: [{ id: 'm', name: 'Water', percent: 100 }], batchSizeKg: 100, createdAt: new Date().toISOString() }];
    state.blendBatches = []; snapshotBaseline('blendBatches'); snapshotBaseline('recipes');
    state.page = 'recipes'; render();
  });
  const start = async () => page.evaluate(async () => { ['activeBatch', 'activeBatchM1', 'activeBatchM2', 'activeBatchM3'].forEach(k => state[k] = null); window.__mode = 'ok'; const ok = await startBatch('R1', { batchNo: 'B-1', batchSizeKg: 100, machine: 'Machine 1' }); return ok; });

  // ---------- Production Guide: Next / Previous
  check('start a batch (setup)', await start());
  const dbl = await page.evaluate(async () => { window.__mode = 'ok'; await Promise.all([nextBatchStep('activeBatchM1'), nextBatchStep('activeBatchM1')]); return state.activeBatchM1.currentStep; });
  check('a quick double press of Next moves ONE step, not two', dbl === 1, dbl);
  const inst = await page.evaluate(async () => { const p = nextBatchStep('activeBatchM1'); const at = state.activeBatchM1.currentStep; await p; return { atOnce: at, after: state.activeBatchM1.currentStep }; });
  check('the new step is on screen at once (before the save finishes)', inst.atOnce === 2 && inst.after === 2, inst);
  await start();
  const fail1 = await page.evaluate(async () => { window.__mode = 'fail'; await nextBatchStep('activeBatchM1'); const r = state.activeBatchM1.currentStep; window.__mode = 'ok'; return r; });
  check('Next with a failed save puts the old step back (no ghost step)', fail1 === 0, fail1);
  await page.evaluate(async () => { await nextBatchStep('activeBatchM1'); });
  const prevDbl = await page.evaluate(async () => { await Promise.all([prevBatchStep('activeBatchM1'), prevBatchStep('activeBatchM1')]); return state.activeBatchM1.currentStep; });
  check('double press of Previous moves ONE step back', prevDbl === 0, prevDbl);
  const prevFail = await page.evaluate(async () => { await nextBatchStep('activeBatchM1'); window.__mode = 'fail'; await prevBatchStep('activeBatchM1'); const r = state.activeBatchM1.currentStep; window.__mode = 'ok'; return r; });
  check('Previous with a failed save keeps the step', prevFail === 1, prevFail);

  // ---------- Finish
  await start();
  const fin = await page.evaluate(async () => {
    window.__mode = 'ok'; const key = 'activeBatchM1'; state[key].currentStep = 2;
    await Promise.all([transferFinishedBatch(key), transferFinishedBatch(key), transferFinishedBatch(key)]);
    return { n: state.blendBatches.length, slot: state[key] };
  });
  check('pressing Yes on "Batch finished" several times adds the batch to Mixing and Filling ONCE', fin.n === 1 && fin.slot === null, fin);
  // same run again (another tablet / stale slot): not added twice
  const again = await page.evaluate(async () => {
    const b = JSON.parse(JSON.stringify(state.blendBatches[0]));
    state.activeBatchM1 = { id: 'BATCH-X', recipeId: b.recipeId, recipeName: b.recipeName, machine: 'Machine 1', batchNo: b.batchNo, startedAt: b.startedAt, startedBy: 'A', status: 'running', steps: b.productionSteps, currentStep: 2, materials: [], batchSizeKg: 100 };
    await transferFinishedBatch('activeBatchM1'); return { n: state.blendBatches.length, slot: state.activeBatchM1 };
  });
  check('a run that is already on the board is not added again (the slot is just cleared)', again.n === 1 && again.slot === null, again);
  await page.evaluate(() => { state.page = 'recipes'; render(); });
  await start();
  const finFail = await page.evaluate(async () => { window.__mode = 'fail'; state.blendBatches = []; state.activeBatchM1.currentStep = 2; await transferFinishedBatch('activeBatchM1'); const r = { board: state.blendBatches.length, running: !!state.activeBatchM1 }; window.__mode = 'ok'; return r; });
  check('Finish with a failed save: no ghost card on the board, the batch is still running', finFail.board === 0 && finFail.running, finFail);
  // the question closes at once
  await start();
  const q = await page.evaluate(async () => { state.activeBatchM1.currentStep = 2; window.__delay = 800; state.page = 'recipes'; render(); nextBatchStep('activeBatchM1'); await new Promise(r => setTimeout(r, 200)); const open = state.modal === 'confirmaction'; state.__t0 = Date.now(); return open; });
  check('"Batch finished" question opens at once', q === true);
  await page.evaluate(() => { document.getElementById('btn-confirm-action').click(); });
  await page.waitForTimeout(150);
  check('after Yes the question closes at once (the slow save no longer holds it open)', await page.evaluate(() => state.modal !== 'confirmaction' || !document.getElementById('btn-confirm-action')));
  await page.waitForTimeout(1800);
  await page.evaluate(() => { window.__delay = 250; closeModal(); });

  // ---------- Mixing and Filling board
  await page.evaluate(() => {
    state.page = 'blending'; window.__mode = 'ok';
    state.blendBatches = [{ id: 'B1', batchNo: 'BLD-1', product: 'Shower Gel', qty: '100 kg', stageKey: 'blending', stage: 0, createdAt: new Date().toISOString(), variations: [], history: [{ stage: 0, stageKey: 'blending', at: new Date().toISOString(), by: 'A' }] }];
    snapshotBaseline('blendBatches'); render();
  });
  const stageOf = () => page.evaluate(() => ({ k: state.blendBatches[0] && state.blendBatches[0].stageKey, h: state.blendBatches[0] && state.blendBatches[0].history.length }));
  const adv = await page.evaluate(async () => { await Promise.all([advanceBlendBatch('B1'), advanceBlendBatch('B1')]); return { k: state.blendBatches[0].stageKey, h: state.blendBatches[0].history.length }; });
  const list = await page.evaluate(() => blendStageList().map(x => x.key));
  check('a double press on "Next stage" moves ONE stage only', adv.k === list[1] && adv.h === 2, { adv, list: list.slice(0, 3) });
  await page.waitForTimeout(1000);
  const advFail = await page.evaluate(async () => { window.__mode = 'fail'; const before = { k: state.blendBatches[0].stageKey, h: state.blendBatches[0].history.length }; await advanceBlendBatch('B1'); const after = { k: state.blendBatches[0].stageKey, h: state.blendBatches[0].history.length }; window.__mode = 'ok'; return { before, after }; });
  check('Next stage with a failed save puts the batch (and its history) back', JSON.stringify(advFail.before) === JSON.stringify(advFail.after), advFail);
  await page.waitForTimeout(1000);
  const mvFail = await page.evaluate(async () => { window.__mode = 'fail'; const k0 = state.blendBatches[0].stageKey, list = blendStageList(); const target = list.find(x => x.key !== k0).key; await moveBlendToStage('B1', target); const r = { before: k0, after: state.blendBatches[0].stageKey }; window.__mode = 'ok'; return r; });
  check('dragging to another stage with a failed save puts the batch back', mvFail.before === mvFail.after, mvFail);
  // create
  await page.evaluate(() => { state.blendBatches = []; snapshotBaseline('blendBatches'); openModal('blend:new'); });
  await page.waitForSelector('form#form-blend-new, form[id*="blend"]');
  const cre = await page.evaluate(async () => {
    const f = document.querySelector('.modal form, .drawer form'); f.elements.product.value = 'Test product'; f.elements.batchNo.value = 'NEW-1';
    f.requestSubmit(); f.requestSubmit(); f.requestSubmit(); await new Promise(r => setTimeout(r, 900)); return state.blendBatches.length;
  });
  check('a double press on "Add batch" makes ONE batch', cre === 1, cre);
  await page.evaluate(() => { closeModal(); state.blendBatches = []; snapshotBaseline('blendBatches'); openModal('blend:new'); });
  await page.waitForTimeout(500);
  const creFail = await page.evaluate(async () => { window.__mode = 'fail'; const f = document.querySelector('.modal form, .drawer form'); f.elements.product.value = 'Ghost'; f.requestSubmit(); await new Promise(r => setTimeout(r, 900)); const n = state.blendBatches.length; window.__mode = 'ok'; return n; });
  check('Add batch with a failed save leaves no ghost card', creFail === 0, creFail);
  // delete
  await page.evaluate(() => {
    closeModal(); window.verifyCurrentUserPassword = async () => true;
    state.blendBatches = [{ id: 'B9', batchNo: 'BLD-9', product: 'Del', qty: '1', stageKey: 'blending', stage: 0, createdAt: new Date().toISOString(), variations: [], history: [] }]; snapshotBaseline('blendBatches');
    window.__delay = 900; window.__mode = 'ok'; deleteBlendBatch('B9');
  });
  await page.waitForSelector('#confirm-action-password');
  await page.fill('#confirm-action-password', 'x');
  await page.click('#btn-confirm-action');
  await page.waitForTimeout(250);
  const del = await page.evaluate(() => ({ gone: state.blendBatches.length === 0, modalClosed: state.modal !== 'confirmaction' }));
  check('Delete: the batch is gone AT ONCE and the question closed (the save is not awaited)', del.gone && del.modalClosed, del);
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    state.blendBatches = [{ id: 'B8', batchNo: 'BLD-8', product: 'Del2', qty: '1', stageKey: 'blending', stage: 0, createdAt: new Date().toISOString(), variations: [], history: [] }]; snapshotBaseline('blendBatches');
    window.__delay = 200; window.__mode = 'fail'; deleteBlendBatch('B8');
  });
  await page.waitForSelector('#confirm-action-password');
  await page.fill('#confirm-action-password', 'x'); await page.click('#btn-confirm-action');
  await page.waitForTimeout(900);
  check('Delete with a failed save: the batch comes back with a message', await page.evaluate(() => state.blendBatches.length === 1 && /back/i.test((document.querySelector('.toast') || {}).innerText || '')));
  check('no page errors', errs.length === 0, errs);
  await browser.close();
  server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
})();
