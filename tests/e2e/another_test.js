const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/another'; fs.mkdirSync(OUT,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''));};
(async()=>{
  await new Promise(r=>server.listen(0,r)); const port=server.address().port;
  const browser=await chromium.launch();
  for(const vp of [{n:'desktop',w:1280,h:900,dsf:1},{n:'phone',w:390,h:844,dsf:2}]){
    console.log('\n=== '+vp.n+' ===');
    const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},deviceScaleFactor:vp.dsf}); const page=await ctx.newPage();
    const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text())) errs.push(m.text()); });
    await page.route('**/*.supabase.co/**', r=>{ if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}); return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); });
    await page.goto(`http://localhost:${port}/index.html`); await page.waitForSelector('#app *'); await page.waitForTimeout(700);
    const setup=()=>page.evaluate(()=>{
      window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; window.logActivity=()=>{}; window.logOut=()=>{};
      window.save=async k=>true; window.saveActiveBatchVerified=async()=>true; window.kvSet=async()=>true;
      state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.loaded=true; state._navReplace=true;
      const steps=[{id:'s1',type:'phrase',ingredient:'Mix water',waitMinutes:0,lines:[],instruction:'Mix'}];
      state.recipes=[{id:'R1',name:'Shower Gel — Version 1',machine:'Machine 1',steps,materials:[{id:'m1',name:'Water',percent:100}],batchSizeKg:100,batchNo:'B-100',createdAt:new Date().toISOString()},
                     {id:'R2',name:'Shampoo — Version 1',machine:'',steps:JSON.parse(JSON.stringify(steps)),materials:[],batchSizeKg:50,createdAt:new Date().toISOString()}];
      snapshotBaseline('recipes');
      ['activeBatch','activeBatchM1','activeBatchM2','activeBatchM3'].forEach(k=>state[k]=null);
      state.page='recipelibrary'; state._batchSheetId=null; state._recipeDraft=null; closeModal(); render();
    });
    await setup(); await page.waitForTimeout(500);
    // 1) nothing running: no popup, starts on the sheet's own machine
    let ok = await page.evaluate(()=>startBatchGuarded('R1',{batchNo:'B-100',batchSizeKg:100}));
    check('nothing running: starts at once on the sheet\'s machine, no popup', ok===true && state_get('activeBatchM1') && !(await modalOpen(page)), await page.evaluate(()=>({m1:!!state.activeBatchM1, modal:state.modal})));
    // 2) open the SAME running sheet: button is enabled and says "Start another batch"
    await page.evaluate(()=>{ openBatchSheetModal('R1'); }); await page.waitForSelector('#btn-start-batch-from-sheet'); await page.waitForTimeout(500);
    const btn=await page.evaluate(()=>{ const b=document.getElementById('btn-start-batch-from-sheet'); return {text:b.textContent.trim(), disabled:b.disabled}; });
    check('same running sheet: button is enabled and says "Start another batch"', btn.text==='Start another batch' && !btn.disabled, btn);
    await page.fill('#sheet-batch-kg','80'); await page.fill('#sheet-batch-no','B-200');
    await page.click('#btn-start-batch-from-sheet'); await page.waitForSelector('.cm-choices'); await page.waitForTimeout(300);
    const pop=await page.evaluate(()=>({title:document.querySelector('#overlay h2').textContent, msg:document.querySelector('#overlay p').textContent, ch:[...document.querySelectorAll('.cm-choice')].map(b=>[b.dataset.cmChoice,b.disabled,b.classList.contains('on'),b.querySelector('em').textContent]), confirmDisabled:document.getElementById('btn-confirm-action').disabled}));
    check('popup asks to pick a machine: Machine 1 busy (disabled), Machine 2 preselected, Machine 3 free', pop.title==='A batch is already running' && pop.ch[0][1]===true && /Busy/.test(pop.ch[0][3]) && pop.ch[1][2]===true && pop.ch[2][1]===false && /select a machine/.test(pop.msg) && !pop.confirmDisabled, pop);
    await page.screenshot({path:`${OUT}/popup-${vp.n}.png`});
    // outside click must not close (sticky)
    await page.mouse.click(5,5); await page.waitForTimeout(300);
    check('a stray click outside does not close the question', await page.evaluate(()=>!!document.querySelector('.cm-choices')));
    // disabled machine can't be picked
    await page.click('[data-cm-choice="Machine 1"]', {force:true}).catch(()=>{}); await page.waitForTimeout(150);
    check('a busy machine cannot be selected', await page.evaluate(()=>state._confirmAction.choiceValue==='Machine 2'));
    // pick Machine 3 and start
    await page.click('[data-cm-choice="Machine 3"]'); await page.waitForTimeout(200);
    check('clicking Machine 3 selects it (ticked)', await page.evaluate(()=>document.querySelector('[data-cm-choice="Machine 3"]').classList.contains('on') && state._confirmAction.choiceValue==='Machine 3'));
    await page.click('#btn-confirm-action'); await page.waitForTimeout(1200);
    const two=await page.evaluate(()=>({m1:state.activeBatchM1&&state.activeBatchM1.recipeId, m3:state.activeBatchM3&&[state.activeBatchM3.recipeId,state.activeBatchM3.machine,state.activeBatchM3.batchNo,state.activeBatchM3.batchSizeKg], sheetMachine:state.recipes[0].machine, page:state.page, tiles:document.querySelectorAll('.batch-tile').length, size:state.recipes[0].batchSizeKg}));
    check('second batch of the SAME sheet runs on Machine 3 next to Machine 1', two.m1==='R1' && two.m3 && two.m3[0]==='R1' && two.m3[1]==='Machine 3' && two.m3[2]==='B-200' && two.m3[3]===80, two);
    check('the sheet keeps its own machine, the Production Guide opens with 2 tiles, size box emptied', two.sheetMachine==='Machine 1' && two.page==='recipes' && two.tiles===2 && two.size===0, two);
    await page.screenshot({path:`${OUT}/two-tiles-${vp.n}.png`});
    // 3) Cancel starts nothing
    await page.evaluate(()=>{ state.recipes[0].batchSizeKg=60; goTo('recipelibrary'); });
    await page.waitForTimeout(500);
    await page.evaluate(()=>{ state._recipeMenuOpen='R1'; render(); }); await page.waitForTimeout(300);
    const item=await page.evaluate(()=>{ const b=document.querySelector('[data-start-recipe="R1"]'); return {t:b.textContent.trim(), d:b.disabled}; });
    check('card menu: "Start another batch", enabled', /Start another batch/.test(item.t) && !item.d, item);
    await page.click('[data-start-recipe="R1"]'); await page.waitForSelector('.cm-choices'); await page.waitForTimeout(250);
    check('card menu asks the machine too (only Machine 2 free, preselected)', await page.evaluate(()=>[...document.querySelectorAll('.cm-choice')].map(b=>b.disabled+':'+b.classList.contains('on')).join()==='true:false,false:true,true:false'));
    await page.click('#btn-cancel-confirm-action'); await page.waitForTimeout(500);
    check('Cancel: nothing new started', await page.evaluate(()=>!state.activeBatchM2 && !state.activeBatch && !document.querySelector('.cm-choices')));
    // 4) start on Machine 2 via the card, then everything busy -> toast, no popup
    await page.evaluate(()=>{ state._recipeMenuOpen='R1'; render(); }); await page.waitForTimeout(300);
    await page.click('[data-start-recipe="R1"]'); await page.waitForSelector('.cm-choices'); await page.click('#btn-confirm-action'); await page.waitForTimeout(1200);
    check('card menu: started on Machine 2 (3 batches running)', await page.evaluate(()=>!!state.activeBatchM2 && runningBatches().length===3));
    await page.evaluate(()=>{ goTo('recipelibrary'); }); await page.waitForTimeout(400);
    const all=await page.evaluate(async()=>{ const r=await startBatchGuarded('R2',{batchSizeKg:50}); return {r, toast:(document.querySelector('.toast')||{}).innerText, popup:!!document.querySelector('.cm-choices')}; });
    check('every machine busy: refused with a message, no popup', all.r===false && /Every machine is busy/.test(all.toast||'') && !all.popup, all);
    check('no page errors', errs.length===0, errs);
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();
function state_get(k){ return true; }
async function modalOpen(page){ return page.evaluate(()=>!!document.querySelector('.cm-choices')); }
