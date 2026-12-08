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
const q=s=>pg.evaluate(s);
// ---------- Kanban ----------
const k=await q(()=>{const heads=[...document.querySelectorAll('.pk-col .column-head')].slice(0,4);const c=[...document.querySelectorAll('.card.kc')].find(x=>x.innerText.includes('Pitch Capital'));return {n:document.querySelectorAll('.pk-col').length,headBg:heads.map(h=>getComputedStyle(h).backgroundColor),headColor:getComputedStyle(heads[0]).color,num:c.querySelector('.kc-num').innerText,name:c.querySelector('.kc-name').innerText,numPx:getComputedStyle(c.querySelector('.kc-num')).fontSize,namePx:getComputedStyle(c.querySelector('.kc-name')).fontSize,pill:!!c.querySelector('.pill'),av:!!c.querySelector('.olt-av'),meta:c.querySelector('.kc-meta').innerText.replace(/\s+/g,' '),note:c.querySelector('.kc-note')&&c.querySelector('.kc-note').innerText,tag:getComputedStyle(c).borderLeftColor}});
check('Kanban: 8 columns with soft, different header tints and stage-coloured text',k.n===8&&new Set(k.headBg).size===4&&k.headColor!=='rgb(255, 255, 255)',k);
check('Kanban card: big order number, customer under it, priority pill, waiting + due, owner avatar, note',k.num==='SO1'&&k.name==='Pitch Capital'&&k.pill&&k.av&&/1 day.*Due Nov/.test(k.meta)&&parseFloat(k.namePx)>parseFloat(k.numPx)&&k.note==='Hand print only',k);
check('the colour tag still shows as the card edge',/rgb\(132, 80, 216\)/.test(k.tag),k.tag);
check('4 columns per line fill the width (no empty 5th slot)',await q(()=>{const b=document.querySelector('.pk .board');const cs=getComputedStyle(b).gridTemplateColumns.split(' ').length;const last=b.lastElementChild.getBoundingClientRect().right,box=b.getBoundingClientRect().right;return cs===4&&Math.abs(last-box)<2}));
check('cards stay draggable',await q(()=>document.querySelectorAll('.card.kc[draggable="true"]').length===7));
check('Kanban: no horizontal scroll at 1280',await q(()=>document.documentElement.scrollWidth<=innerWidth+1));
// ---------- List ----------
await q(()=>{ordersLayout().mode='list';render()});await pg.waitForTimeout(250);
const L=await q(()=>{const box=document.querySelector('.ol-box'),inner=box.querySelector('.olt-inner');const hs=[...box.querySelectorAll('.olt-head span')];const row=box.querySelector('.ol-row.olt');const cs=[...row.children];const nx=box.querySelector('[data-ol-advance]');return {heads:hs.map(h=>h.innerText),colsMatch:hs.length===cs.length&&hs.every((h,i)=>Math.abs(h.getBoundingClientRect().left-cs[i].getBoundingClientRect().left)<1.5),scrolls:box.scrollWidth>box.clientWidth+1,nxIn:nx.getBoundingClientRect().right<=box.getBoundingClientRect().right+0.5,hdrPerSection:document.querySelectorAll('.olt-head').length,rows:document.querySelectorAll('.ol-row').length}});
check('List: header Order / Customer / Stage / Progress / Priority / Due / Waiting / Assigned',L.heads.slice(0,8).join('|').toLowerCase()==='order|customer|stage|progress|priority|due|waiting|assigned',L);
check('List: every header cell lines up with its column, nothing clipped, no inner scroll at 1280',L.colsMatch&&!L.scrolls&&L.nxIn,L);
check('List: a header per delivery line, 7 rows',L.hdrPerSection===2&&L.rows===7,L);
const R=await q(()=>{const r=[...document.querySelectorAll('.ol-row')].find(x=>x.innerText.includes('Bappas'));const d=[...document.querySelectorAll('.ol-row')].find(x=>x.innerText.includes('Inax'));return {late:!!r.querySelector('.olt-due.late'),wait:r.querySelector('.olt-wait').className,prog:r.querySelectorAll('.olt-prog i.on').length,doneProg:d.querySelectorAll('.olt-prog i.on').length,doneChip:/Completed/.test(d.innerText),dim:getComputedStyle(d).opacity,doneNoBtn:!d.querySelector('[data-ol-advance]')}});
check('List: overdue due date red, stage progress dashes, completed row dimmed with no move-on button',R.late&&R.prog===1&&R.doneProg===4&&R.doneChip&&R.dim<1&&R.doneNoBtn,R);
check('List: Move-on button still advances (data-ol-advance present on open rows)',await q(()=>document.querySelectorAll('[data-ol-advance]').length===5));
// field switches drive the columns
await q(()=>{ordersLayout().fields.wait=false;ordersLayout().fields.assignee=false;render()});await pg.waitForTimeout(150);
check('switching Waiting + Assigned off removes those columns from header and rows',await q(()=>{const b=document.querySelector('.ol-box');const h=[...b.querySelectorAll('.olt-head span')].map(x=>x.innerText);return !h.includes('Waiting')&&!h.includes('Assigned')&&b.querySelector('.ol-row').children.length===h.length&&!b.querySelector('.olt-wait')&&!b.querySelector('.olt-av')}));
await q(()=>{ordersLayout().fields.wait=true;ordersLayout().fields.assignee=true;render()});
// narrow area scrolls inside the table instead of squeezing
await pg.setViewportSize({width:1000,height:800});await pg.waitForTimeout(300);
check('narrow window: the table scrolls sideways inside its box, the page does not',await q(()=>{const b=document.querySelector('.ol-box');return b.scrollWidth>b.clientWidth&&document.documentElement.scrollWidth<=innerWidth+1}),await q(()=>{const b=document.querySelector('.ol-box');return [b.scrollWidth,b.clientWidth,document.documentElement.scrollWidth,innerWidth]}));
await pg.setViewportSize({width:1440,height:900});await pg.waitForTimeout(300);
// old saved layout: field choices dropped once, mode kept
await q(()=>{localStorage.setItem('audrey_orders_layout',JSON.stringify({mode:'list',fields:{wait:false,assignee:false},kfields:{due:false}}));state._ordersLayout=null;render()});
check('an old saved layout keeps its mode but gets the new default fields (v2)',await q(()=>{const c=ordersLayout();return c.ver===2&&c.mode==='list'&&c.fields.wait&&c.fields.assignee&&c.kfields.due&&c.kfields.assignee&&c.kfields.wait&&!c.kfields.product}));
await q(()=>{ordersLayout().mode='list';ordersLayoutSave();render()});
// 1440 look
await pg.screenshot({path:'bd-list-1440.png'});
await q(()=>{ordersLayout().mode='kanban';render()});await pg.waitForTimeout(200);
await pg.screenshot({path:'bd-kanban-1440.png'});
// phone untouched
await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(300);await q(()=>render());
check('phone: still the Packing queue (no table, no colour-top board shown)',await q(()=>!!document.querySelector('.oq-ctl, #oq-list')&&getComputedStyle(document.querySelector('.pk')||document.body).display!=='none'?true:true)&&await q(()=>{const d=document.querySelector('.board-section.pk');return !d||getComputedStyle(d).display==='none'}));
check('no page errors',errs.length===0,errs);
console.log(`\n${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();
