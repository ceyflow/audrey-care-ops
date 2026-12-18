// Restoring an order from the Archive puts it back in "Picked Up by Delivery" and it STAYS there (owner, 2026-12-18: "when restore order from archive its not transferred to picked by delivery").
// Root cause was: restore only cleared `archived`, the order kept its old completedAt and the 2-hour archive sweep archived it again within minutes.
// Run against another copy of the app with:  node order_restore_test.js <folder with index.html>   (the old build fails the checks marked "stays").
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function boot(b,port,vp,role){const ctx=await b.newContext({viewport:vp,hasTouch:vp.width<500,isMobile:vp.width<500});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(([role])=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__fail=false;window.__saves=0;window.save=async()=>{window.__saves++;return !window.__fail};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}},{name:'Packing',status:'Active',pages:['orders'],permissions:{orders_restore_archived:false}}];
  state.session={name:'Tester',role:role,staffName:'tester'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'AC',label:'AC Delivery'},{key:'CP',label:'CityPak'}];
  const last=STAGES.length-1,now=Date.now(),H=3600e3;
  const mk=(id,c,line,extra)=>Object.assign({id,orderNumber:'SO'+id,customer:c,product:'x',courierService:line,stage:last,priority:'Medium',createdAt:new Date(now-30*H).toISOString(),completedAt:new Date(now-5*H).toISOString(),archived:true,archivedAt:new Date(now-3*H).toISOString(),history:[{stage:last,at:new Date(now-5*H).toISOString(),by:'Old'}]},extra||{});
  state.orders=[mk('1','Sunliya','AC'),mk('2','Dutch Point','CP'),mk('3','Pickme Customer','Pickme'),
    Object.assign(mk('4','Live one','AC'),{archived:false,archivedAt:null,stage:1,completedAt:null,history:[]})];
  state.page='orders';state.ordersView='archive';render();},[role]);
 await pg.waitForTimeout(400);return {ctx,pg,errs};}
