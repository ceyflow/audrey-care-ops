const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..'); const OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/';
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:1000},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h}});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0');localStorage.setItem('audrey_ios_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{
  window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];
  state.session={name:'Admin',role:'Admin',staffName:'Admin'};state.loaded=true;state._navReplace=true;
  const day=86400000,now=Date.now(),mk=(i,ago,done)=>({id:'O'+i,orderNumber:'O'+i,customer:'C'+i,product:'x',stage:done?3:0,priority:'Medium',createdAt:new Date(now-ago*day).toISOString(),completedAt:done?new Date(now-(ago-0.2)*day).toISOString():null,history:[]});
  const o=[];let k=0;
  [[0,15,16],[1,11,13],[4,13,13],[6,15,13],[8,9,9],[9,12,12],[12,10,11],[16,7,7]].forEach(([ago,r,d])=>{for(let i=0;i<r;i++)o.push(mk(k++,ago,i<d));});
  [[8,6],[10,3],[13,8]].forEach(([ago,r])=>{for(let i=0;i<r;i++)o.push(mk(k++,ago+0,false));});
  state.orders=o;state._ocView=null;try{localStorage.removeItem('audrey_oc_view')}catch(e){}
  state.page='dashboard';state._dashPeriod='7d';render();});
 await pg.waitForSelector('#dash-orders-chart');await pg.waitForTimeout(500);
 const q=async()=>pg.evaluate(()=>({paths:[...document.querySelectorAll('#dash-orders-chart .oc-svg path')].map(p=>p.getAttribute('class')),bars:document.querySelectorAll('#dash-orders-chart .oc-bar').length,dots:document.querySelectorAll('#dash-orders-chart .oc-dot').length,chips:[...document.querySelectorAll('#dash-orders-chart [data-oc-chip]')].map(c=>c.dataset.ocChip+':'+c.classList.contains('on')),hs:document.documentElement.scrollWidth>innerWidth+1,seg:[...document.querySelectorAll('#dash-orders-chart .oc-seg-b.on')].map(x=>x.textContent)}));
 let st=await q();
 check('default = Area, both series, smooth curves + area fills',st.seg[0]==='Area'&&st.paths.filter(c=>c==='oc-area').length===2&&st.paths.includes('oc-line oc-line-recv')&&st.paths.includes('oc-line oc-line-done'),st);
 const colors=await pg.evaluate(()=>{const g=s=>getComputedStyle(document.querySelector(s)).stroke;return{recv:g('.oc-line-recv'),done:g('.oc-line-done')}});
 check('the two lines are different colours',colors.recv!==colors.done,colors);
 // hover tooltip
 await pg.locator('#dash-orders-chart .oc-canvas').scrollIntoViewIfNeeded();await pg.evaluate(()=>window.scrollBy(0,150));await pg.waitForTimeout(150);let box=await pg.locator('#dash-orders-chart .oc-canvas').boundingBox();await pg.mouse.move(box.x+box.width*0.95,box.y+60);await pg.waitForTimeout(150);
 let tip=await pg.evaluate(()=>{const t=document.querySelector('#dash-orders-chart .oc-tip');return{vis:getComputedStyle(t).display!=='none',txt:t.innerText.replace(/\n/g,' | ')}});
 check('hover shows date, Received, Picked up and Net',tip.vis&&/Received/.test(tip.txt)&&/Picked up/.test(tip.txt)&&/Net/.test(tip.txt),tip);
 await pg.locator('#dash-orders-chart').screenshot({path:OUT+`chart-area-${vp.n}.png`});
 await pg.click('#dash-orders-chart [data-oc-type="line"]');await pg.waitForTimeout(200);st=await q();
 check('Line style: no area fills',st.seg[0]==='Line'&&!st.paths.includes('oc-area')&&st.paths.includes('oc-line oc-line-recv'),st);
 await pg.click('#dash-orders-chart [data-oc-chip="prev"]');await pg.waitForTimeout(200);st=await q();
 check('Compare with before adds the dashed line and a legend entry',st.paths.includes('oc-line oc-line-prev')&&await pg.evaluate(()=>/previous 7 days/.test(document.querySelector('#dash-orders-chart .oc-legend').innerText)),st);
 box=await pg.locator('#dash-orders-chart .oc-canvas').boundingBox();await pg.mouse.move(box.x+box.width*0.2,box.y+80);await pg.waitForTimeout(120);
 check('tooltip has a "Before" row when comparing',await pg.evaluate(()=>/Before/.test(document.querySelector('#dash-orders-chart .oc-tip').innerText)));
 await pg.locator('#dash-orders-chart').screenshot({path:OUT+`chart-line-${vp.n}.png`});
 await pg.click('#dash-orders-chart [data-oc-chip="pick"]');await pg.waitForTimeout(200);st=await q();
 check('hiding Picked up leaves only the Received line',!st.paths.includes('oc-line oc-line-done')&&st.paths.includes('oc-line oc-line-recv')&&st.chips.includes('pick:false'),st);
 await pg.click('#dash-orders-chart [data-oc-chip="recv"]');await pg.waitForTimeout(200);st=await q();
 check('the chart never goes empty (turning off the last series turns the other on)',st.chips.some(c=>c.endsWith(':true')),st.chips);
 await pg.evaluate(()=>ocSetView({recv:true,pick:true,prev:false}));await pg.waitForTimeout(200);
 await pg.click('#dash-orders-chart [data-oc-type="bars"]');await pg.waitForTimeout(200);st=await q();
 check('Bars style: two bars a day, no lines, no Compare chip',st.seg[0]==='Bars'&&st.bars===14&&!st.paths.includes('oc-line oc-line-recv')&&!st.chips.some(c=>c.startsWith('prev')),st);
 const bb=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('#dash-orders-chart .oc-bar')].map(b=>b.getBoundingClientRect());return bs.every(r=>r.width>1&&r.left>=0)});
 check('bars have width and sit inside the chart',bb);
 box=await pg.locator('#dash-orders-chart .oc-canvas').boundingBox();await pg.mouse.move(box.x+box.width*0.93,box.y+90);await pg.waitForTimeout(150);
 check('bar hover reads the right day (last bar = today: 15 received, 13? shown)',await pg.evaluate(()=>/Received[\s\S]*Picked up/.test(document.querySelector('#dash-orders-chart .oc-tip').innerText)&&document.querySelectorAll('#dash-orders-chart .oc-bar.on').length===2));
 await pg.locator('#dash-orders-chart').screenshot({path:OUT+`chart-bars-${vp.n}.png`});
 // periods
 await pg.click('#dash-orders-chart [data-dash-period="30d"]');await pg.waitForTimeout(300);st=await q();
 check('30D keeps the chosen style (Bars) and shows 30 days',st.seg[0]==='Bars'&&st.bars===60,st.bars);
 await pg.click('#dash-orders-chart [data-oc-type="area"]');await pg.click('#dash-orders-chart [data-dash-period="90d"]');await pg.waitForTimeout(300);st=await q();
 check('90D (weekly) draws smooth areas',st.paths.filter(c=>c==='oc-area').length===2&&!st.hs,st);
 // remembered after a reload of the view state
 const saved=await pg.evaluate(()=>localStorage.getItem('audrey_oc_view'));check('the choice is remembered on this device',/"type":"area"/.test(saved),saved);
 check('no page errors',errs.length===0,errs);
 await ctx.close();}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
