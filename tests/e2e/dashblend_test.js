const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:1100},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const pg=await (await b.newContext({viewport:{width:vp.w,height:vp.h}})).newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0');localStorage.setItem('audrey_ios_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','blending','recipes','blendingdept'],permissions:{}},{name:'Packing',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const H=3600e3,D=24*H,now=Date.now(),iso=ms=>new Date(now-ms).toISOString();
  state.orders=[];
  const keys=blendStageList().map(s=>s.key),last=keys[keys.length-1];
  const mk=(id,stageKey,startAgo,finAgo,kg,sinceAgo)=>{const hist=[{stageKey:keys[0],at:iso(startAgo)}];if(stageKey!==keys[0])hist.push({stageKey,at:iso(sinceAgo!=null?sinceAgo:startAgo/2)});return{id,batchNo:'B'+id,product:'Shampoo '+id,stageKey,stage:keys.indexOf(stageKey),createdAt:iso(startAgo),startedAt:iso(startAgo),batchSizeKg:kg||0,history:hist,machine:'Machine 1'}};
  state.blendBatches=[mk('1',keys[1],2*D,null,100,30*H),mk('2',keys[2],1*D,null,50,2*H),mk('3',keys[0],3*H,null,0),mk('4',last,5*D,4*H,200,4*H)];
  state.blendArchive=[mk('5',last,10*D,9*D,150,9*D),mk('6',last,3*D,2*D,100,2*D)];state._deferredLoaded={...(state._deferredLoaded||{}),blendArchive:true};
  state.activeBatchM2={id:'R1',status:'running',machine:'Machine 2',product:'Gel',recipeName:'Shower Gel — Version 1',startedAt:iso(90*60000),steps:[],currentStep:0};
  state._dashPeriod='30d';try{localStorage.removeItem('audrey_oc_view')}catch(e){}
  state.page='dashboard';render();});
 await pg.waitForSelector('#dash-blend');await pg.waitForTimeout(500);
 const r=await pg.evaluate(()=>({tiles:[...document.querySelectorAll('.bd-tile')].map(t=>t.innerText.replace(/\n+/g,' ')),stages:[...document.querySelectorAll('#pie-blend-stage .sp-row')].map(s=>s.innerText.replace(/\n+/g,' ')),machines:[...document.querySelectorAll('.bd-m')].map(m=>m.innerText.replace(/\n+/g,' ')),cols:document.querySelectorAll('.bd-col').length,bars:document.querySelectorAll('.bd-pair i').length,hs:document.documentElement.scrollWidth>innerWidth+1,colors:{s:getComputedStyle(document.querySelector('.bd-pair i.s')).backgroundColor,f:getComputedStyle(document.querySelector('.bd-pair i.f')).backgroundColor}}));
 check('Blending panel shows on the Dashboard for a role with Blending',r.tiles.length===5,r.tiles);
 check('tiles: Running now 1 (Machine 2), On the board 3, Finished 3 in 30 days (kg 450), Started 6, Waiting 24 h+ 1',/Running now 1 Machine 2/.test(r.tiles[0])&&/On the board 3/.test(r.tiles[1])&&/Finished 3 in the last 30 days · 450 kg/.test(r.tiles[2])&&/Started 6/.test(r.tiles[3])&&/Waiting 24 h or more 1/.test(r.tiles[4]),r.tiles);
 check('stage pie legend: one row per stage with the right counts (4 batches)',r.stages.length>=7&&r.stages.reduce((n,s)=>n+Number((s.match(/ (\d+)(?: \d+%)?$/)||[0,0])[1]),0)===4,r.stages);
 check('machines: Machine 1 free, Machine 2 shows the running batch and how long',/Machine 1 Free/.test(r.machines[0])&&/Machine 2 Shower Gel · 1 h/.test(r.machines[1]),r.machines);
 check('30 day chart has 30 columns with bars for started and finished',r.cols===30&&r.bars===60,{cols:r.cols,bars:r.bars});
 check('Started and Finished use two different colours',r.colors.s!==r.colors.f,r.colors);
 // period toggle in the panel
 await pg.click('#dash-blend [data-dash-period="7d"]');await pg.waitForTimeout(300);
 const r7=await pg.evaluate(()=>({cols:document.querySelectorAll('.bd-col').length,fin:document.querySelectorAll('.bd-tile')[2].innerText.replace(/\n+/g,' ')}));
 check('the 7D / 30D / 90D buttons change the Blending chart too',r7.cols===7&&/Finished 2 in the last 7 days/.test(r7.fin),r7);
 await pg.click('#dash-blend [data-dash-period="90d"]');await pg.waitForTimeout(300);
 check('90D is weekly (13 columns)',await pg.evaluate(()=>document.querySelectorAll('.bd-col').length===13&&/per week/.test(document.getElementById('dash-blend').innerText)));
 await pg.click('#dash-blend [data-dash-period="30d"]');await pg.waitForTimeout(200);
 await pg.locator('#dash-blend').scrollIntoViewIfNeeded();await pg.locator('#dash-blend').screenshot({path:`dashblend-${vp.n}.png`});
 // a role without Blending does not see it
 await pg.evaluate(()=>{state.session={name:'packing',role:'Packing',staffName:'packing'};render();});await pg.waitForTimeout(300);
 check('a role without the Blending pages does not get the panel',await pg.evaluate(()=>!document.getElementById('dash-blend')));
 check('no horizontal scroll',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
 check('no page errors',errs.length===0,errs);
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
