const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:1000},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const pg=await (await b.newContext({viewport:{width:vp.w,height:vp.h}})).newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  window.lorryKick=()=>{};window.lorryRefresh=async()=>{};window.__rpc=[];window.lorryRpc=async(n,a)=>{window.__rpc.push([n,a]);return {}};window.lorryRefreshNow=async()=>{};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','deliveryruns','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.staff=[{id:'S1',name:'Nuwan',photo:null}];
  state.orders=[1,2,3].map(i=>({id:'O'+i,orderNumber:'SO'+i,customer:'Customer '+i,address:'Street '+i+', Colombo',courierService:'AC Delivery',stage:3,createdAt:new Date().toISOString(),history:[]}));
  state._lorryDrivers=[{id:'D1',name:'Nuwan'},{id:'D2',name:'Kasun'}];
  const today=todayStr();
  state._runs=[
   {id:'RUN-3',status:'active',driverName:'Nuwan',runDate:today,startedAt:new Date().toISOString(),stops:[{seq:1,status:'delivered',customer:'Ella Inn',orderNumber:'SO9',orderId:'X9',address:'Ella',at:new Date().toISOString()},{seq:2,status:'not_home',customer:'Ayur Villa',orderNumber:'SO8',orderId:'X8',address:'Galle',note:'Gate locked',at:new Date().toISOString()},{seq:3,status:'pending',customer:'High Point',orderNumber:'SO7',orderId:'X7',address:'Kandy'}]},
   {id:'RUN-2',status:'planned',driverName:'Kasun',runDate:today,stops:[{seq:1,status:'pending',customer:'Star Gate',orderNumber:'SO6',orderId:'X6'}]},
   {id:'RUN-1',status:'finished',driverName:'Nuwan',runDate:today,stops:[{seq:1,status:'delivered',customer:'Bappas',orderNumber:'SO5',orderId:'X5'}]}];
  state._lorryLoaded={deliveryruns:true};state._runDraft=null;state._runTab=null;state.page='deliveryruns';render();});
 await pg.waitForSelector('.dr-tiles');await pg.waitForTimeout(300);
 const r=await pg.evaluate(()=>({tiles:[...document.querySelectorAll('.dr-tile')].map(t=>t.innerText.replace(/\n+/g,' ')),tabs:[...document.querySelectorAll('.dr-tab')].map(t=>t.innerText.replace(/\n+/g,' ')),on:(document.querySelector('.dr-tab.on')||{}).innerText,runs:[...document.querySelectorAll('.dr-run')].map(x=>x.innerText.replace(/\n+/g,' | ').slice(0,800)),pick:document.querySelectorAll('[data-run-pick]').length}));
 check('summary tiles: On the road 1, Not started 1, Finished today 1, Waiting for a lorry 3',/On the road 1/.test(r.tiles[0])&&/Not started 1/.test(r.tiles[1])&&/Finished today 1/.test(r.tiles[2])&&/Waiting for a lorry 3/.test(r.tiles[3]),r.tiles);
 check('tabs with counts; the On the road tab is open by default',r.tabs.join('|').replace(/\s+/g,' ')==='On the road 1|Not started 1|Finished 1|All 3'&&/On the road/.test(r.on),r);
 check('the run card shows driver, progress "2 of 3 done" and the stop timeline with statuses',/Nuwan/.test(r.runs[0])&&/2 of 3 done/.test(r.runs[0])&&/1 delivered/.test(r.runs[0])&&/1 not at home/.test(r.runs[0])&&/Gate locked/.test(r.runs[0]),r.runs);
 const geo=await pg.evaluate(()=>({dots:[...document.querySelectorAll('.dr-run .dr-stop')].map(s=>s.className.replace('dr-stop ','')),bar:document.querySelector('.dr-run .lorry-progress span').style.width}));
 check('stop dots are green / amber / grey and the bar is 67%',geo.dots.join()==='ok,warn,'&&geo.bar==='67%',geo);
 await pg.click('[data-run-tab="planned"]');await pg.waitForTimeout(150);
 check('Not started tab shows only the planned run with its Cancel button',await pg.evaluate(()=>document.querySelectorAll('.dr-run').length===1&&!!document.querySelector('[data-run-cancel="RUN-2"]')));
 await pg.click('[data-run-tab="all"]');await pg.waitForTimeout(150);
 check('All shows the three runs',await pg.evaluate(()=>document.querySelectorAll('.dr-run').length===3));
 // builder
 await pg.selectOption('#run-driver','D1');await pg.waitForTimeout(150);
 check('choosing a driver shows his avatar and keeps Create disabled until orders are picked',await pg.evaluate(()=>!!document.querySelector('.dr-dav')&&document.getElementById('btn-run-create').disabled&&/Nothing picked yet/.test(document.querySelector('.dr-sum').innerText)));
 await pg.click('[data-run-pick="O2"]');await pg.click('[data-run-pick="O1"]');await pg.waitForTimeout(150);
 const bd=await pg.evaluate(()=>({seq:[...document.querySelectorAll('[data-run-pick] .lorry-seq')].map(s=>s.textContent),sum:document.querySelector('.dr-sum').innerText,dis:document.getElementById('btn-run-create').disabled,btn:document.getElementById('btn-run-create').innerText}));
 check('orders are numbered in the order tapped; the footer says "2 stops for Nuwan"',bd.seq.join()==='2,1,'&&/2 stops for Nuwan/.test(bd.sum)&&!bd.dis&&/Create run \(2\)/.test(bd.btn),bd);
 await pg.click('#btn-run-create');await pg.waitForTimeout(250);
 check('Create run calls run_create with the driver and the orders in order',await pg.evaluate(()=>JSON.stringify(window.__rpc.find(x=>x[0]==='run_create'))==='["run_create",{"p_driver_id":"D1","p_order_ids":["O2","O1"]}]'),await pg.evaluate(()=>window.__rpc));
 await pg.click('[data-run-tab="active"]');await pg.click('[data-run-end="RUN-3"]');await pg.waitForTimeout(200);
 check('End run still asks first',await pg.evaluate(()=>/End this run now/.test(document.body.innerText)));
 await pg.evaluate(()=>closeModal());
 await pg.screenshot({path:`runs-${vp.n}.png`,fullPage:true});
 check('no horizontal scroll',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));
 // empty states
 await pg.evaluate(()=>{state._runs=[];state._runTab=null;state.orders=[];state._runDraft=null;render();});await pg.waitForTimeout(200);
 check('with nothing: friendly empty states',await pg.evaluate(()=>/No lorry is on the road/.test(document.querySelector('.dr-empty').innerText)&&/No AC Delivery orders are waiting/.test(document.querySelector('.dr-none').innerText)));
 check('no page errors',errs.length===0,errs);
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
