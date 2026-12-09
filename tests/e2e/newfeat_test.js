const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/newfeat'; fs.mkdirSync(OUT,{recursive:true});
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
    await page.evaluate(()=>{
      window.handleExpiredSignIn=async()=>{}; window.pingServerLastSeen=async()=>{}; window.logActivity=()=>{}; window.print=()=>{};
      window.__saves=[]; window.save=async k=>{ window.__saves.push(k); return true; }; window.saveActiveBatchVerified=async()=>true;
      state.session={name:'Admin',role:'Admin',staffName:'Admin'}; state.loaded=true; state.page='blending'; state._navReplace=true;
      state._invNames=[{id:'I1',name:'Aloe Vera Fragrance',category:'Fragrance'},{id:'I2',name:'Lotus Fragrance',category:'Fragrance'}]; state._invNamesState='done';
      state.blendBatches=[{id:'B1',batchNo:'BLD-1212',product:'Air Freshener',recipeName:'Air Freshener — Version 3',qty:'1212 kg',batchSizeKg:1212,machine:'Machine 1',priority:'Medium',stageKey:'qc2',stage:3,
        createdAt:new Date().toISOString(),startedAt:new Date(Date.now()-3600e3).toISOString(),startedBy:'Vihanga',completedAt:new Date().toISOString(),completedBy:'Vihanga',
        materials:[{name:'Water',percent:70},{name:'IPA',percent:30}],productionSteps:[],variations:[],history:[{stageKey:'qc2',at:new Date().toISOString(),by:'Vihanga'}]}];
      snapshotBaseline('blendBatches');
    });
    // ---- timer parser
    const tp=await page.evaluate(()=>['12','.3','.2','1.3','0.45','.05','2.15','abc','','.','1,3'].map(v=>[v,batchTimerSecondsFromTyped(v)]));
    const want={'12':720,'.3':30,'.2':20,'1.3':90,'0.45':45,'.05':5,'2.15':135,'1,3':90};
    check('timer: 12=12 min, .3=30 s, .2=20 s, 1.3=1 min 30 s, .45=45 s, .05=5 s, 2.15=2 min 15 s', tp.filter(([v])=>v in want).every(([v,s])=>s===want[v]), tp);
    check('timer: nonsense is rejected', tp.filter(([v])=>['abc','','.'].includes(v)).every(([,s])=>Number.isNaN(s)));
    // ---- time's up card: no Next step, bottom right
    await page.evaluate(()=>{
      state.page='recipes';
      state.activeBatch={id:'T1',recipeId:'R9',recipeName:'Air Freshener — Version 3',productName:'Air Freshener — Version 3',machine:'',batchNo:'1212',batchSizeKg:1212,status:'running',currentStep:0,
        steps:[{id:'s1',type:'preparation',name:'Preparation/Checking',checklist:[{kind:'checklist',text:'ok',checked:false}]},{id:'s2',type:'phrase',ingredient:'Mix'},{id:'s3',type:'phrase',ingredient:'Mix'},{id:'s4',type:'phrase',ingredient:'Mix'}],
        timer:{id:'TM',totalSec:60,endsAt:new Date(Date.now()-6000).toISOString(),pausedRemaining:null,startedAt:new Date(Date.now()-66000).toISOString(),startedBy:'A'}};
      render(); batchTick();
    });
    await page.waitForTimeout(900);
    const card=await page.evaluate(()=>{ const c=document.querySelector('.ta-card'); const box=document.getElementById('timer-alerts'); if(!c) return null; const r=box.getBoundingClientRect(); const acts=[...c.querySelectorAll('.ta-actions button')].map(b=>b.textContent.trim()); return {acts, right:Math.round(innerWidth-r.right), bottom:Math.round(innerHeight-r.bottom), top:Math.round(r.top), pos:getComputedStyle(box).position}; });
    check('time\'s up card shows, buttons are only Open batch + Silence (no Next step)', card && card.acts.join('|')==='Open batch|Silence', card && card.acts);
    check('time\'s up card sits at the bottom right of the screen', card && card.pos==='fixed' && card.bottom<=100 && card.right<=30 && card.top>innerHeightGuess(vp.h)*0.3, card);
    await page.screenshot({path:`${OUT}/timer-card-${vp.n}.png`});
    await page.evaluate(()=>{ state.activeBatch=null; state.page='blending'; render(); });
    // ---- batch window: QC cards + variations
    await page.evaluate(()=>{ openModal('blend:B1'); }); await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click())); await page.waitForTimeout(900);
    const qc=await page.evaluate(()=>{ const out={}; document.querySelectorAll('.bw-qc').forEach(c=>{ out[c.dataset.qcKey]=[...c.querySelectorAll('.qc-chk span')].map(s=>s.textContent.trim()); }); return out; });
    check('2nd QC shows Weight, Hand Print Code, Insert and Lid, QC Sticker', JSON.stringify(qc.qc2)===JSON.stringify(['Weight','Hand Print Code','Insert and Lid','QC Sticker']), qc.qc2);
    check('1st QC shows Viscosity, Color, Fragrance', JSON.stringify(qc.qc1)===JSON.stringify(['Viscosity','Color','Fragrance']), qc.qc1);
    const vh=await page.evaluate(()=>({addVarButtons:[...document.querySelectorAll('.bv-wrap button')].filter(b=>/add variation|add another/i.test(b.textContent)).length, addItem:!!document.getElementById('btn-bv-additem'), unit:document.getElementById('bv-e-unit').value, labels:[...document.querySelectorAll('.bv-fl > span')].map(s=>s.textContent)}));
    check('variations: no "Add variation" buttons, one "Add item", default unit 5L cans', vh.addVarButtons===0 && vh.addItem && vh.unit==='5L cans', vh);
    await page.screenshot({path:`${OUT}/variations-empty-${vp.n}.png`});
    // add through the fragrance dropdown
    await page.fill('#bv-e-prod','Aloevera'); await page.click('#bv-e-frag'); await page.keyboard.type('aloe'); await page.waitForTimeout(250);
    const dd=await page.evaluate(()=>({n:document.querySelectorAll('.bv-dropdown .bv-opt').length, disp:[...document.querySelectorAll('.bv-dropdown')].map(x=>x.parentElement.tagName+':'+x.style.display+':'+x.innerHTML.slice(0,60))}));
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    check('fragrance dropdown lists the Item List and Enter picks it (focus moves to Quantity)', dd.n>=1 && (await page.inputValue('#bv-e-frag'))==='Aloe Vera Fragrance' && (await page.evaluate(()=>document.activeElement.id))==='bv-e-qty', dd);
    await page.keyboard.type('40'); 
    const before=await page.evaluate(()=>state.modal);
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    const a1=await page.evaluate(()=>({rows:state._blendVarDraft.rows.map(r=>[r.product,r.fragrance,r.qty,r.unit]), lines:document.querySelectorAll('.bv-line').length, modal:state.modal, entry:document.getElementById('bv-e-prod').value+'|'+document.getElementById('bv-e-qty').value, unit:document.getElementById('bv-e-unit').value}));
    check('Enter in Quantity adds the item (window not submitted, entry row emptied, unit stays 5L cans)', a1.rows.length===1 && a1.rows[0].join('|')==='Aloevera|Aloe Vera Fragrance|40|5L cans' && a1.lines===1 && a1.modal===before && a1.entry==='|' && a1.unit==='5L cans', a1);
    await page.screenshot({path:`${OUT}/variations-one-${vp.n}.png`});
    // second item with the button + a different unit
    await page.fill('#bv-e-prod','Lotus'); await page.fill('#bv-e-qty','25'); await page.selectOption('#bv-e-unit','kg'); await page.click('#btn-bv-additem'); await page.waitForTimeout(300);
    check('Add item button adds a second item; totals show per unit', await page.evaluate(()=>state._blendVarDraft.rows.length===2 && document.querySelectorAll('.bv-line').length===2 && /200 L/.test(document.getElementById('bv-totals').innerText) && /25 kg/.test(document.getElementById('bv-totals').innerText)));
    // empty add is refused
    await page.click('#btn-bv-additem'); await page.waitForTimeout(200);
    check('Add item with nothing typed is refused with a message', await page.evaluate(()=>state._blendVarDraft.rows.length===2 && /product|fragrance/i.test((document.querySelector('.toast')||{}).innerText||'')));
    // a pending (typed, not added) item is kept by Save
    await page.fill('#bv-e-prod','Cucumber'); await page.fill('#bv-e-qty','10');
    // QC ticks: tick 2nd QC boxes + 1st QC color, then Save
    await page.evaluate(()=>{ const f=document.getElementById('form-blend-edit'); f.elements['qc_qc2_chk_weight'].click(); f.elements['qc_qc2_chk_qcSticker'].click(); f.elements['qc_qc1_chk_color'].click(); });
    await page.evaluate(()=>{ document.getElementById('form-blend-edit').requestSubmit(); }); await page.waitForTimeout(700);
    const sv=await page.evaluate(()=>{ const b=state.blendBatches[0]; return {vars:(b.variations||[]).map(v=>v.product+':'+v.qty+' '+v.unit), qc2:b.qc&&b.qc.qc2&&b.qc.qc2.checks, qc1:b.qc&&b.qc.qc1&&b.qc.qc1.checks, saved:window.__saves.includes('blendBatches')}; });
    check('Save keeps all added items AND the item still typed in the entry row (3 items)', sv.vars.length===3 && sv.vars.includes('Cucumber:10 kg'), sv.vars);
    check('Save stores the 2nd QC ticks (Weight, QC Sticker) and the 1st QC tick (Color)', sv.qc2 && sv.qc2.weight===true && sv.qc2.qcSticker===true && !sv.qc2.handPrintCode && sv.qc1 && sv.qc1.color===true && sv.saved, sv);
    // reopen: items listed, ticks shown
    await page.evaluate(()=>{ closeModal(); openModal('blend:B1'); }); await page.waitForSelector('#form-blend-edit'); await page.evaluate(() => document.querySelectorAll('.bw-step.is-collapsed [data-bw-step]').forEach(h => h.click())); await page.waitForTimeout(500);
    const ro=await page.evaluate(()=>({lines:document.querySelectorAll('.bv-line').length, w:document.querySelector('[name="qc_qc2_chk_weight"]').checked, hp:document.querySelector('[name="qc_qc2_chk_handPrintCode"]').checked, c:document.querySelector('[name="qc_qc1_chk_color"]').checked}));
    check('reopened window lists the 3 items and keeps the ticks', ro.lines===3 && ro.w===true && ro.hp===false && ro.c===true, ro);
    await page.evaluate(()=>{ document.querySelector('.bw-drawer').scrollTo(0,0); });
    await page.screenshot({path:`${OUT}/window-${vp.n}.png`, fullPage:false});
    // remove one item
    await page.click('[data-bv-del]'); await page.waitForTimeout(300);
    check('the bin removes an item', await page.evaluate(()=>document.querySelectorAll('.bv-line').length===2));
    // ---- print sheet: details left, parent sticker right; QC row shows its own boxes
    if(vp.n==='desktop'){
      await page.evaluate(()=>printDocumentedBatchSheet('B1')); await page.waitForTimeout(1200);
      const pr=await page.evaluate(()=>{ const a=document.getElementById('print-area'); const info=a.querySelector('.bsp-info'), stk=a.querySelector('.bsp-stk'); if(!info||!stk) return {missing:true, html:a.innerHTML.slice(0,200)}; const ri=info.getBoundingClientRect(), rs=stk.getBoundingClientRect(); const hasQr=!!stk.querySelector('svg.vs-qr path'); const qcTxt=[...a.querySelectorAll('.bsp-qc tr')].map(t=>t.innerText.replace(/\s+/g,' ')).join(' || '); return {infoLeft:Math.round(ri.left), infoRight:Math.round(ri.right), stkLeft:Math.round(rs.left), stkW:Math.round(rs.width), hasQr, label:stk.querySelector('.bsp-stk-k').textContent, keys:[...info.querySelectorAll('td.k')].map(t=>t.textContent), qcTxt, cols:info.querySelectorAll('tr').length}; });
      check('print: details table is on the LEFT and the Parent Vessel sticker preview (with QR) on the RIGHT', !pr.missing && pr.infoRight<=pr.stkLeft && pr.hasQr && /Parent Vessel sticker/i.test(pr.label), pr);
      check('print: details are one column (Batch size, Machine, ... Started, Completed)', pr.keys && pr.keys.includes('Batch size') && pr.keys.includes('Completed') && pr.cols===pr.keys.length, pr.keys);
      check('print QC rows list their own boxes (1st: Viscosity Color Fragrance; 2nd: Weight Hand Print Code Insert and Lid QC Sticker)', /1st QC.*Viscosity.*Color.*Fragrance/.test(pr.qcTxt) && /2nd QC.*Weight.*Hand Print Code.*Insert and Lid.*QC Sticker/.test(pr.qcTxt), pr.qcTxt);
      await page.emulateMedia({media:'print'});
      const pdf=await page.pdf({format:'A4',printBackground:true,margin:{top:'8mm',bottom:'8mm',left:'8mm',right:'8mm'}}); fs.writeFileSync(`${OUT}/sheet.pdf`,pdf);
      const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length; check('print: still 1-2 A4 pages', pages>=1 && pages<=2, pages);
      await page.emulateMedia({media:'screen'});
    }
    check('no page errors', errs.length===0, errs);
    await ctx.close();
  }
  await browser.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`);
})();
function innerHeightGuess(h){ return h; }