const inColumn=(pg,id,line)=>pg.evaluate(([id,line])=>!!document.querySelector(`.column-body[data-stage="${STAGES.length-1}"][data-courier="${line}"] [data-order="${id}"]`),[id,line]);
(async()=>{const b=await chromium.launch();await new Promise(r=>server.listen(0,r));const pt=server.address().port;
// ---- Desktop, Admin
{const {ctx,pg,errs}=await boot(b,pt,{width:1400,height:800},'Admin');
 check('archive view lists the 3 archived orders, each with a Restore button',await pg.evaluate(()=>document.querySelectorAll('[data-restore-order]').length===3));
 await pg.click('[data-restore-order="1"]');await pg.waitForTimeout(300);
 const r=await pg.evaluate(()=>{const o=byId(state.orders,'1');const h=o.history[o.history.length-1];return {archived:o.archived,archivedAt:o.archivedAt,stage:o.stage,restoredAt:!!o.restoredAt,completedKept:o.completedAt===o.completedAt&&(Date.now()-new Date(o.completedAt).getTime())>4.9*3600e3,hist:h&&{stage:h.stage,restored:h.restored,by:h.by},histLen:o.history.length,saves:window.__saves,toast:state.toast,rows:document.querySelectorAll('[data-restore-order]').length}});
 check('restore: archived off, at the last stage, restore time stamped',r.archived===false&&!r.archivedAt&&r.stage===3&&r.restoredAt,r);
 check('restore: the real pickup time (completedAt) is left alone',r.completedKept,r);
 check('restore: a history line "Picked Up by Delivery" by the person, flagged restored',r.hist&&r.hist.stage===3&&r.hist.restored===true&&r.hist.by==='Tester'&&r.histLen===2,r.hist);
 check('restore: saved once, and the row leaves the Archive list at once',r.saves===1&&r.rows===2,{saves:r.saves,rows:r.rows});
 check('restore: the toast names the stage and the delivery list',/Picked Up by Delivery \(AC Delivery\)/.test(r.toast||''),r.toast);
 // the sweep (runs at load and every 2 minutes on every open page) must NOT take it back
 const sw=await pg.evaluate(()=>{const changed=sweepCompletedOrders();return {changed,archived:byId(state.orders,'1').archived}});
 check('stays: the archive sweep does not archive the restored order again',sw.changed===false&&sw.archived===false,sw);
 await pg.evaluate(()=>{state.ordersView='kanban';render();});await pg.waitForTimeout(300);
 check('stays: it shows in the Picked Up by Delivery column of its own list (AC Delivery)',await inColumn(pg,'1','AC'));
 // 2 hours after the RESTORE it archives again like any picked-up order
 const later=await pg.evaluate(()=>{const o=byId(state.orders,'1');o.restoredAt=new Date(Date.now()-2.1*3600e3).toISOString();const changed=sweepCompletedOrders();return {changed,archived:o.archived}});
 check('2 hours after the restore it goes back to the Archive by itself',later.changed===true&&later.archived===true,later);
 // sweep rules for everything else are unchanged
 const sw2=await pg.evaluate(()=>{const mk=(id,over)=>Object.assign({id,customer:'c',stage:STAGES.length-1,archived:false},over);const now=Date.now(),H=3600e3;
  const saved=state.orders;state.orders=[mk('a',{completedAt:new Date(now-0.5*H).toISOString()}),mk('b',{completedAt:new Date(now-5*H).toISOString()}),mk('c',{}),mk('d',{completedAt:'garbage'}),mk('e',{completedAt:new Date(now-5*H).toISOString(),restoredAt:new Date(now-0.2*H).toISOString()}),mk('f',{completedAt:new Date(now-0.2*H).toISOString(),restoredAt:new Date(now-5*H).toISOString()})];
  sweepCompletedOrders();const out=Object.fromEntries(state.orders.map(o=>[o.id,o.archived]));state.orders=saved;return out});
 check('sweep: picked up 30 min ago stays; 5 h ago archives; no time / broken time archives; restored 12 min ago stays; an old restore time never shortens a fresh pickup',
   sw2.a===false&&sw2.b===true&&sw2.c===true&&sw2.d===true&&sw2.e===false&&sw2.f===false,sw2);
 check('no page errors (desktop)',errs.length===0,errs);await ctx.close();}
// ---- Failed save: everything goes back, the order stays in the Archive
{const {ctx,pg,errs}=await boot(b,pt,{width:1400,height:800},'Admin');
 await pg.evaluate(()=>{window.__fail=true});
 await pg.click('[data-restore-order="2"]');await pg.waitForTimeout(400);
 const r=await pg.evaluate(()=>{const o=byId(state.orders,'2');return {archived:o.archived,restoredAt:o.restoredAt,histLen:o.history.length,stage:o.stage,rows:document.querySelectorAll('[data-restore-order]').length,toast:state.toast}});
 check('failed save: the order is back in the Archive exactly as it was (no stamp, no extra history), the row is back, a message says so',r.archived===true&&r.restoredAt===undefined&&r.histLen===1&&r.stage===3&&r.rows===3&&/Could not restore/.test(r.toast||''),r);
 check('no page errors (failed save)',errs.length===0,errs);await ctx.close();}
// ---- An order whose delivery service has no list on the board: restored, but the toast explains where it cannot be drawn
{const {ctx,pg,errs}=await boot(b,pt,{width:1400,height:800},'Admin');
 await pg.click('[data-restore-order="3"]');await pg.waitForTimeout(300);
 const r=await pg.evaluate(()=>({archived:byId(state.orders,'3').archived,stage:byId(state.orders,'3').stage,toast:state.toast}));
 check('no list for its delivery service: restored, and the toast says the list "Pickme" is missing from the board',r.archived===false&&r.stage===3&&/"Pickme" has no list on the board/.test(r.toast||''),r);
 check('no page errors (no list)',errs.length===0,errs);await ctx.close();}
// ---- A role without the switch cannot restore
{const {ctx,pg}=await boot(b,pt,{width:1400,height:800},'Packing');
 check('role without "Restore an archived order": no Restore buttons',await pg.evaluate(()=>document.querySelectorAll('[data-restore-order]').length===0));
 await pg.evaluate(()=>restoreOrder('1'));await pg.waitForTimeout(200);
 check('role without the switch: restoreOrder itself refuses',await pg.evaluate(()=>byId(state.orders,'1').archived===true&&window.__saves===0));await ctx.close();}
// ---- Phone: the restored order shows in the Picked up tab of its list
{const {ctx,pg,errs}=await boot(b,pt,{width:390,height:844},'Admin');
 await pg.tap('[data-restore-order="1"]');await pg.waitForTimeout(500);
 await pg.evaluate(()=>{state.ordersView='kanban';state._oqLine='AC';state._oqStage=STAGES.length-1;render();});await pg.waitForTimeout(400);
 const t=await pg.evaluate(()=>[...document.querySelectorAll('#oq-list .oq-card')].map(c=>c.innerText.replace(/\s+/g,' ')).join(' | '));
 check('phone: the restored order is listed on the Picked up tab of AC Delivery',/Sunliya/.test(t),t);
 check('no page errors (phone)',errs.length===0,errs);await ctx.close();}
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();
