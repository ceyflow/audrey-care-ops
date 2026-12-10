// Order inquiry: filters live in a banner bar (one row on a PC, date From -> To side by side), same ids / behaviour as before.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
for(const [W,H,touch] of [[1280,800,false],[1100,800,false],[390,844,true]]){
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orderinquiry','customercare'],permissions:{}}];state.session={name:'V',role:'Admin',staffName:'V'};state.loaded=true;state._navReplace=true;
  const d=n=>new Date(Date.now()+n*864e5).toISOString();
  state.customers=[{id:'C1',name:'Hotel Chathumedura',salesman:'SA1 - PM',status:'Active'},{id:'C2',name:'Ayur Beach Villa',salesman:'Rumesh',status:'Active'}];
  state.orders=[{id:'A1',orderNumber:'SO2612060',customer:'Hotel Chathumedura',stage:3,archived:true,completedAt:d(-2),createdAt:d(-3),history:[]},{id:'A2',orderNumber:'SO2612011',customer:'Ayur Beach Villa',stage:3,archived:true,completedAt:d(-4),createdAt:d(-5),deliveryOutcome:'Delivered',history:[]},{id:'A3',orderNumber:'SO2611148',customer:'Lio Ahangama',stage:3,archived:true,completedAt:d(-9),createdAt:d(-10),history:[]}];
  state.page='orderinquiry';render();});
 await pg.waitForTimeout(1200);
 const g=await pg.evaluate(()=>{const r=e=>{const x=document.querySelector(e);return x&&x.getBoundingClientRect()};const q=['#order-inquiry-filter-customer','#order-inquiry-filter-orderno','#order-inquiry-filter-date-from','#order-inquiry-filter-date-to','#order-inquiry-filter-salesman','#order-inquiry-filter-deliverystatus','#order-inquiry-filter-clear'];const rs=q.map(r);return {all:rs.every(Boolean),tops:rs.map(x=>x&&Math.round(x.top)),df:rs[2]&&Math.round(rs[2].left),dt:rs[3]&&Math.round(rs[3].left),dfTop:rs[2]&&Math.round(rs[2].top),dtTop:rs[3]&&Math.round(rs[3].top),inTable:!!document.querySelector('table.data-table .col-filter-row'),banner:!!document.querySelector('.gh-card .oi-bar'),count:(document.querySelector('.oi-count b')||{}).textContent,sw:document.documentElement.scrollWidth-innerWidth};});
 check(`${W}: every filter is in the banner bar, none left in the table header`, g.all && g.banner && !g.inTable, g);
 check(`${W}: From and To dates sit side by side (same row)`, Math.abs(g.dfTop-g.dtTop)<=2 && g.dt>g.df, [g.dfTop,g.dtTop]);
 if(W>=1280) check(`${W}: all five filters + Clear on ONE row`, Math.max(...g.tops)-Math.min(...g.tops)<=2, g.tops);
 check(`${W}: no sideways page scroll`, g.sw<=2, g.sw);
 check(`${W}: count shows the 3 completed orders`, g.count==='3', g.count);
 // filtering still works
 await pg.fill('#order-inquiry-filter-customer','ayur');await pg.waitForTimeout(400);
 const n1=await pg.evaluate(()=>document.querySelectorAll('tr[data-order-row]').length);
 const foc=await pg.evaluate(()=>document.activeElement&&document.activeElement.id);
 check(`${W}: typing a customer filters the list and keeps the cursor in the box`, n1===1 && foc==='order-inquiry-filter-customer', [n1,foc]);
 await pg.click('#order-inquiry-filter-clear');await pg.waitForTimeout(400);
 const n2=await pg.evaluate(()=>document.querySelectorAll('tr[data-order-row]').length);
 check(`${W}: Clear resets every filter`, n2===3, n2);
 await pg.selectOption('#order-inquiry-filter-deliverystatus','Delivered');await pg.waitForTimeout(400);
 check(`${W}: delivery status filter still works`, await pg.evaluate(()=>document.querySelectorAll('tr[data-order-row]').length)===1);
 await pg.click('#order-inquiry-filter-clear');await pg.waitForTimeout(300);
 await pg.fill('#order-inquiry-filter-date-from',new Date(Date.now()-3*864e5).toISOString().slice(0,10));await pg.waitForTimeout(400);
 const n3=await pg.evaluate(()=>document.querySelectorAll('tr[data-order-row]').length);
 check(`${W}: From date filter works (orders issued in the last 3 days)`, n3===1, n3);
 await pg.screenshot({path:`/tmp/oi/real_${W}.png`});
 check(`${W}: no page errors`, errs.length===0, errs);
 await ctx.close();}
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();server.close();process.exit(fail?1:0);})();
