const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
const pg=await ctx.newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
 state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
 state.orderSettings={...(state.orderSettings||{}),dragEnabled:true};
 state.deliveryLines=[{key:'CityPak',label:'Citypak deliveries'},{key:'AC',label:'AC deliveries'}];
 const d=3600e3,now=Date.now(),td=new Date(),dk=n=>{const x=new Date(td.getFullYear(),td.getMonth(),td.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 const mk=(i,c,line,stage,pri,due,assignee,agoH,prod,notes,color)=>({id:'O'+i,orderNumber:'SO'+i,customer:c,product:prod||'Shampoo 30ml',stage,priority:pri,courierService:line,notes:notes||'',color:color||null,assignee:assignee||null,dueDate:due,createdAt:new Date(now-agoH*d).toISOString(),completedAt:stage===3?new Date(now-d).toISOString():null,history:[{stage,at:new Date(now-agoH*d).toISOString(),by:'x'}]});
 state.orders=[mk(1,'Pitch Capital','CityPak',1,'Medium',dk(-3),'Vihanga',30,'Hand soap','Hand print only','#8450d8'),mk(2,'Star Gate','CityPak',1,'Medium',dk(2),'Packing',2),mk(3,'Inax Pvt','CityPak',3,'High',dk(-3),null,2),mk(4,'Bappas Place','CityPak',0,'High',dk(-1),null,50),mk(5,'Intage Cabana','CityPak',0,'Low',dk(5),'Vihanga',1),
  mk(6,'Raawana Marketing','AC',3,'High',dk(-9),null,3),mk(7,'Ranvel Holdings','AC',2,'High',dk(0),'Packing',5)];
 try{localStorage.removeItem('audrey_orders_layout')}catch(e){} state._ordersLayout=null;state._ordersFilter=null;state.page='orders';render();});
