const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
const PAGES=['dashboard','orders','customercare','orderinquiry','complaints','ongoingorders','customers','ratings','bulksms','blendingdept','blending','recipes','recipelibrary','costing','suppliers','itemlist','ordersprocess','deliveryruns','rnd','gmp','staff','attendance','chat','settings'];
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const vp of [{n:'desk',w:1280,h:900},{n:'phone',w:390,h:844}]){
 console.log('\n=== '+vp.n);
 const pg=await (await b.newContext({viewport:{width:vp.w,height:vp.h}})).newPage();const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|favicon/i.test(m.text()))errs.push(m.text())});
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate((pages)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.__saved=[];window.save=async k=>{window.__saved.push(k);return true};
  state.userRoles=[{name:'Admin',status:'Active',pages,permissions:{}}];state.session={name:'Admin',role:'Admin',staffName:'Admin'};state.loaded=true;state._navReplace=true;
  state.navOrder={};state.navLabels={orders:'Packing Department'};state.page='settings';state._settingsOpenPanel='settings-sidebar-order';render();},PAGES);
 await pg.waitForSelector('.so-group');await pg.waitForTimeout(400);
 const groups=await pg.evaluate(()=>[...document.querySelectorAll('.so-group-h h4')].map(h=>h.textContent));
 check('every group is listed (also single-page ones) so a page can be dropped into it',groups.join()==='Overview,Sales,Operations,R&D,Documents,Team,Other',groups);
 const mv=(item,groupName,beforeItem)=>pg.evaluate(([item,groupName,beforeItem])=>{const row=document.querySelector(`.so-row[data-nav-item="${item}"]`);const list=document.querySelector(`.so-list[data-nav-group="${groupName}"]`);
   row.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:new DataTransfer()}));
   let y; if(beforeItem){const t=list.querySelector(`.so-row[data-nav-item="${beforeItem}"]`).getBoundingClientRect();y=t.top+2;}else{const l=list.getBoundingClientRect();y=l.bottom-2;}
   list.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,clientX:200,clientY:y,dataTransfer:new DataTransfer()}));
   row.dispatchEvent(new DragEvent('dragend',{bubbles:true}));},[item,groupName,beforeItem]);
 // the owner's case: Blending Department right after Packing Department (orders) -> into Sales, before Customer Care
 await mv('blendingdept','Sales','customercare');await pg.waitForTimeout(200);
 const st=await pg.evaluate(()=>({sales:[...document.querySelectorAll('.so-list[data-nav-group="Sales"] > .nav-order-row:not(.nav-order-child)')].map(r=>r.dataset.navItem),ops:[...document.querySelectorAll('.so-list[data-nav-group="Operations"] > .nav-order-row:not(.nav-order-child)')].map(r=>r.dataset.navItem),pv:[...document.querySelectorAll('.so-pv-t')].map(x=>x.textContent),kids:[...document.querySelectorAll('.so-list[data-nav-group="Sales"] .nav-order-child')].map(r=>r.dataset.navItem)}));
 check('Blending Department moves into Sales, right after Packing Department',st.sales.join()==='orders,blendingdept,customercare,customers,bulksms'&&!st.ops.includes('blendingdept'),st.sales);
 check('its own pages travelled with it (4 under it)',st.kids.includes('costing')&&st.kids.includes('blending')&&st.kids.includes('recipelibrary')&&st.kids.includes('recipes'),st.kids);
 check('the preview follows at once: Dashboard, Packing, Blending, Customer Care ...',st.pv.slice(0,4).join()==='Dashboard,Packing Department,Blending Department,Customer Care',st.pv.slice(0,5));
 // move to an EMPTY-able group: put Documents into Overview after Dashboard
 await mv('gmp','Overview',null);await pg.waitForTimeout(150);
 const st2=await pg.evaluate(()=>({docs:[...document.querySelectorAll('.so-list[data-nav-group="Documents"] .nav-order-row')].length,emptyShown:getComputedStyle(document.querySelector('.so-list[data-nav-group="Documents"] .so-empty')).display,pv:[...document.querySelectorAll('.so-pv-t')].map(x=>x.textContent)}));
 check('a group left with no page shows "Drop a page here", the page sits after Dashboard',st2.docs===0&&st2.emptyShown==='block'&&st2.pv[1]==='Documents',st2);
 await mv('gmp','Team','staff');await pg.waitForTimeout(150);   // and back into a group that has pages
 await pg.click('#btn-save-nav-order');await pg.waitForTimeout(300);
 const sv=await pg.evaluate(()=>({saved:window.__saved.includes('navOrder'),no:state.navOrder}));
 check('Save stores every group with its pages',sv.saved&&sv.no.Sales.includes('blendingdept')&&!sv.no.Operations.includes('blendingdept')&&sv.no.Team[0]==='gmp',sv.no);
 // the real sidebar follows
 await pg.evaluate(()=>{state.page='dashboard';render();});await pg.waitForTimeout(300);
 const nav=await pg.evaluate(()=>[...document.querySelectorAll('.sidebar .nav-item[data-nav]')].map(b=>b.dataset.nav));
 check('the real sidebar shows the same order (Dashboard, Orders, Blending Dept, Customer Care ...)',nav.indexOf('orders')<nav.indexOf('blendingdept')&&nav.indexOf('blendingdept')<nav.indexOf('customercare')&&nav.indexOf('gmp')<nav.indexOf('staff'),nav.join());
 // a role without Blending: nothing breaks, the others keep their order
 await pg.evaluate(()=>{state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','customercare','customers','staff','gmp','chat','settings'],permissions:{}}];render();});await pg.waitForTimeout(250);
 const nav2=await pg.evaluate(()=>[...document.querySelectorAll('.sidebar .nav-item[data-nav]')].map(b=>b.dataset.nav));
 check('a role without that page simply does not see it',!nav2.includes('blendingdept')&&nav2.indexOf('orders')<nav2.indexOf('customercare'),nav2.join());
 // reset
 await pg.evaluate(()=>{state.navOrder={};state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','customercare','blendingdept','customers','staff','gmp','chat','settings'],permissions:{}}];render();});await pg.waitForTimeout(250);
 const nav3=await pg.evaluate(()=>[...document.querySelectorAll('.sidebar .nav-item[data-nav]')].map(b=>b.dataset.nav));
 check('default order returns after a reset (Customer Care before Blending Dept)',nav3.indexOf('customercare')<nav3.indexOf('blendingdept'),nav3.join());
 await pg.waitForTimeout(1600);   // the page-enter push animation (staggered per child) must have finished before the width is measured
 check('no horizontal scroll',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)), await pg.evaluate(()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&r.width>0)o.push(e.tagName+'.'+String(e.className).slice(0,40)+' '+Math.round(r.right))});return [innerWidth,document.documentElement.scrollWidth,o.slice(0,6),state.page]}));
 check('no page errors',errs.length===0,errs);
 if(vp.n==='desk'){await pg.evaluate(()=>{state.navOrder={};state.page='settings';state._settingsOpenPanel='settings-sidebar-order';render();});await pg.waitForTimeout(300);await pg.screenshot({path:'navx.png',fullPage:false});}
}
await b.close();server.close();console.log(`\n${pass} passed, ${fail} failed`);})();
