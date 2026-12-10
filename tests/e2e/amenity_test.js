// Packing -> Counts (hub with Box Count + Amenity Count cards) and the Amenity Count daily target sheet (editable, printable).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=function(){window.__logs=(window.__logs||[]);window.__logs.push([].slice.call(arguments).join(" "))};window.__saved=[];window.save=async(k)=>{window.__saved.push(k);return !window.__failSave};
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  state.staff=[{id:'S1',name:'Daham'},{id:'S2',name:'Sahansi'}];
  state._deferredLoaded.amenityCounts=true;state._deferredLoaded.amenityKitNames=true;state.amenityCounts=[];state.amenityKitNames=[];
  const t=todayStr();state.boxCounts=[{id:'B1',date:t,customerName:'Pitch',boxes:[{type:'Large',qty:3}],boxCount:3,enteredBy:'V',at:new Date().toISOString()},{id:'B2',date:t,customerName:'Star',boxes:[{type:'Small',qty:2}],boxCount:2,enteredBy:'V',at:new Date().toISOString()}];
  state.page='orders';render();});
 await pg.waitForTimeout(900);
 // the entry button is now "Counts"
 const lab=await pg.evaluate(()=>{const b=document.querySelector('#btn-box-count');return b?b.textContent.trim():'(none: phone uses the icon button)'});
 if(W>=761) check(`${W}: the Packing toolbar button reads Counts`, /Counts/.test(lab), lab);
 await pg.evaluate(()=>openCounts());await pg.waitForTimeout(500);
 const hub=await pg.evaluate(()=>({cards:[...document.querySelectorAll('[data-counts-open]')].map(c=>c.textContent.replace(/\s+/g,' ').trim()),modal:state.modal,view:state.ordersView}));
 check(`${W}: Counts page shows two cards with details inside`, hub.cards.length===2 && /Box Count.*Today: 5 boxes · 2 customers/.test(hub.cards[0]) && /Amenity Count.*Not started today/.test(hub.cards[1]), hub);
 // Box Count card opens the same Box Count window as before
 await pg.click('[data-counts-open="box"]');await pg.waitForTimeout(400);
 check(`${W}: Box Count card opens the Box Count window`, await pg.evaluate(()=>state.modal==='boxcount'));
 await pg.evaluate(()=>closeModal());await pg.waitForTimeout(200);
 // Amenity card -> sheet with the four starter items
 await pg.click('[data-counts-open="amenity"]');await pg.waitForTimeout(500);
 const sheet=await pg.evaluate(()=>({items:[...document.querySelectorAll('tr[data-am-row] input[id^="am-i-"]')].map(i=>i.value),sub:state._countsSub,hist:state.ordersView}));
 check(`${W}: Amenity Count opens with the four starter items`, sheet.items.length===4 && sheet.items[0]==='Dental Kit - Frosted Pack' && sheet.sub==='amenity', sheet);
 // type numbers -> balance, totals and chip update live, nothing saved yet
 const ids=await pg.evaluate(()=>state._amen.rows.map(r=>r.id));
 await pg.fill('#am-t-'+ids[0],'2000');await pg.fill('#am-a-'+ids[0],'1450');await pg.fill('#am-t-'+ids[1],'3000');await pg.fill('#am-a-'+ids[1],'3000');
 await pg.fill('#am-sup','Chamalka');await pg.fill('#am-e-'+ids[0],'Daham');
 const live=await pg.evaluate((i)=>({b0:document.getElementById('am-b-'+i[0]).textContent.trim(),b1:document.getElementById('am-b-'+i[1]).textContent.trim(),tt:document.getElementById('am-tt').textContent,ta:document.getElementById('am-ta').textContent,tb:document.getElementById('am-tb').textContent.trim(),chip:document.getElementById('am-chip').textContent,unsaved:document.getElementById('am-dirty').style.display!=='none',saved:window.__saved.slice()}),ids);
 check(`${W}: balance + totals update while typing, unsaved until Save`, live.b0==='550' && /0/.test(live.b1)&&/✓/.test(live.b1) && live.tt==='5,000' && live.ta==='4,450' && live.tb==='550' && live.unsaved && !live.saved.includes('amenityCounts'), live);
 // survives a redraw
 await pg.evaluate(()=>render());await pg.waitForTimeout(300);
 check(`${W}: typed numbers survive a redraw`, await pg.evaluate((i)=>document.getElementById('am-a-'+i).value==='1450' && document.getElementById('am-sup').value==='Chamalka',ids[0]));
 // add + remove an item
 await pg.click('#am-add');await pg.waitForTimeout(300);
 const n5=await pg.evaluate(()=>document.querySelectorAll('tr[data-am-row]').length);
 check(`${W}: + Add item adds a row and keeps what was typed`, n5===5 && await pg.evaluate((i)=>document.getElementById('am-t-'+i).value==='2000',ids[0]), n5);
 await pg.evaluate(()=>{const r=state._amen.rows[4];document.getElementById('am-i-'+r.id).value='Face towel';});
 await pg.evaluate(()=>{const e=document.getElementById('am-i-'+state._amen.rows[4].id);e.dispatchEvent(new Event('input',{bubbles:true}));});
 await pg.click('[data-am-del="'+ids[3]+'"]');await pg.waitForTimeout(300);
 check(`${W}: an item can be removed`, await pg.evaluate(()=>document.querySelectorAll('tr[data-am-row]').length)===4);
 // Save
 await pg.click('#am-save');await pg.waitForTimeout(500);
 const sv=await pg.evaluate(()=>({n:state.amenityCounts.length,rec:state.amenityCounts[0],saved:window.__saved.slice(),dirty:state._amen.dirty}));
 check(`${W}: Save writes one record for the day (supervisor, rows) and clears the unsaved flag`, sv.n===1 && sv.rec.supervisor==='Chamalka' && sv.rec.rows.length===4 && sv.rec.rows[0].actual===1450 && sv.saved.includes('amenityCounts') && !sv.dirty, {n:sv.n,sup:sv.rec&&sv.rec.supervisor,rows:sv.rec&&sv.rec.rows.length});
 // failed save rolls back
 await pg.evaluate((i)=>{window.__failSave=true;const e=document.getElementById('am-a-'+i);e.value='1999';e.dispatchEvent(new Event('input',{bubbles:true}));},ids[0]);
 await pg.click('#am-save');await pg.waitForTimeout(500);
 check(`${W}: a failed save keeps the old record`, await pg.evaluate((i)=>state.amenityCounts[0].rows.find(r=>r.id===i).actual,ids[0])===1450);
 await pg.evaluate(()=>{window.__failSave=false;});
 // next day starts from the same item NAMES and the supervisor; every count is empty (owner, 2026-12-10)
 await pg.evaluate(()=>{state._amen.dirty=false;});
 await pg.evaluate(()=>amenityShiftDay(1));await pg.waitForTimeout(300);
 const nd=await pg.evaluate(()=>({items:state._amen.rows.map(r=>r.item),t:state._amen.rows[0].target,a:state._amen.rows[0].actual,sup:state._amen.supervisor,date:state._amen.date}));
 check(`${W}: the next day keeps the item names and supervisor but every count is empty`, nd.items.length===4 && nd.t===null && nd.a===null && nd.sup==='Chamalka', nd);
 await pg.evaluate(()=>amenityChangeDate(todayStr()));await pg.waitForTimeout(300);
 // print html: filled and blank
 const ph=await pg.evaluate(()=>({f:amenityPrintHtml(false),b:amenityPrintHtml(true)}));
 check(`${W}: printed sheet has the paper chart's title, columns and the typed numbers`, /Amenity Kits – Daily Target Sheet/.test(ph.f) && /Target Qty/.test(ph.f) && /Balance/.test(ph.f) && /1,450/.test(ph.f) && /Chamalka/.test(ph.f) && /Dental Kit - Frosted Pack/.test(ph.f));
 check(`${W}: blank sheet keeps the item names but no numbers or supervisor`, /Dental Kit - Frosted Pack/.test(ph.b) && !/1,450/.test(ph.b) && !/Chamalka/.test(ph.b) && /______/.test(ph.b));
 check(`${W}: padded blank rows are clean markup`, (ph.b.match(/<tr>/g)||[]).length>=9 && !/">"/.test(ph.b) && !/"><\/td>"/.test(ph.b));
 // hub shows today's total now
 await pg.evaluate(()=>{state._countsSub=null;render();});await pg.waitForTimeout(300);
 check(`${W}: the Amenity card shows today's packed total`, await pg.evaluate(()=>/4,450 of 5,000 packed \(89%\)/.test(document.querySelector('[data-counts-open="amenity"]').textContent.replace(/\s+/g,' '))), await pg.evaluate(()=>document.querySelector('[data-counts-open="amenity"]').textContent.replace(/\s+/g,' ')));
 // permissions: view only
 await pg.evaluate(()=>{state.userRoles=[{name:'Packing',status:'Active',pages:['orders'],permissions:{amenity_view:true,amenity_edit:false,amenity_print:false,boxcount_use:false}}];state.session={name:'p',role:'Packing',staffName:'p'};state._countsSub='amenity';render();});await pg.waitForTimeout(400);
 const vo=await pg.evaluate(()=>({save:!!document.getElementById('am-save'),print:!!document.getElementById('am-print'),add:!!document.getElementById('am-add'),dis:document.querySelector('.am-in').disabled,box:!!document.querySelector('[data-counts-open="box"]')}));
 check(`${W}: a view-only role sees the sheet but cannot save, add or print`, !vo.save && !vo.print && !vo.add && vo.dis, vo);
 await pg.evaluate(()=>{state._countsSub=null;render();});await pg.waitForTimeout(300);
 check(`${W}: a role without Box Count does not get that card`, await pg.evaluate(()=>!document.querySelector('[data-counts-open="box"]') && !!document.querySelector('[data-counts-open="amenity"]')));
 // layout: no sideways scroll
 await pg.evaluate(()=>{state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state._countsSub='amenity';render();});await pg.waitForTimeout(500);
 check(`${W}: no sideways page scroll on the sheet`, await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
 await pg.screenshot({path:`/tmp/cn/real_${W}.png`});
 // the menu's "Packing Department" always lands on the board, from the Counts hub, the Amenity sheet and the Archive
 for(const from of ['hub','amenity','archive']){
  await pg.evaluate((f)=>{ closeModal(); state.page='orders'; if(f==='archive'){ state.ordersView='archive'; state._countsSub=null; } else { openCounts(); if(f==='amenity') state._countsSub='amenity'; } render(); },from);await pg.waitForTimeout(300);
  await pg.evaluate(()=>goTo('orders'));await pg.waitForTimeout(400);
  const r=await pg.evaluate(()=>({v:state.ordersView,s:state._countsSub,page:state.page,crumb:!!document.querySelector('.am-crumb'),board:!!document.querySelector('.board, .olt, .oq-stages')}));
  check(`${W}: Packing Department from ${from} opens the board`, r.v==='kanban' && !r.s && r.page==='orders' && !r.crumb && r.board, r);
 }
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();
