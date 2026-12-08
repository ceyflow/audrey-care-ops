const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..'), OUT='/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/archall';fs.mkdirSync(OUT,{recursive:true});
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function boot(b,port,vp,role){const ctx=await b.newContext({viewport:vp,hasTouch:vp.width<500,isMobile:vp.width<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(([role])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__fail=false;window.__saves=0;window.save=async()=>{window.__saves++;return !window.__fail};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}},{name:'Packing',status:'Active',pages:['orders'],permissions:{orders_archive_now:false}}];
  state.session={name:'Tester',role:role,staffName:'packing'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'AC',label:'AC Delivery'},{key:'CP',label:'CityPak'}];
  const last=STAGES.length-1,now=Date.now();
  const mk=(id,c,line,stage,pri)=>({id,orderNumber:'SO'+id,customer:c,product:'x',courierService:line,stage,priority:pri||'High',createdAt:new Date(now-9e6).toISOString(),completedAt:stage===last?new Date(now-600000).toISOString():null,history:[]});
  state.orders=[mk('1','Sunliya','AC',last),mk('2','Indi Villa','AC',last),mk('3','Cash Customer','AC',last),mk('4','Dutch Point','CP',last),mk('5','Niwahana','CP',last),mk('6','Still packing','AC',1),mk('7','Received one','CP',0)];
  state.page='orders';state.ordersView='kanban';render();},[role]);
 await pg.waitForTimeout(400);return {ctx,pg,errs};}
