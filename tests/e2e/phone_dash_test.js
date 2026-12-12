// Phone Dashboard "Focus summary" + floating tab bar + duotone icons (owner, 2026-12-12: picked design B).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/json'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function open(b,port,{w,h,touch,pages,init}){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 if(init)await pg.addInitScript(init);
 await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate((pages)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;
  state.userRoles=[{name:'Admin',status:'Active',pages,permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'CityPak'}];
  const now=Date.now(),day=864e5,ds=o=>new Date(now+o*day).toISOString().slice(0,10);
  const mk=(i,c,stage,pri,due)=>({id:'O'+i,orderNumber:'SO26110'+i,customer:c,product:'Shampoo 30ml x 200',stage,priority:pri,courierService:'CityPak',notes:'',assignee:null,dueDate:due,phone:'0771234567',createdAt:new Date(now-i*3600e3).toISOString(),completedAt:stage===3?new Date(now-3600e3).toISOString():null,history:[]});
  state.orders=[mk(1,'Pitch Capital',0,'High',ds(-3)),mk(2,'Star Gate',1,'Medium',ds(-1)),mk(3,'Inax',0,'Low',ds(5)),mk(4,'Old Done',3,'Low',ds(-9))];
  state.page='dashboard';render();},pages);
 await pg.waitForTimeout(900);return {pg,errs,ctx};}
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const PAGES=['dashboard','orders','customers','customercare','settings','orderinquiry','chat'];
 // ---------------- phone ----------------
 let {pg,errs}=await open(b,port,{w:390,h:844,touch:true,pages:PAGES});
 const m=await pg.evaluate(()=>{const q=s=>document.querySelector(s);const vis=s=>{const e=q(s);return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0};
  const txt=s=>{const e=q(s);return e?e.textContent.replace(/\s+/g,' ').trim():''};
  const tri=[...document.querySelectorAll('.pdm-tri > div')].map(d=>d.querySelector('b').textContent);
  const st=[...document.querySelectorAll('.pdm-st > div b')].map(x=>+x.textContent);
  const rows=[...document.querySelectorAll('.pdm-row')].map(r=>r.textContent.replace(/\s+/g,' ').trim());
  const h2=getComputedStyle(q('.pdm-h h2')),big=getComputedStyle(q('.pdm-big'));
  return {pdm:vis('.pdm'),oldTitle:vis('.ios-lt'),oldBar:vis('.gs-bar'),oldTop:vis('.dash-top'),oldKpi:vis('.dash-stat-grid'),goto:vis('.gs-short'),dup:vis('.pc-dup'),pcd:vis('.pcd'),
   hi:txt('.pdm-h h2'),open:txt('.pdm-big'),tri,st,rows,h2:h2.fontSize,big:big.fontSize,docW:document.documentElement.scrollWidth,vw:innerWidth,
   sec:[...document.querySelectorAll('.pdm-sec > span')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),
   chip:txt('.pdm-chip'),bars:document.querySelectorAll('.pdm-bc').length,topTitle:vis('.topbar .topbar-title-row')};});
 check('phone: new Dashboard block shown, old title / search bar / date card / KPI grid / Go to / duplicate panels hidden',m.pdm&&!m.oldTitle&&!m.oldBar&&!m.oldTop&&!m.oldKpi&&!m.goto&&!m.dup&&!m.pcd,m);
 check('phone: greeting is "Hi, Vihanga" at 22 px, hero number 32 px',m.hi==='Hi, Vihanga'&&m.h2==='22px'&&m.big==='32px',[m.hi,m.h2,m.big]);
 check('phone: open orders = 3 (the picked-up one is not open); overdue 2, in progress 1, picked up 1',m.open==='3'&&m.tri.join(',')==='2,1,1',[m.open,m.tri]);
 check('phone: stage counts 2 / 1 / 0 / 1 and 7 bars for the week',m.st.join(',')==='2,1,0,1'&&m.bars===7,[m.st,m.bars]);
 check('phone: Needs attention lists the 2 overdue orders, High priority first',m.rows.length===2&&/Pitch Capital/.test(m.rows[0])&&/Overdue 3 d/.test(m.rows[0])&&/Star Gate/.test(m.rows[1]),m.rows);
 check('phone: section titles (count badge on Needs attention)',m.sec.some(t=>/^Needs attention\s*2$/.test(t)),m.sec);
 check('phone: no sideways scroll, no small title peeking behind the greeting',m.docW<=m.vw&&!m.topTitle,[m.docW,m.vw,m.topTitle]);
 // floating tab bar
 const t=await pg.evaluate(()=>{const bar=document.querySelector('.mobile-tabbar'),r=bar.getBoundingClientRect(),cs=getComputedStyle(bar);const act=document.querySelector('.mobile-tab.active');const pad=parseFloat(getComputedStyle(document.querySelector('main.page')).paddingBottom);
  const tabs=[...document.querySelectorAll('.mobile-tab')].map(x=>({svg:!!x.querySelector('svg[fill-opacity]'),w:Math.round(x.getBoundingClientRect().height)}));
  return {l:Math.round(r.left),right:Math.round(innerWidth-r.right),gap:Math.round(innerHeight-r.bottom),h:Math.round(r.height),rad:parseFloat(cs.borderTopLeftRadius),sh:cs.boxShadow!=='none',actBg:getComputedStyle(act).backgroundColor,tabs,pad};});
 check('tab bar floats: 16 px in from both sides, 14 px+ above the bottom, 64 px high, pill-shaped, with a shadow',t.l===16&&t.right===16&&t.gap>=14&&t.h===64&&t.rad>=30&&t.sh,t);
 check('tab bar: active tab is a tinted capsule; every tab icon is the duotone family; every tab is 44 px+ high',t.actBg!=='rgba(0, 0, 0, 0)'&&t.tabs.length===3&&t.tabs.every(x=>x.svg&&x.w>=44),t);
 check('page keeps room for the floating bar (bottom padding 78 px+)',t.pad>=78,t.pad);
 // interactions
 await pg.tap('.pdm-row');await pg.waitForTimeout(600);
 check('tapping a Needs attention row opens that order',await pg.evaluate(()=>/^order:O1/.test(state.modal||'')));
 await pg.evaluate(()=>{closeModal();});await pg.waitForTimeout(400);
 await pg.tap('.pdm-s');await pg.waitForTimeout(700);
 check('the round search button opens the search window',await pg.evaluate(()=>state.modal==='gsearch'));
 await pg.evaluate(()=>{closeModal();});await pg.waitForTimeout(400);
 await pg.tap('.pdm-sec button');await pg.waitForTimeout(600);
 check('View all opens the Orders board',await pg.evaluate(()=>state.page)==='orders');
 // sections tiles + hub cards use the phone icon family
 await pg.evaluate(()=>{state.page='sections';render();});await pg.waitForTimeout(700);
 const sc=await pg.evaluate(()=>({n:document.querySelectorAll('.sections-tile-badge svg[fill-opacity]').length,old:document.querySelectorAll('.sections-tile-badge i svg').length}));
 check('Sections tiles: duotone Lucide icons, none of the old ones',sc.n>=4&&sc.old===0,sc);
 await pg.evaluate(()=>{state.page='customercare';render();});await pg.waitForTimeout(700);
 const hc=await pg.evaluate(()=>{const v=e=>getComputedStyle(e).display!=='none';const n=[...document.querySelectorAll('.landing-card-icon .icx2')];return {n:n.length,newShown:n.filter(i=>v(i.querySelector('.icx-new'))).length,oldShown:n.filter(i=>v(i.querySelector('.icx-old'))).length};});
 check('hub cards on a phone show the new icons and hide the old ones',hc.n>=1&&hc.newShown===hc.n&&hc.oldShown===0,hc);
 // dark mode
 await pg.evaluate(()=>{document.documentElement.classList.add('dk');state.page='dashboard';render();});await pg.waitForTimeout(700);
 const dk=await pg.evaluate(()=>{const c=getComputedStyle(document.querySelector('.pdm-card')).backgroundColor,tb=getComputedStyle(document.querySelector('.mobile-tabbar')).backgroundColor;const lum=s=>{const a=s.match(/\d+/g).map(Number);return (a[0]+a[1]+a[2])/3};return {card:c,tab:tb,cl:lum(c),tl:lum(tb)};});
 check('dark mode: the cards and the floating bar are dark',dk.cl<60&&dk.tl<60,dk);
 check('phone: no script errors',errs.length===0,errs.slice(0,3));
 await pg.context().close();
 // ---------------- phone, role without the Orders page ----------------
 ({pg,errs}=await open(b,port,{w:390,h:844,touch:true,pages:['dashboard','customers','chat']}));
 const r2=await pg.evaluate(()=>({sec:[...document.querySelectorAll('.pdm-sec > span')].map(x=>x.textContent.trim()),open:document.querySelector('.pdm-big').textContent}));
 check('a role without Orders: no Needs attention section, the summary still shows',!r2.sec.some(t=>/Needs attention/.test(t))&&r2.open==='3',r2);
 check('no script errors (no Orders role)',errs.length===0,errs.slice(0,3));
 await pg.context().close();
 // ---------------- phone that turned the iOS layer off ----------------
 ({pg,errs}=await open(b,port,{w:390,h:844,touch:true,pages:PAGES,init:()=>{try{localStorage.setItem('audrey_ios_ui','0')}catch(e){}}}));
 check('opted out of the iOS layer: the new block stays hidden and the old dashboard shows',await pg.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'};return !v('.pdm')&&v('.dash-date')}));
 await pg.context().close();
 // ---------------- PC ----------------
 ({pg,errs}=await open(b,port,{w:1280,h:800,touch:false,pages:PAGES}));
 const pc=await pg.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0};return {pdm:v('.pdm'),pcd:v('.pcd'),tab:v('.mobile-tabbar')}});
 check('PC: the phone block and the floating bar are not shown, the PC dashboard is',!pc.pdm&&pc.pcd&&!pc.tab,pc);
 await pg.evaluate(()=>{state.page='customercare';render();});await pg.waitForTimeout(600);
 const pi=await pg.evaluate(()=>{const v=e=>getComputedStyle(e).display!=='none';const n=[...document.querySelectorAll('.landing-card-icon .icx2')];return {n:n.length,oldShown:n.filter(i=>v(i.querySelector('.icx-old'))).length,newShown:n.filter(i=>v(i.querySelector('.icx-new'))).length}});
 check('PC: hub cards keep their old icons',pi.n>=1&&pi.oldShown===pi.n&&pi.newShown===0,pi);
 check('PC: no script errors',errs.length===0,errs.slice(0,3));
 await b.close();server.close();
 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})();
