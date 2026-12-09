const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/var2'; fs.mkdirSync(OUT,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''));};
(async()=>{
  await new Promise(r=>server.listen(0,r)); const port=server.address().port;
  const browser=await chromium.launch();
  for(const vp of [{n:'desktop',w:1280,h:760,dsf:1},{n:'phone',w:390,h:844,dsf:2}]){
    console.log('\n=== '+vp.n+' ===');
    const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},deviceScaleFactor:vp.dsf}); const page=await ctx.newPage();
    const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await page.route('**/*.supabase.co/**', r=>{ if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}); return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); });
    await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
    await page.evaluate(()=>{
      window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; window.logActivity=()=>{}; window.__printed=0; window.print=()=>{window.__printed++;};
      window.save=async k=>true; window.saveActiveBatchVerified=async()=>true;
      state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.loaded=true; state.page='blending'; state._navReplace=true;
      state._invNames=[{id:'I1',name:'Aloe Vera Fragrance',category:'Fragrance'}]; state._invNamesState='done';
      state.blendBatches=[{id:'B1',batchNo:'BLD-1212',product:'Air Freshener',recipeName:'Air Freshener — Version 3',qty:'1212 kg',batchSizeKg:1212,machine:'Machine 1',priority:'Medium',stageKey:'qc2',stage:3,
        createdAt:new Date().toISOString(),startedAt:new Date(Date.now()-3600e3).toISOString(),completedAt:new Date().toISOString(),
        materials:[{name:'Water',percent:70}],productionSteps:[],variations:[
          {id:'V1',product:'Alovera',fragrance:'Aloe Green',qty:'10',unit:'5L cans'},{id:'V2',product:'Coconut',fragrance:'Coconut Cream',qty:'20',unit:'5L cans'}],
        history:[{stageKey:'qc2',at:new Date().toISOString(),by:'V'}]}];
      snapshotBaseline('blendBatches'); openModal('blend:B1');
    });
    await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click())); await page.waitForTimeout(1500);
    const st0=await page.evaluate(()=>({panel:!!document.querySelector('#bv-stk, .bv-stk, #bv-stk-card'), icons:document.querySelectorAll('.bv-line [data-bv-stk]').length, lines:document.querySelectorAll('.bv-line').length}));
    check('no sticker preview panel; a sticker icon on every item', !st0.panel && st0.icons===2 && st0.lines===2, st0);
    // make the window scrollable: add items, then scroll to the bottom and add another
    for(let i=0;i<6;i++){ await page.fill('#bv-e-prod','Item'+i); await page.fill('#bv-e-qty',String(5+i)); await page.click('#btn-bv-additem'); await page.waitForTimeout(250); }
    const sc0=await page.evaluate(()=>{ const d=document.querySelector('.drawer'); d.scrollTop=d.scrollHeight; return {top:d.scrollTop, max:d.scrollHeight-d.clientHeight}; });
    check('window is scrollable (test setup)', sc0.max>150, sc0);
    await page.waitForTimeout(300);
    const before=await page.evaluate(()=>document.querySelector('.drawer').scrollTop);
    // entry row is above the fold now: scroll so that it is visible, note the position, then add
    await page.evaluate(()=>{ document.getElementById('bv-entry').scrollIntoView({block:'center'}); });
    await page.waitForTimeout(200);
    const pos=await page.evaluate(()=>document.querySelector('.drawer').scrollTop);
    await page.fill('#bv-e-prod','StayStill'); await page.fill('#bv-e-qty','9'); await page.click('#btn-bv-additem'); await page.waitForTimeout(500);
    const after=await page.evaluate(()=>document.querySelector('.drawer').scrollTop);
    check('adding an item keeps the window where it was (no jump to the top)', pos>50 && Math.abs(after-pos)<=3, {pos,after});
    const st2=await page.evaluate(()=>({panel:!!document.querySelector('.bv-stk'), icon:!!document.querySelector('[data-bv-row] [data-bv-stk]:last-of-type') , last:(()=>{const rows=[...document.querySelectorAll('.bv-line')]; const r=rows[rows.length-1]; return {name:r.querySelector('.bv-pn').textContent, hasIcon:!!r.querySelector('[data-bv-stk]')};})(), unsaved:!state.blendBatches[0].variations.some(v=>v.product==='StayStill')}));
    check('the newly added (still unsaved) item has its sticker icon at once, no preview', !st2.panel && st2.last.name==='StayStill' && st2.last.hasIcon && st2.unsaved, st2);
    await page.screenshot({path:`${OUT}/after-add-${vp.n}.png`});
    // remove keeps scroll
    const p2=await page.evaluate(()=>{ const n0=document.querySelectorAll('.bv-line').length; window.__n0=n0; const d=document.querySelector('.drawer'); const t=d.scrollTop; document.querySelectorAll('[data-bv-del]')[2].click(); return t; });
    await page.waitForTimeout(400);
    const a2=await page.evaluate(()=>document.querySelector('.drawer').scrollTop);
    check('an item was removed', await page.evaluate(()=>document.querySelectorAll('.bv-line').length===window.__n0-1));
    check('removing an item keeps the window where it was', Math.abs(a2-p2)<=3, {p2,a2});
    // the icon prints THAT item's sticker (also the unsaved one)
    await page.evaluate(()=>{ window.__printed=0; document.getElementById('print-area').innerHTML=''; });
    await page.evaluate(()=>{ const rows=[...document.querySelectorAll('.bv-line')]; rows[rows.length-1].querySelector('[data-bv-stk]').click(); }); await page.waitForTimeout(700);
    const pr=await page.evaluate(()=>({n:window.__printed, t:document.getElementById('print-area').innerText.replace(/\s+/g,' '), qr:!!document.querySelector('#print-area svg.vs-qr path')}));
    check('icon on the unsaved item prints ITS sticker (StayStill, 45 L, QR)', pr.n===1 && /StayStill/.test(pr.t) && /45 L/.test(pr.t) && pr.qr, pr);
    await page.evaluate(()=>{ window.__printed=0; document.querySelector('[data-bv-row="V1"] [data-bv-stk]').click(); }); await page.waitForTimeout(700);
    check('icon on a saved item prints its sticker (Alovera, 50 L)', await page.evaluate(()=>window.__printed===1 && /Alovera/.test(document.getElementById('print-area').innerText) && /50 L/.test(document.getElementById('print-area').innerText)));
    await page.evaluate(()=>{ closeModal(); state.blendBatches[0].variations=[]; state.blendBatches[0].variation=''; state._blendVarDraft=null; openModal('blend:B1'); }); await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click())); await page.waitForTimeout(600);
    check('no items: plain empty hint, no panel', await page.evaluate(()=>/No items added yet/.test(document.querySelector('.bv-noitems').innerText) && !document.querySelector('.bv-stk')));
    await page.evaluate(()=>document.getElementById('bv-entry').scrollIntoView({block:'center'}));
    await page.screenshot({path:`${OUT}/empty-${vp.n}.png`});
    // new-batch form: no sticker panel, still works
    await page.evaluate(()=>{ closeModal(); openModal('blend:new'); }); await page.waitForSelector('#bv-entry'); await page.waitForTimeout(500);
    check('New batch form: no sticker icons, entry box present, 5L cans default', await page.evaluate(()=>!document.querySelector('[data-bv-stk]') && document.getElementById('bv-e-unit').value==='5L cans'));
    check('no page errors', errs.length===0, errs);
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();