(async()=>{const b=await chromium.launch();const port=server.address?0:0;await new Promise(r=>server.listen(0,r));const pt=server.address().port;
// ---- Kanban, Admin
{const {ctx,pg,errs}=await boot(b,pt,{width:1400,height:800},'Admin');
 const n=await pg.evaluate(()=>[...document.querySelectorAll('.column [data-col-menu]')].map(x=>x.dataset.colMenu+':'+x.closest('.column').querySelector('.count').innerText));
 check('kanban: a 3-dots button in the header of the picked-up column of each delivery line (and only there)',n.join()==='AC:3,CP:2',n);
 check('kanban: no loose "Archive all" row any more, the title stays on ONE line',await pg.evaluate(()=>!document.querySelector('.col-archive')&&[...document.querySelectorAll('.column-head .name')].every(e=>e.getBoundingClientRect().height<26)));
 await pg.click('[data-col-menu="AC"]');await pg.waitForTimeout(200);
 const mm=await pg.evaluate(()=>{const p=document.querySelector('.col-pop');const r=p&&p.getBoundingClientRect();return {txt:p&&p.innerText.trim(),inView:r&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,exp:document.querySelector('[data-col-menu="AC"]').getAttribute('aria-expanded'),parentBody:p&&p.parentElement===document.body}});
 check('kanban: the 3 dots open a small menu with "Archive all 3 picked-up orders", fully on screen',mm.txt==='Archive all 3 picked-up orders'&&mm.inView&&mm.exp==='true'&&mm.parentBody,mm);
 await pg.screenshot({path:OUT+'/menu.png'});
 await pg.keyboard.press('Escape');await pg.waitForTimeout(150);
 check('Escape closes the menu',await pg.evaluate(()=>!document.querySelector('.col-pop')&&document.querySelector('[data-col-menu="AC"]').getAttribute('aria-expanded')==='false'));
 await pg.click('[data-col-menu="AC"]');await pg.waitForTimeout(150);await pg.mouse.click(700,120);await pg.waitForTimeout(150);
 check('an outside click closes the menu',await pg.evaluate(()=>!document.querySelector('.col-pop')));
 await pg.click('[data-col-menu="AC"]');await pg.waitForTimeout(150);await pg.click('[data-col-menu="CP"]');await pg.waitForTimeout(150);
 check('opening the other list\'s menu closes the first (one at a time)',await pg.evaluate(()=>document.querySelectorAll('.col-pop').length===1));
 await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
 await pg.screenshot({path:OUT+'/kanban.png'});
 await pg.click('[data-col-menu="AC"]');await pg.waitForTimeout(150);await pg.click('.col-pop button');await pg.waitForTimeout(300);
 const q=await pg.evaluate(()=>({txt:document.querySelector('.modal').innerText.replace(/\s+/g,' '),btn:document.getElementById('btn-confirm-action')&&document.getElementById('btn-confirm-action').innerText,hasPw:!!document.getElementById('confirm-action-password')}));
 check('kanban: asks first, names the count and the list, no password',/Move 3 picked-up orders from AC Delivery/.test(q.txt)&&/Archive all 3/.test(q.btn)&&!q.hasPw,q);
 await pg.screenshot({path:OUT+'/confirm.png'});
 await pg.click('#btn-cancel-confirm-action');await pg.waitForTimeout(250);
 check('cancel archives nothing',await pg.evaluate(()=>state.orders.filter(o=>o.archived).length===0));
 await pg.click('[data-col-menu="AC"]');await pg.waitForTimeout(150);await pg.click('.col-pop button');await pg.waitForTimeout(250);await pg.click('#btn-confirm-action');await pg.waitForTimeout(400);
 const r=await pg.evaluate(()=>({arch:state.orders.filter(o=>o.archived).map(o=>o.id).sort().join(),saves:window.__saves,open:!!document.querySelector('.modal'),still:state.orders.filter(o=>!o.archived).length}));
 check('confirm archives exactly the 3 AC picked-up orders (CityPak ones and unfinished orders untouched), saves once, window closed',r.arch==='1,2,3'&&r.saves===1&&!r.open&&r.still===4,r);
 check('the archived orders have an archive time and appear in the archive list',await pg.evaluate(()=>archivedOrders().length===3&&archivedOrders().every(o=>o.archivedAt)));
 check('the AC 3-dots button is gone (nothing left), CityPak one remains',await pg.evaluate(()=>[...document.querySelectorAll('.column [data-col-menu]')].map(x=>x.dataset.colMenu).join()==='CP'));
 // failed save rolls back
 await pg.evaluate(()=>{window.__fail=true});await pg.click('[data-col-menu="CP"]');await pg.waitForTimeout(150);await pg.click('.col-pop button');await pg.waitForTimeout(250);await pg.click('#btn-confirm-action');await pg.waitForTimeout(500);
 check('a failed save puts the orders back on the board',await pg.evaluate(()=>state.orders.filter(o=>o.archived).length===3&&state.orders.find(o=>o.id==='4').archived!==true));
 check('no page errors (kanban)',errs.length===0,errs);await ctx.close();}
// ---- Packing (no permission)
{const {ctx,pg}=await boot(b,pt,{width:1400,height:800},'Packing');
 check('role without the "Archive an order immediately" switch sees NO 3-dots / Archive all',await pg.evaluate(()=>!document.querySelector('[data-archive-picked],[data-col-menu]')));await ctx.close();}
// ---- filter: only visible orders
{const {ctx,pg}=await boot(b,pt,{width:1400,height:800},'Admin');
 await pg.evaluate(()=>{ordersFilter().q='Sunliya';render();});await pg.waitForTimeout(300);
 const n=await pg.evaluate(()=>archivePickedTargets('AC').map(o=>o.id).join());
 check('with a search on, only the orders you can see are archived (Sunliya = order 1)',n==='1',n);await ctx.close();}
// ---- List view
{const {ctx,pg}=await boot(b,pt,{width:1400,height:800},'Admin');
 await pg.evaluate(()=>{const c=ordersLayout();c.mode='list';ordersLayoutSave&&ordersLayoutSave();render();});await pg.waitForTimeout(400);
 const t=await pg.evaluate(()=>[...document.querySelectorAll('.ol-head [data-archive-picked]')].map(x=>x.dataset.archivePicked+':'+x.innerText).join('|'));
 check('list view: "Archive picked up (N)" on each line heading that has picked-up orders',/AC:Archive picked up \(3\)/.test(t)&&/CP:Archive picked up \(2\)/.test(t),t);
 await pg.screenshot({path:OUT+'/list.png'});await ctx.close();}
// ---- Phone
{const {ctx,pg,errs}=await boot(b,pt,{width:390,height:844},'Admin');
 await pg.evaluate(()=>{state._oqLine='AC';state._oqStage=STAGES.length-1;render();});await pg.waitForTimeout(400);
 const t=await pg.evaluate(()=>{const e=document.querySelector('.oq-archive-all');return e?e.innerText:null});
 check('phone: the Picked-up tab shows "Archive all 3 picked-up orders"',t==='Archive all 3 picked-up orders',t);
 await pg.evaluate(()=>{state._oqStage=0;render();});await pg.waitForTimeout(300);
 check('phone: no button on the other tabs',await pg.evaluate(()=>!document.querySelector('.oq-archive-all')));
 await pg.evaluate(()=>{state._oqStage=STAGES.length-1;render();});await pg.waitForTimeout(300);
 await pg.screenshot({path:OUT+'/phone.png'});
 await pg.tap('.oq-archive-all');await pg.waitForTimeout(500);await pg.tap('#btn-confirm-action');await pg.waitForTimeout(500);
 check('phone: confirm archives the 3',await pg.evaluate(()=>state.orders.filter(o=>o.archived).length===3));
 check('no page errors (phone)',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();})();
