// Phone home structure (owner, 2026-12-09, references "Mobile-First E-Commerce Homepage Structure" + "Don't use the default shadow settings"):
// search bar -> hero -> "Go to" tiles -> needs-attention banner; search window with recent searches; tinted shadows (never pure black).
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.webmanifest':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);});
let pass=0,fail=0;const check=(n,ok,x)=>{(ok?pass++:fail++);console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?'  -> '+JSON.stringify(x):''))};
async function open(b,port,{w,h,touch,pages}){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*.supabase.co/**',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}}):r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}));
 await pg.addInitScript(()=>{try{localStorage.setItem('audrey_pc_ui','0')}catch(e){}});await pg.goto(`http://localhost:${port}/index.html`);await pg.waitForSelector('#app *');await pg.waitForTimeout(600);
 await pg.evaluate((pages)=>{window.handleExpiredSignIn=async()=>{};window.pingServerLastSeen=async()=>{};window.logActivity=()=>{};window.save=async()=>true;try{localStorage.removeItem('audrey_recent_search')}catch(e){}
  state.userRoles=[{name:'Admin',status:'Active',pages,permissions:{}}];state.session={name:'Vihanga',role:'Admin',staffName:'Vihanga'};state.loaded=true;state._navReplace=true;
  state.deliveryLines=[{key:'CityPak',label:'CityPak'}];
  const now=Date.now(),H=3600e3,day=864e5,ds=o=>new Date(now+o*day).toISOString().slice(0,10);
  const mk=(i,c,stage,pri,due)=>({id:'O'+i,orderNumber:'SO26110'+i,customer:c,product:'Shampoo 30ml x 200',stage,priority:pri,courierService:'CityPak',notes:'',assignee:null,dueDate:due,phone:'0771234567',createdAt:new Date(now-i*H).toISOString(),history:[]});
  state.orders=[mk(1,'Pitch Capital',0,'High',ds(-3)),mk(2,'Star Gate',1,'Medium',ds(-1)),mk(3,'Inax',0,'Low',ds(5)),mk(4,'Old Done',3,'Low',ds(-9))];
  state.customers=[{id:'C1',name:'Raawana Marketing',phone:'0771234567',cityArea:'Colombo',status:'Active'},{id:'C2',name:'Star Gate Hotels',phone:'0719999999',cityArea:'Galle',status:'Active'}];
  state.page='dashboard';render();},pages);
 await pg.waitForTimeout(900);return {pg,errs,ctx};}
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;const b=await chromium.launch();
 const PAGES=['dashboard','orders','customers','customercare','settings','orderinquiry'];
 // ---------------- phone ----------------
 let {pg,errs}=await open(b,port,{w:390,h:844,touch:true,pages:PAGES});
 const m=await pg.evaluate(()=>{const q=s=>document.querySelector(s);const r=e=>e&&e.getBoundingClientRect();const vis=s=>{const e=q(s);return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0};return {search:vis('.pdm-s'),searchH:Math.round(r(q('.pdm-s')).height),heroTop:Math.round(r(q('.pdm-card')).top),stageTop:Math.round(r(q('.pdm-seg')).top),attTop:Math.round(r(q('.pdm-list')).top),goto:vis('.gs-short'),oldBar:vis('.gs-bar'),docW:document.documentElement.scrollWidth,vw:innerWidth};});
 check('phone: round search button is 40px+ and the old search bar / Go to row are gone',m.search&&m.searchH>=40&&!m.oldBar&&!m.goto,m);
 check('phone: order is hero -> stages -> needs attention',m.heroTop<m.stageTop&&m.stageTop<m.attTop,m);
 check('phone: no sideways scroll',m.docW<=m.vw,m);
 await pg.screenshot({path:'/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/home_phone.png'});
 await pg.tap('.pdm-sec button');await pg.waitForTimeout(600);
 check('phone: View all (Needs attention) opens the Orders board',await pg.evaluate(()=>state.page)==='orders');
 await pg.evaluate(()=>{state.page='dashboard';render();});await pg.waitForTimeout(500);
 // search
 await pg.tap('.pdm-s');await pg.waitForTimeout(700);
 check('phone: tapping the bar opens the search window with the box focused',await pg.evaluate(()=>state.modal==='gsearch'&&document.activeElement&&document.activeElement.id==='gs-input'));
 check('phone: empty search shows the hint (no recent searches yet)',await pg.evaluate(()=>/Search everything/.test(document.getElementById('gs-body').textContent)));
 await pg.type('#gs-input','pitch');await pg.waitForTimeout(250);
 const r1=await pg.evaluate(()=>({rows:[...document.querySelectorAll('#gs-body .gs-row')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),secs:[...document.querySelectorAll('#gs-body .gs-sec')].map(x=>x.textContent)}));
 check('phone: typing finds the order by customer',r1.secs.includes('Orders')&&r1.rows.some(t=>/Pitch Capital/.test(t)&&/SO261101/.test(t)),r1);
 // a redraw (poll) keeps text and results
 await pg.evaluate(()=>render());await pg.waitForTimeout(300);
 check('phone: a redraw keeps the typed text and the results',await pg.evaluate(()=>document.getElementById('gs-input').value==='pitch'&&/Pitch Capital/.test(document.getElementById('gs-body').textContent)));
 await pg.fill('#gs-input','0719');await pg.waitForTimeout(250);
 check('phone: a phone number finds the customer',await pg.evaluate(()=>/Star Gate Hotels/.test(document.getElementById('gs-body').textContent)&&[...document.querySelectorAll('#gs-body .gs-sec')].some(x=>x.textContent==='Customers')));
 await pg.fill('#gs-input','zzzzq');await pg.waitForTimeout(250);
 check('phone: no match says so',await pg.evaluate(()=>/No results/.test(document.getElementById('gs-body').textContent)));
 await pg.fill('#gs-input','docu');await pg.waitForTimeout(250);
 check('phone: pages are searchable only when the role has them (no Documents here)',await pg.evaluate(()=>!/Documents/.test(document.getElementById('gs-body').textContent)));
 await pg.fill('#gs-input','custom');await pg.waitForTimeout(250);
 check('phone: a page name finds the page',await pg.evaluate(()=>[...document.querySelectorAll('#gs-body [data-gs-go]')].some(x=>x.getAttribute('data-gs-go')==='customers')));
 await pg.fill('#gs-input','star');await pg.waitForTimeout(250);
 await pg.press('#gs-input','Enter');await pg.waitForTimeout(700);
 check('phone: Enter opens the first result (the Star Gate order) and remembers the search',await pg.evaluate(()=>/^order:O2/.test(state.modal||'')&&JSON.parse(localStorage.getItem('audrey_recent_search')||'[]')[0]==='star'),await pg.evaluate(()=>state.modal));
 await pg.evaluate(()=>{closeModal();});await pg.waitForTimeout(400);
 await pg.tap('.pdm-s');await pg.waitForTimeout(600);
 check('phone: the next time the window shows the recent search',await pg.evaluate(()=>[...document.querySelectorAll('#gs-body [data-gs-recent]')].map(x=>x.textContent.trim()).includes('star')));
 await pg.tap('[data-gs-recent="star"]');await pg.waitForTimeout(300);
 check('phone: tapping a recent search fills the box and the results',await pg.evaluate(()=>document.getElementById('gs-input').value==='star'&&/Star Gate/.test(document.getElementById('gs-body').textContent)));
 await pg.screenshot({path:'/tmp/claude-0/-home-user-audrey-care-ops/a7666e23-bf19-5b02-8616-3d85883f3a1e/scratchpad/home_search.png'});
 await pg.tap('.gs-cancel');await pg.waitForTimeout(400);
 check('phone: Cancel closes the window',await pg.evaluate(()=>!state.modal));
 // customer result opens the customer window (Admin can edit)
 await pg.tap('.pdm-s');await pg.waitForTimeout(500);await pg.fill('#gs-input','raawana');await pg.waitForTimeout(250);await pg.tap('[data-gs-cust="C1"]');await pg.waitForTimeout(900);
 check('phone: a customer result opens that customer',await pg.evaluate(()=>state.page==='customers'&&state.modal==='customer:C1'),await pg.evaluate(()=>[state.page,state.modal]));
 check('phone: no page errors',errs.length===0,errs);
 // order on the phone dashboard: search, hero, Go to, banner, KPI cards, week card
 await pg.evaluate(()=>{closeModal();state.page='dashboard';render();});await pg.waitForTimeout(1500);
 const ico=await pg.evaluate(()=>{const g=s=>{const e=document.querySelector(s);const r=e&&e.getBoundingClientRect();return r?[Math.round(r.width),Math.round(r.height)]:null};return {avatar:g('.header-menu-toggle'),bell:g('.topbar-bell-btn svg'),tile:g('.gs-tile-i'),tab:g('.mobile-tab svg'),h1:parseFloat(getComputedStyle(document.querySelector('.ios-lt h1')).fontSize)};});
 check('phone: icon sizes are consistent (avatar 36, bell 25, tab icon 22)',ico.avatar[0]===36&&ico.bell[0]===25&&ico.tab[0]===22,ico);
 await pg.evaluate(()=>{state.page='orders';render();});await pg.waitForTimeout(700);
 const hdr=await pg.evaluate(()=>{const t=document.querySelector('.ios-lt h1').getBoundingClientRect(),a=document.querySelector('.header-menu-toggle').getBoundingClientRect();return {titleMid:Math.round(t.top+t.height/2),avatarMid:Math.round(a.top+a.height/2)};});
 check('phone: the large title and the avatar / bell are on the SAME row',Math.abs(hdr.titleMid-hdr.avatarMid)<=6,hdr);
 // Sections page = 3 small tiles per row, hubs = 2 slim cards per row (owner, 2026-12-10: small, so the page needs little scrolling)
 await pg.evaluate(()=>{state.page='sections';render();});await pg.waitForTimeout(900);
 const sec=await pg.evaluate(()=>{const t=[...document.querySelectorAll('.sections-tile')].map(e=>{const r=e.getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)}});return {n:t.length,t:t.slice(0,4),fs:parseFloat(getComputedStyle(document.querySelector('.sections-tile span:last-child')).fontSize)};});
 check('phone: Sections = 3 small tiles per row (<= 100 px high, 12 px names)',sec.n>=4&&sec.t[0].l===sec.t[3].l&&sec.t[1].l>sec.t[0].l&&sec.t[2].l>sec.t[1].l&&sec.t[0].h<=100&&sec.t[0].h>=70&&sec.fs===12,sec);
 await pg.evaluate(()=>{state.page='settings';render();});await pg.waitForTimeout(900);
 const hub=await pg.evaluate(()=>{const t=[...document.querySelectorAll('.landing-card')].map(e=>{const r=e.getBoundingClientRect();return {l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)}});return {n:t.length,t};});
 check('phone: hub pages (Settings) use slim 2-per-row cards (<= 72 px high)',hub.n>=2&&hub.t[1].l>hub.t[0].l&&hub.t[0].w>150&&hub.t[0].h<=72&&(hub.n<3||hub.t[0].l===hub.t[2].l),hub);
 await pg.evaluate(()=>{state.page='dashboard';render();});await pg.waitForTimeout(700);
 // role without orders: no banner
 await pg.evaluate((p)=>{state.userRoles[0].pages=p;closeModal();state.page='dashboard';render();},['dashboard','customers']);await pg.waitForTimeout(500);
 check('phone: a role without Orders gets no Needs attention list and no order results',await pg.evaluate(()=>!document.querySelector('.pdm-list')&&gsResults('pitch').orders.length===0));
 const sbs=await pg.evaluate(()=>{const e=document.querySelector('.sidebar');return e?getComputedStyle(e).boxShadow:'none';});
 check('phone: the closed side menu casts no shadow onto the screen edge',sbs==='none',sbs);
 // shadows
 const sh=await pg.evaluate(()=>{const cs=getComputedStyle(document.documentElement);const l=[];document.querySelectorAll('.gs-bar,.gs-tile,.dash-stat-card,.panel,.dash-week').forEach(e=>{l.push(getComputedStyle(e).boxShadow)});return {rgb:cs.getPropertyValue('--shadow-rgb').trim(),l};});
 check('phone: shadow colour token is a dark navy tint, and card shadows are not pure black',sh.rgb==='12,28,56'&&sh.l.every(x=>!/rgba?\(0, 0, 0/.test(x)),sh);
 await pg.context().close();
 // ---------------- desktop ----------------
 ({pg,errs}=await open(b,port,{w:1280,h:800,touch:false,pages:PAGES}));
 const d=await pg.evaluate(()=>({bar:getComputedStyle(document.querySelector('.gs-bar')).display,mid:getComputedStyle(document.querySelector('.gs-mid')).display,cols:getComputedStyle(document.querySelector('.dash-top')).gridTemplateColumns.split(' ').length}));
 check('desktop: search bar, Go to tiles and banner are not shown; the date card + week card stay side by side',d.bar==='none'&&d.mid==='none'&&d.cols===2,d);
 await pg.evaluate(()=>{state._gsQuery='';openModal('gsearch');});await pg.waitForTimeout(500);
 check('desktop: the search window still works if opened',await pg.evaluate(()=>!!document.getElementById('gs-input')));
 check('desktop: no page errors',errs.length===0,errs);
 console.log('\n'+pass+' passed, '+fail+' failed'); await b.close(); server.close(); process.exit(fail?1:0);
})();
