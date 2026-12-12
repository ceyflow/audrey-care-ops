const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/fix3'; fs.mkdirSync(OUT,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''));};
(async()=>{
  await new Promise(r=>server.listen(0,r)); const port=server.address().port;
  const browser=await chromium.launch(); const ctx=await browser.newContext({viewport:{width:1280,height:900}}); const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*.supabase.co/**', r=>{ if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}); return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
  await page.evaluate(()=>{
    window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; window.logActivity=()=>{};
    window.__saves=[]; window.__delay=0; window.__ok=true;
    window.save=async k=>{ window.__saves.push(k); if(window.__delay) await new Promise(r=>setTimeout(r,window.__delay)); return window.__ok; };
    window.saveActiveBatchVerified=async()=>true; window.startBatchTicker=()=>{};
    state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.loaded=true; state.page='recipelibrary'; state._navReplace=true;
    const mk=(id,name,machine,kg)=>({id,name,machine,batchSizeKg:kg,batchNo:'',materials:[{name:'Water',percent:100}],steps:[{id:'s1',type:'phrase',ingredient:'Mix',waitMinutes:0}]});
    state.recipes=[mk('R1','Shower Gel','Machine 1',100),mk('R2','Air Freshener','',50),mk('R3','Hand Wash','',40)];
    state.activeBatch=null; state.activeBatchM1=null; state.activeBatchM2=null; state.activeBatchM3=null;
    snapshotBaseline('recipes'); render();
  });
  await page.waitForTimeout(1200);
  const label=(id)=>page.evaluate(id=>{ state._recipeMenuOpen=id; render(); const b=document.querySelector('[data-start-recipe="'+id+'"]'); const t=b?b.textContent.trim():null; const dis=b?b.disabled:null; state._recipeMenuOpen=null; render(); return {t,dis}; },id);
  // nothing running: starts straight away, no question
  await page.evaluate(()=>startBatchFromCard('R1')); await page.waitForTimeout(400);
  check('first batch starts without a question (Shower Gel on Machine 1)', await page.evaluate(()=>!!state.activeBatchM1 && state.activeBatchM1.recipeId==='R1' && state.modal!=='confirmaction'));
  await page.evaluate(()=>{ state.page='recipelibrary'; render(); }); await page.waitForTimeout(500);
  // the running sheet says Batch running, other sheets still say Start the batch
  const l1=await label('R1'), l2=await label('R2');
  check('running sheet menu says "Start another batch" (never locked)', /Start another batch/.test(l1.t) && l1.dis===false, l1);
  check('other sheet still says "Start the batch" (enabled)', /Start the batch/.test(l2.t) && l2.dis===false, l2);
  check('running sheet card shows a Running chip', await page.evaluate(()=>/Running/.test(document.querySelector('[data-open-batchsheet-card="R1"]').innerText)));
  // starting another asks first
  await page.evaluate(()=>{ window.__p=startBatchFromCard('R2'); }); await page.waitForTimeout(500);
  const q=await page.evaluate(()=>({modal:state.modal, text:(document.querySelector('.modal')||{}).innerText||''}));
  check('starting a second batch asks a question that names the running one', q.modal==='confirmaction' && /already running/i.test(q.text) && /Shower Gel/.test(q.text), q.text.replace(/\n/g,' | '));
  await page.screenshot({path:`${OUT}/question.png`});
  await page.click('#btn-cancel-confirm-action'); await page.waitForTimeout(400);
  check('No: nothing starts', await page.evaluate(()=>!state.activeBatch && runningBatches().length===1));
  await page.evaluate(()=>{ state.page='recipelibrary'; render(); }); await page.waitForTimeout(300);
  await page.evaluate(()=>{ window.__p=startBatchFromCard('R2'); }); await page.waitForTimeout(500);
  await page.click('#btn-confirm-action'); await page.waitForTimeout(600);   // the machine question: the first free machine is preselected
  check('Yes: Air Freshener runs together with Shower Gel', await page.evaluate(()=>runningBatches().length===2 && runningBatches().some(x=>x.b.recipeId==='R2')));
  // third batch: no-machine slot busy -> runs on the first free machine, sheet unchanged
  await page.evaluate(()=>{ state.page='recipelibrary'; render(); }); await page.waitForTimeout(300);
  await page.evaluate(()=>{ window.__p=startBatchFromCard('R3'); }); await page.waitForTimeout(500);
  await page.click('#btn-confirm-action'); await page.waitForTimeout(600);
  const t3=await page.evaluate(()=>({n:runningBatches().length, m2:state.activeBatchM3&&state.activeBatchM3.recipeId, mach:state.activeBatchM3&&state.activeBatchM3.machine, sheetMachine:state.recipes.find(r=>r.id==='R3').machine}));
  check('third batch uses the first free machine (Machine 3, since the second took Machine 2); the sheet keeps its own (none)', t3.n===3 && t3.m2==='R3' && t3.mach==='Machine 3' && t3.sheetMachine==='', t3);
  // same sheet twice is refused
  await page.evaluate(()=>{ window.__r=startBatchGuarded('R3',{}); }); await page.waitForTimeout(300);
  check('the same sheet cannot be started twice', await page.evaluate(()=>runningBatches().length===3 && state.modal!=='confirmaction'));
  // ---- instant delete with a SLOW save ----
  await page.evaluate(()=>{ state.recipes.push({id:'R9',name:'Old Sheet',machine:'',steps:[],materials:[]}); snapshotBaseline('recipes'); window.__delay=2500; state.page='recipelibrary'; render(); }); await page.waitForTimeout(500);
  await page.evaluate(()=>{ state._recipeMenuOpen='R9'; render(); }); await page.waitForTimeout(200);
  await page.click('[data-delete-recipe="R9"]'); await page.waitForSelector('#btn-confirm-action'); await page.waitForTimeout(300);
  await page.click('#btn-confirm-action'); await page.waitForTimeout(250);
  const d=await page.evaluate(()=>({gone:!state.recipes.some(r=>r.id==='R9'), cardGone:!document.querySelector('[data-open-batchsheet-card="R9"]') && !/Old Sheet/.test(document.body.innerText), modal:state.modal}));
  check('delete: the sheet disappears and the window closes within 250 ms although the save takes 2.5 s', d.gone && d.cardGone && d.modal===null, d);
  await page.waitForTimeout(2800);
  check('delete: saved once, stays deleted', await page.evaluate(()=>!state.recipes.some(r=>r.id==='R9')) && (await page.evaluate(()=>window.__saves.filter(k=>k==='recipes').length))>=1);
  // failed save puts it back with a message
  await page.evaluate(()=>{ state.recipes.push({id:'R8',name:'Keep Me',machine:'',steps:[],materials:[]}); snapshotBaseline('recipes'); window.__delay=0; window.__ok=false; render(); deleteRecipe('R8'); }); await page.waitForSelector('#btn-confirm-action'); await page.click('#btn-confirm-action'); await page.waitForTimeout(700);
  check('delete: if the save fails the sheet comes back with a message', await page.evaluate(()=>state.recipes.some(r=>r.id==='R8') && /back/i.test((document.querySelector('.toast')||{}).innerText||'')));
  await page.evaluate(()=>{ window.__ok=true; });
  // ---- Production method <br> ----
  const pm=await page.evaluate(()=>{
    const a=plainMethodText('Mix water with IPA gradually<br>jskfhaf<br>akdhvfapf<BR/>a<br />x');
    state.costingProducts=[{id:'P1',name:'Air Freshener',versions:[{id:'V1',name:'Version 3',materials:[],batchSizes:[],batchColors:{},notes:'',productionMethod:'Mix water with IPA gradually<br>jskfhaf<br>akdhvfapf',createdBy:'A',createdAt:new Date().toISOString()}]}];
    state.page='costing'; state._costingOpenProductId='P1'; state._costingOpenVersionId='V1'; state._costingDraft=null; render();
    const ta=document.getElementById('cst-sheetfield-productionmethod');
    return {a, taValue: ta?ta.value:null, draft: state._costingDraft && state._costingDraft.productionMethod, ver: state.costingProducts[0].versions[0].productionMethod};
  });
  await page.waitForTimeout(600); pm.taValue = await page.evaluate(()=>{ const t=document.getElementById('cst-sheetfield-productionmethod'); return t? t.value:null; }); pm.html = await page.evaluate(()=>{ const h=renderCostingPage(); const i=h.indexOf('cst-sheetfield-productionmethod'); return h.slice(i, i+420).replace(/style="[^"]*"/,''); }); pm.after2 = await page.evaluate(()=>{ render(); const t=document.getElementById('cst-sheetfield-productionmethod'); return t? t.value:null; });
  const cyc=await page.evaluate(()=>{ state._costingDraft.productionMethod='Line one\nLine two\nLine three'; render(); const t=document.getElementById('cst-sheetfield-productionmethod'); return t.value; });
  check('typed lines survive a redraw as real lines (no <br> text)', cyc==='Line one\nLine two\nLine three', cyc);
  console.log('DEBUG',JSON.stringify(pm));
  check('plainMethodText turns <br> variants into line breaks', pm.a==='Mix water with IPA gradually\njskfhaf\nakdhvfapf\na\nx', pm.a);
  check('the Production method box shows real lines, no <br> text', pm.taValue && !/<br/i.test(pm.taValue) && pm.taValue.split('\n').length===3, pm.taValue);
  await page.screenshot({path:`${OUT}/method.png`});
  check('no page errors', errs.length===0, errs);
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();