await pg.waitForSelector('#btn-orders-settings');
const q=()=>pg.evaluate(()=>({mode:ordersLayout().mode,cards:document.querySelectorAll('.board .card[data-order]').length,rows:document.querySelectorAll('.ol-row').length,cols:document.querySelectorAll('.board > .column').length,drag:[...document.querySelectorAll('.board .card[data-order]')].filter(c=>c.getAttribute('draggable')==='true').length,pill:!!document.getElementById('btn-os-clear'),pillTxt:(document.getElementById('btn-os-clear')||{}).innerText,hs:document.documentElement.scrollWidth>innerWidth+1}));
let s=await q();
check('default: Kanban, search box + gear present, cards draggable, no filter pill',s.mode==='kanban'&&s.cards===7&&s.cols===8&&s.drag===7&&!s.pill&&await pg.evaluate(()=>!!document.getElementById('os-search')),s);
// ---- search
await pg.fill('#os-search','star');await pg.waitForTimeout(250);s=await q();
check('typing in the search box filters the cards and keeps the cursor in the box',s.cards===1&&await pg.evaluate(()=>document.activeElement.id==='os-search'&&document.getElementById('os-search').value==='star'),s);
check('a filter pill shows and card dragging is paused while it is on',s.pill&&/1 filter/.test(s.pillTxt)&&s.drag===0,s);
await pg.click('#btn-os-clear');await pg.waitForTimeout(200);s=await q();
check('the pill clears the search',s.cards===7&&!s.pill&&s.drag===7,s);
// ---- filters from Settings
await pg.click('#btn-orders-settings');await pg.waitForTimeout(100);
await pg.check('[data-os-flt="overdue"]',{force:true});await pg.waitForTimeout(150);s=await q();
check('Overdue only: only open orders past their due date (Pitch Capital, Bappas)',s.cards===2&&s.pill,s);
await pg.check('[data-os-flt="high"]',{force:true});await pg.waitForTimeout(150);s=await q();
check('Overdue + High priority combine (Bappas only)',s.cards===1&&/2 filters/.test(s.pillTxt),s);
await pg.uncheck('[data-os-flt="overdue"]',{force:true});await pg.uncheck('[data-os-flt="high"]',{force:true});
await pg.check('[data-os-flt="mine"]',{force:true});await pg.waitForTimeout(150);s=await q();
check('Assigned to me shows only my orders (Vihanga: 2)',s.cards===2,s);
await pg.uncheck('[data-os-flt="mine"]',{force:true});await pg.waitForTimeout(100);
// ---- hide picked up
await pg.check('[data-os-pref="hidePicked"]',{force:true});await pg.waitForTimeout(150);s=await q();
check('Hide picked up removes the last column and those orders (5 cards, 6 columns)',s.cards===5&&s.cols===6,s);
check('the gear shows a dot while something is hidden',await pg.evaluate(()=>document.getElementById('btn-orders-settings').classList.contains('has')));
await pg.uncheck('[data-os-pref="hidePicked"]',{force:true});await pg.waitForTimeout(100);
// ---- size
await pg.click('[data-os-density="compact"]');await pg.waitForTimeout(150);
check('Compact adds the compact class to every section',await pg.evaluate(()=>document.querySelectorAll('.board-section.ol-compact').length===2));
await pg.click('[data-os-density="comfortable"]');
// ---- kanban fields
await pg.click('[data-os-fields]');await pg.waitForTimeout(100);
check('Display fields lists the CARD fields in Kanban (7, incl. Time in stage)',await pg.evaluate(()=>[...document.querySelectorAll('[data-os-field]')].map(i=>i.dataset.osField).join()==='num,priority,note,assignee,due,product,wait'));
await pg.check('[data-os-field="due"]',{force:true});await pg.check('[data-os-field="assignee"]',{force:true});await pg.check('[data-os-field="wait"]',{force:true});await pg.waitForTimeout(150);
const card=await pg.evaluate(()=>{const c=[...document.querySelectorAll('.card[data-order]')].find(x=>x.innerText.includes('Pitch Capital'));return{txt:c.innerText.replace(/\n+/g,' | '),late:!!c.querySelector('.kx-due.late'),av:(c.querySelector('.kx-who')||{}).textContent,wait:/In progress|ago|day|hour|min/.test((c.querySelector('.kx')||{}).innerText||'')?'kc-w':''}});
check('Kanban cards can show due date (red when overdue), assignee and time in stage',/Due /.test(card.txt)&&card.late&&card.av==='Vihanga'&&/kc-w/.test(card.wait||''),card);
await pg.uncheck('[data-os-field="priority"]',{force:true});await pg.waitForTimeout(100);
check('a card field can be switched off (no priority pill left)',await pg.evaluate(()=>!document.querySelector('.card[data-order] .pill')));
// ---- list
await pg.click('[data-os-mode="list"]');await pg.waitForTimeout(150);s=await q();
check('List view shows 7 rows and its own fields (Move-on is one of them)',s.mode==='list'&&s.rows===7&&await pg.evaluate(()=>[...document.querySelectorAll('[data-os-field]')].map(i=>i.dataset.osField).includes('next')),s);
check('Move-on button on open orders only, with the right short text',await pg.evaluate(()=>{const rows=[...document.querySelectorAll('.ol-row')];const b=rows.map(r=>r.querySelector('.ol-next')&&r.querySelector('.ol-next').innerText.trim());return rows.filter(r=>r.classList.contains('ol-done')).every(r=>!r.querySelector('.ol-next'))&&b.filter(Boolean).length===5&&b.includes('Start processing ›')&&b.includes('To checking ›')&&b.includes('Mark picked up ›')}));
// order by due
await pg.click('[data-os-sort="due"]');await pg.waitForTimeout(150);
const dueOrder=await pg.evaluate(()=>[...document.querySelector('.ol-sec-wrap').querySelectorAll('.ol-name')].map(n=>n.textContent));
check('Order: Due puts the earliest due date first, picked up last',dueOrder[0]==='Pitch Capital'&&dueOrder[dueOrder.length-1]==='Inax Pvt',dueOrder);
await pg.click('[data-os-sort="waiting"]');await pg.waitForTimeout(150);
const waitOrder=await pg.evaluate(()=>[...document.querySelector('.ol-sec-wrap').querySelectorAll('.ol-name')].map(n=>n.textContent));
check('Order: Waiting puts the order waiting longest first (Bappas, 50 h)',waitOrder[0]==='Bappas Place',waitOrder);
// move on from the list
await pg.evaluate(()=>{window.triggerAutoOrderSms=async()=>{};});
await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
await pg.click('.ol-row:has-text("Star Gate") .ol-next',{position:{x:20,y:8}});await pg.waitForTimeout(400);
const sg=await pg.evaluate(()=>({stage:state.orders.find(o=>o.id==='O2').stage,modal:state.modal||''}));
check('Move-on advances the order one stage and does not open the order',sg.stage===2&&!/^order:/.test(sg.modal),sg);
// CityPak last step asks for the tag
await pg.evaluate(()=>{state.modal=null;state.orders.find(o=>o.id==='O7').courierService='CityPak';render();});await pg.waitForTimeout(150);
await pg.click('.ol-row:has-text("Ranvel") .ol-next',{position:{x:20,y:8}});await pg.waitForTimeout(250);
check('Mark picked up on a CityPak order asks for the tag first (same rule as the phone)',await pg.evaluate(()=>state.modal==='citypak:O7'&&state.orders.find(o=>o.id==='O7').stage===2),await pg.evaluate(()=>state.modal));
await pg.evaluate(()=>{closeModal();state.orders.find(o=>o.id==='O7').courierService='AC';render();});
// summary
await pg.click('#btn-orders-settings');await pg.waitForTimeout(100);
await pg.check('[data-os-pref="summary"]',{force:true});await pg.waitForTimeout(150);
const sm=await pg.evaluate(()=>[...document.querySelectorAll('.osum')].map(x=>x.innerText.replace(/\n/g,' ')));
check('Summary numbers show Open / High priority / Overdue / Waiting 24 h / Picked up',sm.length===5&&/^\d+ Open/.test(sm[0])&&sm.some(x=>/Overdue/.test(x)),sm);
await pg.click('button.osum[data-osum="overdue"]');await pg.waitForTimeout(150);s=await q();
check('clicking the Overdue number filters to overdue orders',s.pill&&await pg.evaluate(()=>ordersFilter().overdue===true),s);
await pg.click('#btn-os-clear');await pg.waitForTimeout(150);
// delivery lines
await pg.click('#btn-orders-settings');await pg.click('[data-os-lines]');await pg.waitForTimeout(100);
await pg.uncheck('[data-os-line="AC"]',{force:true});await pg.waitForTimeout(150);
check('a delivery line can be hidden for this device only',await pg.evaluate(()=>[...document.querySelectorAll('.ol-head h3')].map(h=>h.textContent).join()==='Citypak deliveries'));
await pg.click('[data-os-line="CityPak"]',{force:true});await pg.waitForTimeout(150);
check('the last visible line cannot be hidden',await pg.evaluate(()=>document.querySelectorAll('.ol-head h3').length>=1&&ordersLayout().hiddenLines.CityPak!==true));
await pg.check('[data-os-line="AC"]',{force:true});await pg.waitForTimeout(100);
// copy
await pg.click('[data-os-act="copy"]');await pg.waitForTimeout(400);
const clip=await pg.evaluate(()=>navigator.clipboard.readText());
check('Copy list as text puts the visible orders on the clipboard',/Packing board/.test(clip)&&/Citypak deliveries \(5\)/.test(clip)&&/Bappas Place — SO4/.test(clip),clip.split('\n').slice(0,6));
// remembered
const saved=await pg.evaluate(()=>localStorage.getItem('audrey_orders_layout'));
check('size, order, fields, lines and mode are remembered; filters and search are not',/"sort":"waiting"/.test(saved)&&/"kfields"/.test(saved)&&!/"q"/.test(saved)&&!/"high"/.test(saved),saved.slice(0,160));
// reset
await pg.evaluate(()=>{ordersFilter().high=true;});
await pg.click('#btn-orders-settings');await pg.click('[data-os-act="reset"]');await pg.waitForTimeout(250);
s=await q();
check('Reset this view returns to the standard Kanban and clears filters',s.mode==='kanban'&&s.cards===7&&!s.pill&&await pg.evaluate(()=>!localStorage.getItem('audrey_orders_layout')||!/waiting/.test(localStorage.getItem('audrey_orders_layout'))),s);
await pg.evaluate(()=>{ordersLayout().mode='list';render();});await pg.waitForTimeout(150);
await pg.screenshot({path:'settings2-list.png'});
await pg.click('#btn-orders-settings');await pg.click('[data-os-fields]');await pg.waitForTimeout(150);await pg.screenshot({path:'settings2-pop.png'});
check('no horizontal scroll',!(await q()).hs);
check('no page errors',errs.length===0,errs);
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
