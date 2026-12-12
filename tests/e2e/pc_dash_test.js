// Audrey Blue PC dashboard (design 4): stat cards, orders chart + stages, blending timeline, due soon, recent activity, top bar, user card
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'../..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/json'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const ck=(n,ok,d)=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+(ok?'':'  -> '+JSON.stringify(d)));};
async function boot(b,port,vp,optOut){
 const pg=await (await b.newContext({viewport:vp})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 if(optOut) await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0')}catch(e){}});
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate(()=>{
  window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages:['dashboard','orders','customers','settings','blendingdept'],permissions:{}}];
  state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  const day=86400000,now=Date.now();let k=0;
  const mk=(ago,stage,done,due)=>({id:'O'+(++k),orderNumber:'SO'+(1000+k),customer:'Cust '+k,product:'P',stage,priority:'Low',courierService:'CityPak',createdAt:new Date(now-ago*day).toISOString(),completedAt:done?new Date(now-(ago-0.3)*day).toISOString():null,dueDate:new Date(now+(due)*day).toISOString().slice(0,10),history:[{stage:0,at:new Date(now-ago*day).toISOString(),by:'Packing'}]});
  const o=[];for(let i=0;i<12;i++)o.push(mk(i%5,i%4,i%4===3,i%3-1));state.orders=o;
  const d0=new Date();const dd=n=>new Date(d0.getFullYear(),d0.getMonth(),Math.min(n,d0.getDate()),9).toISOString();
  state.blendBatches=[{id:'B1',product:'Shampoo',batchNo:'B-1',machine:'Machine 1',createdAt:dd(1),startedAt:dd(1),history:[{at:dd(1)}]},{id:'B2',product:'Hand Wash',batchNo:'B-2',machine:'Machine 2',createdAt:dd(1),startedAt:dd(1),history:[{at:dd(1)}]}];
  state.deliveryLines=[{key:'CityPak',label:'CityPak'}];state.page='dashboard';render();});
 await pg.waitForTimeout(900);return {pg,errs};
}
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 let {pg,errs}=await boot(b,port,{width:1440,height:900});
 const q=s=>pg.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {w:r.width,h:r.height,disp:cs.display,txt:e.textContent.trim().slice(0,80)};},s);
 const cnt=s=>pg.evaluate(s=>document.querySelectorAll(s).length,s);
 ck('four stat cards, in this order', await cnt('.pcd-kpi')===4 && (await pg.evaluate(()=>[...document.querySelectorAll('.pcd-kpi small')].map(x=>x.textContent).join('|')))==='Open orders|Picked up|In progress|Overdue');
 ck('old stat grid + sunrise card hidden on a PC', (await q('.dash-stat-grid')).disp==='none' && (await q('.dash-date')).disp==='none');
 ck('greeting header + New order button', /operations overview/.test((await q('.dd-pc h1')).txt) && !!(await q('[data-pc-neworder]')));
 ck('orders chart has a column per day (30)', await cnt('.pcd-col')===30);
 ck('chart tooltip shows on hover', await (async()=>{await pg.hover('.pcd-col:nth-child(20)');return (await q('.pcd-col:nth-child(20) .pcd-tip')).disp==='block';})());
 ck('orders by stage donut with 4 legend rows', await cnt('#pie-pcstage .sp-row')===4);
 ck('blending timeline rows for 3 machines + chips', await cnt('.pcd-mrow')===3 && await cnt('.pcd-chip')===2);
 ck('due soon and recent activity cards', await cnt('.pcd-due')>0 && await cnt('.pcd-act')>0);
 ck('old chart / blending / pipeline panels hidden', await pg.evaluate(()=>[...document.querySelectorAll('.pc-dup')].every(e=>getComputedStyle(e).display==='none')));
 ck('breadcrumb + search + Dally + the three account links on the top bar', /Workspace/.test((await q('.pc-crumb')).txt) && !!(await q('.pc-search')) && (await q('#btn-open-aibot')).w>0 && (await q('#btn-activity-log span + span')).w>0 && (await q('#btn-switch-role span + span')).w>0);
 ck('notes bell stays in its old corner', (await q('#btn-notes-fab-toggle')).w>0 && (await q('.topbar-brand-row')).disp==='none');
 ck('no profile card in the sidebar and no avatar in the top bar', !(await q('.pc-usercard')) && !(await q('.pc-avatar')));
 ck('search button opens the search window', await (async()=>{await pg.click('.pc-search');await pg.waitForTimeout(200);return await pg.evaluate(()=>state.modal==='gsearch');})());
 ck('dark mode: the toggle turns it on, remembers it, and turns it off', await (async()=>{await pg.mouse.click(10,10);await pg.click('.pc-theme');const on=await pg.evaluate(()=>document.documentElement.classList.contains('dk')&&localStorage.getItem('audrey_dark')==='1'&&getComputedStyle(document.body).backgroundColor==='rgb(9, 9, 10)');await pg.click('.pc-theme');const off=await pg.evaluate(()=>!document.documentElement.classList.contains('dk')&&localStorage.getItem('audrey_dark')==='0');return on&&off;})());
 ck('no page errors', errs.length===0, errs);
 await pg.close();
 ({pg,errs}=await boot(b,port,{width:390,height:844}));
 ck('phone: the PC block is not shown', (await pg.evaluate(()=>getComputedStyle(document.querySelector('.pcd')).display))==='none');
 await pg.close();
 ({pg,errs}=await boot(b,port,{width:1440,height:900},true));
 ck('opt-out (audrey_pc_ui=0): old dashboard back', await pg.evaluate(()=>!document.documentElement.classList.contains('pc-min') && getComputedStyle(document.querySelector('.pcd')).display==='none' && getComputedStyle(document.querySelector('.dash-date')).display!=='none'));
 console.log(`${pass} passed, ${fail} failed`);await b.close();server.close();process.exit(fail?1:0);})();
