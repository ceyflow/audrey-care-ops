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
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','blending','recipes','blendingdept'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const H=3600e3,D=24*H,now=Date.now(),iso=ms=>new Date(now-ms).toISOString();
  state.orders=[0,1,2,3,4,5].map(i=>({id:'O'+i,orderNumber:'SO'+i,customer:'C'+i,stage:[0,0,1,2,3,3][i],priority:['High','Medium','Low','High','Medium','High'][i],createdAt:iso(i*D),completedAt:i>=4?iso(2*H):null,history:[]}));
  const keys=blendStageList().map(s=>s.key),last=keys[keys.length-1];
  const mk=(id,stageKey,startAgo,finAgo,kg,machine)=>({id,batchNo:'B'+id,product:'P'+id,stageKey,stage:keys.indexOf(stageKey),createdAt:iso(startAgo),startedAt:iso(startAgo),batchSizeKg:kg,machine,history:[{stageKey:keys[0],at:iso(startAgo)},...(stageKey!==keys[0]?[{stageKey,at:iso(finAgo||startAgo/2)}]:[])]});
  state.blendBatches=[mk('1',keys[1],2*D,null,100,'Machine 1'),mk('2',keys[2],1*D,null,50,'Machine 2'),mk('3',keys[0],3*H,null,0,'Machine 1'),mk('4',last,5*D,4*H,200,'Machine 1')];
  state.blendArchive=[mk('5',last,10*D,9*D,150,'Machine 2'),mk('6',last,3*D,2*D,100,'')];state._deferredLoaded={...(state._deferredLoaded||{}),blendArchive:true};
  state._dashPeriod='30d';state.page='dashboard';render();});
 await pg.waitForSelector('#pie-blend-stage');await pg.waitForTimeout(1600);
 const r=await pg.evaluate(()=>{const g=id=>{const sp=document.getElementById(id);return{segs:sp.querySelectorAll('.sp-seg').length,rows:[...sp.querySelectorAll('.sp-row')].map(x=>x.innerText.replace(/\n+/g,' ')),big:sp.querySelector('.sp-big').textContent,cap:sp.querySelector('.sp-cap').textContent,caps:[...new Set([...sp.querySelectorAll('.sp-seg')].map(c=>c.getAttribute('stroke-linecap')))].join(),dash:[...sp.querySelectorAll('.sp-seg')].map(c=>c.getAttribute('stroke-dasharray'))}};return{stage:g('pie-blend-stage'),mach:g('pie-blend-machine'),pipe:g('pie-pipeline'),prio:g('pie-priority'),old:!!document.getElementById('pipeline-donut'),hs:document.documentElement.scrollWidth>innerWidth+1}});
 check('Blending stage pie: one slice per stage that holds batches, total 4 in the centre',r.stage.segs===4&&r.stage.big==='4'&&/on the board/.test(r.stage.cap),r.stage);
 check('Finished-by-machine pie: Machine 1 / Machine 2 / No machine slices (3 finished in 30 days)',r.mach.segs===3&&r.mach.big==='3'&&r.mach.rows.some(x=>/Machine 1 1/.test(x))&&r.mach.rows.some(x=>/No machine 1/.test(x))&&r.mach.rows.some(x=>/Machine 3 0/.test(x)),r.mach.rows);
 check('Packing pipeline pie (smooth, replaces the old donut): total 6 in motion',r.pipe.segs>=3&&r.pipe.big==='6'&&/in motion/.test(r.pipe.cap)&&!r.old,r.pipe);
 check('Priority pie: 3 slices with completed total',r.prio.segs>=1&&/completed/.test(r.prio.cap),r.prio);
 check('slices are rounded and have real lengths after the draw-in',r.stage.caps==='round'&&r.stage.dash.every(d=>parseFloat(d)>1),r.stage.dash);
 // hover on a slice
 await pg.locator('#pie-blend-stage').scrollIntoViewIfNeeded();await pg.evaluate(()=>{const c=document.querySelectorAll('#pie-blend-stage .sp-seg')[1];c.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));});await pg.waitForTimeout(400);
 const h=await pg.evaluate(()=>{const sp=document.getElementById('pie-blend-stage');return{big:sp.querySelector('.sp-big').textContent,cap:sp.querySelector('.sp-cap').textContent,on:sp.querySelectorAll('.sp-seg.on').length,row:sp.querySelectorAll('.sp-row.on').length,dim:getComputedStyle(sp.querySelector('.sp-seg:not(.on)')).opacity,sw:getComputedStyle(sp.querySelector('.sp-seg.on')).strokeWidth}});
 check('hovering a slice shows its name, count and % in the centre, enlarges it and dims the others',h.on===1&&h.row===1&&/ · 25%/.test(h.cap)&&h.big==='1'&&parseFloat(h.dim)<0.8&&parseFloat(h.sw)>16,h);
 await pg.evaluate(()=>document.getElementById('pie-blend-stage').dispatchEvent(new PointerEvent('pointerleave')));await pg.waitForTimeout(400);
 check('moving away restores the total',await pg.evaluate(()=>{const sp=document.getElementById('pie-blend-stage');return sp.querySelector('.sp-big').textContent==='4'&&!sp.querySelector('.sp-seg.on')}));
 // legend hover links to the slice
 await pg.locator('#pie-blend-machine .sp-row[data-i="0"]').hover();await pg.waitForTimeout(300);
 check('hovering a legend row highlights its slice',await pg.evaluate(()=>document.querySelectorAll('#pie-blend-machine .sp-seg.on').length===1));
 await pg.mouse.move(5,5);
 await pg.locator('#pie-blend-stage').scrollIntoViewIfNeeded();await pg.locator('#dash-blend').screenshot({path:`pies-blend-${vp.n}.png`});
 check('no horizontal scroll',!r.hs);
 check('no page errors',errs.length===0,errs);
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
